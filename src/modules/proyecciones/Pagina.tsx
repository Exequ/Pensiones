import { lazy, Suspense, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { useTituloPagina } from '../../app/useTituloPagina';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { Cotizantes } from './Cotizantes';
import { Demografia } from './Demografia';
import { Introduccion } from './Introduccion';
import { Pensiones } from './Pensiones';
import './Proyecciones.css';
import { OnThisPage } from '../../components/OnThisPage';
import { PageHeader } from '../../components/PageHeader';
import { TabPanel, Tabs } from '../../components/Tabs';
import { useAnclaPendiente } from '../../components/useAnclaPendiente';
import { usePestanaEnUrl } from '../../components/usePestanaEnUrl';
import {
  APARTADO_DE,
  APARTADOS,
  INDICE_DE,
  OTRAS_DE,
  PARTES_FINANCIERO,
  PESTANAS,
  PREFIJO_PESTANAS,
  VALORES_PESTANAS,
  type IdPestana,
} from './apartados';
import { ANCLA_FINANCIERO } from './ids-financiero';
import { useCercaDeLaPantalla } from '../otros-sistemas/r10b/useCercaDeLaPantalla';

const seccion = buscarSeccion('proyecciones');

/**
 * El contenido de «Gasto y saldos» (M4, Fase 5-B2) se carga bajo demanda, para no engordar el trozo de
 * la página con la salida de M4 y los datos observados con los que se compara.
 */
const Financiero = lazy(() => import('./Financiero'));

/**
 * Reserva de «Gasto y saldos» mientras no se ha cargado: la misma sección con los mismos encabezados
 * (con sus anclas), para que el índice, la navegación por encabezados y los enlaces lleguen a ellos
 * antes de que se cargue. Si uno tiene el foco cuando llega el contenido, este se lo devuelve
 * (`tituloEnfocadoRef`, con su `id`).
 */
function ReservaFinanciero({
  refSeccion,
  tituloEnfocadoRef,
}: {
  readonly refSeccion?: RefObject<HTMLElement | null>;
  readonly tituloEnfocadoRef: RefObject<string | null>;
}) {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  // Al desmontarse (llega el contenido, o la reserva de `Suspense` toma su sitio), anota qué encabezado
  // tenía el foco: la limpieza de un efecto de maquetación corre antes de quitar el nodo del documento.
  // Al montarse, lo recupera si la reserva anterior lo tenía.
  useLayoutEffect(() => {
    const reserva = tituloRef.current?.closest('section');
    if (tituloEnfocadoRef.current !== null)
      document.getElementById(tituloEnfocadoRef.current)?.focus({ preventScroll: true });
    return () => {
      const enfocado = document.activeElement;
      tituloEnfocadoRef.current =
        enfocado instanceof HTMLHeadingElement && reserva?.contains(enfocado) === true
          ? enfocado.id
          : null;
    };
  }, [tituloEnfocadoRef]);
  return (
    <section
      ref={refSeccion}
      className="seccion prosa proy-financiero-reserva"
      aria-labelledby={ANCLA_FINANCIERO}
    >
      <h2 id={APARTADOS.financiero.destino} ref={tituloRef} tabIndex={-1}>
        {APARTADOS.financiero.titulo}
      </h2>
      <p className="hist-aviso">Cargando el bloque financiero…</p>
      {Object.values(PARTES_FINANCIERO).map((p) => (
        <h3 key={p.destino} id={p.destino} tabIndex={-1}>
          {p.titulo}
        </h3>
      ))}
    </section>
  );
}

/**
 * Fase R17b: el contenido de «Gasto y saldos» (unos 89 kB con gzip) se descarga al abrir su pestaña, con
 * el índice, con un enlace o con la búsqueda del navegador. Donde todas las pestañas se ven seguidas
 * (`TabPanel`), al acercarse a él. Una vez cargado, se queda.
 */
function BloqueFinanciero({ activo }: { readonly activo: boolean }) {
  const [cerca, refSeccion] = useCercaDeLaPantalla<HTMLElement>();
  const [pedido, setPedido] = useState(activo);
  if (activo && !pedido) setPedido(true);
  const tituloEnfocadoRef = useRef<string | null>(null);
  if (!cerca && !pedido)
    return <ReservaFinanciero refSeccion={refSeccion} tituloEnfocadoRef={tituloEnfocadoRef} />;
  return (
    <Suspense fallback={<ReservaFinanciero tituloEnfocadoRef={tituloEnfocadoRef} />}>
      <Financiero tituloEnfocadoRef={tituloEnfocadoRef} />
    </Suspense>
  );
}

function Panel({
  valor,
  activo,
  mostrar,
  children,
}: {
  readonly valor: IdPestana;
  readonly activo: boolean;
  readonly mostrar: (valor: IdPestana) => void;
  readonly children: ReactNode;
}) {
  const alMostrar = useCallback(() => {
    mostrar(valor);
  }, [mostrar, valor]);
  return (
    <TabPanel prefijo={PREFIJO_PESTANAS} valor={valor} activo={activo} onMostrar={alMostrar}>
      {children}
    </TabPanel>
  );
}

/**
 * Módulo «proyecciones»: salidas de los modelos propios M1 a M4 junto a lo observado. Una pestaña por
 * tema (fase UX8d, propuestas H9 y B2): población, pensiones, cotizantes, y gasto y saldos. Qué es una
 * proyección y con qué escenario se calcula es común a todas y va antes.
 */
export default function Proyecciones() {
  useTituloPagina(seccion.titulo);
  const { pestana, elegir, mostrar } = usePestanaEnUrl<IdPestana>(VALORES_PESTANAS);
  useAnclaPendiente();
  const panel = (valor: IdPestana) => ({ valor, activo: valor === pestana, mostrar });
  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <PageHeader
          pagina="proyecciones"
          antetitulo={antetituloSeccion('proyecciones')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
        />
        <Introduccion />
        <Tabs
          etiqueta="Proyecciones"
          opciones={PESTANAS}
          valor={pestana}
          onCambio={elegir}
          prefijo={PREFIJO_PESTANAS}
        />
        <OnThisPage
          entradas={INDICE_DE[pestana]}
          parte={APARTADO_DE[pestana].titulo}
          otras={{ titulo: 'Otros apartados', entradas: OTRAS_DE[pestana] }}
        />
        <div className="proy-paneles">
          <Panel {...panel('poblacion')}>
            <Demografia />
          </Panel>
          <Panel {...panel('pensiones')}>
            <Pensiones />
          </Panel>
          <Panel {...panel('cotizantes')}>
            <Cotizantes />
          </Panel>
          <Panel {...panel('gasto')}>
            <BloqueFinanciero activo={pestana === 'gasto'} />
          </Panel>
        </div>
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
