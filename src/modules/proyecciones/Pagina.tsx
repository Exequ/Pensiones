import { lazy, Suspense, useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import { useTituloPagina } from '../../app/useTituloPagina';
import { Kicker } from '../../components/Kicker';
import { Lead } from '../../components/Lead';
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
import { APARTADOS, INDICE } from './apartados';
import { ANCLA_FINANCIERO } from './ids-financiero';
import { useCercaDeLaPantalla } from '../otros-sistemas/r10b/useCercaDeLaPantalla';

const seccion = buscarSeccion('proyecciones');

/**
 * El bloque «Sistema financiero (M4)» (Fase 5-B2) se carga bajo demanda, para no engordar el trozo de
 * la página con la salida de M4 y los datos observados con los que se compara.
 */
const Financiero = lazy(() => import('./Financiero'));

/**
 * Reserva del bloque financiero mientras no se ha cargado: la misma sección con el mismo encabezado
 * (con su ancla), para que el índice «En esta página», la navegación por encabezados y los enlaces
 * lleguen a él antes de que se cargue. Si el encabezado tiene el foco cuando llega el bloque, el
 * bloque se lo devuelve (`tituloEnfocadoRef`).
 */
function ReservaFinanciero({
  refSeccion,
  tituloEnfocadoRef,
}: {
  readonly refSeccion?: RefObject<HTMLElement | null>;
  readonly tituloEnfocadoRef: RefObject<boolean>;
}) {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  // Al desmontarse (llega el bloque, o la reserva de `Suspense` toma su sitio), anota si el
  // encabezado tenía el foco: la limpieza de un efecto de maquetación corre antes de quitar el nodo del
  // documento. Al montarse, lo recupera si la reserva anterior lo tenía.
  useLayoutEffect(() => {
    const titulo = tituloRef.current;
    if (tituloEnfocadoRef.current) titulo?.focus({ preventScroll: true });
    return () => {
      tituloEnfocadoRef.current = titulo !== null && document.activeElement === titulo;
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
    </section>
  );
}

/**
 * Fase R17b: el bloque financiero (unos 89 kB con gzip, el 12 % de lo que descargaba la página al
 * abrirla) se descarga al acercarse a él en la página, al llegar con un enlace que apunta a él o al
 * pulsar su entrada del índice (que lleva el foco a su encabezado y lo acerca).
 */
function BloqueFinanciero() {
  const { state } = useLocation() as { state: { ancla?: unknown } | null };
  const pedido = state?.ancla === ANCLA_FINANCIERO;
  const [cerca, refSeccion] = useCercaDeLaPantalla<HTMLElement>();
  const tituloEnfocadoRef = useRef(false);
  if (!cerca && !pedido)
    return <ReservaFinanciero refSeccion={refSeccion} tituloEnfocadoRef={tituloEnfocadoRef} />;
  return (
    <Suspense fallback={<ReservaFinanciero tituloEnfocadoRef={tituloEnfocadoRef} />}>
      <Financiero tituloEnfocadoRef={tituloEnfocadoRef} />
    </Suspense>
  );
}

/** Módulo «proyecciones»: salidas de los modelos propios M1 a M4 junto a lo observado. */
export default function Proyecciones() {
  useTituloPagina(seccion.titulo);
  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>{antetituloSeccion('proyecciones')}</Kicker>
          <h1>{seccion.titulo}</h1>
          <Lead>{seccion.resumen}</Lead>
        </header>
        <OnThisPage entradas={INDICE} />
        <Introduccion />
        <Demografia />
        <Pensiones />
        <Cotizantes />
        <BloqueFinanciero />
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
