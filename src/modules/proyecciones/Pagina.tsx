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
  esFinanciero,
  INDICE_DE,
  OTRAS_DE,
  PESTANAS,
  PREFIJO_PESTANAS,
  VALORES_PESTANAS,
  type IdFinanciero,
  type IdPestana,
} from './apartados';
import { ESCENARIO_BASE } from './ids-financiero';
import { useCercaDeLaPantalla } from '../otros-sistemas/r10b/useCercaDeLaPantalla';

const seccion = buscarSeccion('proyecciones');

/**
 * El contenido de «Gasto» y de «Saldos y Fondo» (M4, Fase 5-B2) se carga bajo demanda, para no engordar el trozo de
 * la página con la salida de M4 y los datos observados con los que se compara.
 */
const Financiero = lazy(() => import('./Financiero'));

/**
 * Reserva de «Gasto» y de «Saldos y Fondo» mientras no se han cargado: la misma sección con los mismos encabezados
 * (con sus anclas), para que el índice, la navegación por encabezados y los enlaces lleguen a ellos
 * antes de que se cargue. Si uno tiene el foco cuando llega el contenido, este se lo devuelve
 * (`tituloEnfocadoRef`, con su `id`).
 */
function ReservaFinanciero({
  parte,
  tituloEnfocadoRef,
}: {
  readonly parte: IdFinanciero;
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
  const { destino, titulo } = APARTADO_DE[parte];
  return (
    <section className="seccion prosa proy-financiero-reserva" aria-labelledby={destino}>
      <h2 id={destino} ref={tituloRef} tabIndex={-1}>
        {titulo}
      </h2>
      <p className="hist-aviso">Cargando el bloque financiero…</p>
      {INDICE_DE[parte].map((p) => (
        <h3 key={p.destino} id={p.destino} tabIndex={-1}>
          {p.titulo}
        </h3>
      ))}
    </section>
  );
}

/**
 * Fase R17b: el contenido de «Gasto» y de «Saldos y Fondo» (unos 89 kB con gzip) no se descarga al abrir la
 * página, sino al abrir una de las dos pestañas o al acercarse al final de la que se lee (`pedido`): así la
 * búsqueda del navegador también lo encuentra. Una vez cargado, se queda.
 */
function BloqueFinanciero({
  pedido,
  ...props
}: {
  readonly pedido: boolean;
  readonly parte: IdFinanciero;
  readonly escenario: string;
  readonly onEscenario: (id: string) => void;
}) {
  const tituloEnfocadoRef = useRef<string | null>(null);
  const reserva = <ReservaFinanciero parte={props.parte} tituloEnfocadoRef={tituloEnfocadoRef} />;
  if (!pedido) return reserva;
  return (
    <Suspense fallback={reserva}>
      <Financiero {...props} tituloEnfocadoRef={tituloEnfocadoRef} />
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
 * tema (fase UX8d, propuestas H9 y B2): población, pensiones, cotizantes, gasto, y saldos y Fondo. Qué es una
 * proyección y con qué escenario se calcula es común a todas y va antes.
 */
export default function Proyecciones() {
  useTituloPagina(seccion.titulo);
  const { pestana, elegir, mostrar } = usePestanaEnUrl<IdPestana>(VALORES_PESTANAS);
  useAnclaPendiente();
  const [cercaDelFinal, refFinal] = useCercaDeLaPantalla();
  const [abierto, setAbierto] = useState(esFinanciero(pestana));
  if (esFinanciero(pestana) && !abierto) setAbierto(true);
  const [escenario, setEscenario] = useState<string>(ESCENARIO_BASE);
  const financiero = {
    pedido: abierto || cercaDelFinal,
    escenario,
    onEscenario: setEscenario,
  };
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
            <BloqueFinanciero parte="gasto" {...financiero} />
          </Panel>
          <Panel {...panel('saldos')}>
            <BloqueFinanciero parte="saldos" {...financiero} />
          </Panel>
          <div ref={refFinal} />
        </div>
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
