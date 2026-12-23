import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { EVENTO_DESTINO } from '../../components/anclas';
import { Collapsible } from '../../components/Collapsible';
import { Definition } from '../../components/Definition';
import type { ArchivoMitos } from '../../engine/esquema-datos';
import { buscarSeccion, type SlugSeccion } from '../secciones';
import { DefinicionMitos } from './DefinicionMitos';
import { mitoPendienteDeRevision } from './revision';

export type Mito = ArchivoMitos['mitos'][number];

export interface EnlaceSeccion {
  readonly slug: SlugSeccion;
}

/** Etiqueta discreta de estado, con su definición del módulo en un desplegable. */
function EtiquetaPendiente({ idMito }: { readonly idMito: string }) {
  return (
    <details className="mito-revision">
      <summary>Pendiente de revisión</summary>
      <DefinicionMitos id="pendiente-de-revision" ancla={`${idMito}-pendiente-de-revision`} />
    </details>
  );
}

/** Las palabras con las que la respuesta corta contesta a la afirmación («En promedio, sí.»). */
export function Clave({ children }: { readonly children: ReactNode }) {
  return <strong className="mito-clave">{children}</strong>;
}

interface AfirmacionProps {
  readonly mito: Mito;
  /** Posición en el catálogo (desde cero) y número de afirmaciones del catálogo. */
  readonly indice: number;
  readonly total: number;
  /**
   * Respuesta corta (fase UX8a, propuesta H1), siempre a la vista: las primeras frases de la conclusión
   * (fase RV), enteras y con sus cifras, hasta que responden a la afirmación.
   */
  readonly respuesta: ReactNode;
  /**
   * Resto de la conclusión, si lo hay: sigue donde acaba `respuesta`, sin repetirla, al abrir la
   * afirmación. Enlaza la página que la calcula si la hay.
   */
  readonly resumen?: ReactNode;
  /** «Qué se puede medir» (plegado): el detalle de qué datos hay y con qué definición. */
  readonly medible?: ReactNode;
  /**
   * Definiciones de los cálculos de la tarjeta y notas extensas (fase RT): van al desplegable
   * «Definiciones y límites», bajo el subtítulo `tituloDetalle`, que dice qué son.
   */
  readonly detalle?: ReactNode;
  readonly tituloDetalle?: string;
  /** Gráficos, tablas y «Cómo leerlo». */
  readonly children: ReactNode;
  /** Páginas de la web donde ya está el dato. */
  readonly enlaces: readonly EnlaceSeccion[];
}

/**
 * Tarjeta de una afirmación circulante. A la vista, la afirmación tal como circula y su respuesta corta;
 * al pulsar, la explicación completa (fase UX8a): el resto de la conclusión, los gráficos y las tablas
 * con su fuente, un único desplegable «Definiciones y límites» (lo que se puede medir, las definiciones
 * alternativas, los límites de los datos y lo que falta) y los enlaces a otras páginas.
 *
 * Es el mismo acordeón que el de «Fuentes»: el `<h2>` contiene un botón con `aria-expanded`, y el panel
 * cerrado sigue en la página con `hidden="until-found"`, así que la búsqueda del navegador lo encuentra
 * y lo abre. También lo abre un enlace a la afirmación o a algo de dentro (`irAEncabezado`).
 */
export function Afirmacion({
  mito,
  indice,
  total,
  respuesta,
  resumen,
  medible,
  detalle,
  tituloDetalle,
  children,
  enlaces,
}: AfirmacionProps) {
  const idTitulo = `${mito.id}-titulo`;
  const idPanel = `${mito.id}-explicacion`;
  const idRespuesta = `${mito.id}-respuesta`;
  const pendiente = mitoPendienteDeRevision(mito);
  const [abierta, setAbierta] = useState(false);
  const seccion = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // React no admite aún el valor «until-found» de `hidden`: se pone a mano antes de pintar.
  useLayoutEffect(() => {
    if (abierta) panel.current?.removeAttribute('hidden');
    else panel.current?.setAttribute('hidden', 'until-found');
  }, [abierta]);

  useEffect(() => {
    const s = seccion.current;
    const abrir = () => {
      // Sin esperar a React: `irAEncabezado` lleva el foco a continuación y el destino puede estar dentro.
      panel.current?.removeAttribute('hidden');
      setAbierta(true);
    };
    // En la fase de captura, porque el evento del destino no sube.
    s?.addEventListener(EVENTO_DESTINO, abrir, true);
    s?.addEventListener('beforematch', abrir, true);
    return () => {
      s?.removeEventListener(EVENTO_DESTINO, abrir, true);
      s?.removeEventListener('beforematch', abrir, true);
    };
  }, []);

  return (
    <section ref={seccion} className="mito" id={mito.id} aria-labelledby={idTitulo}>
      <div className="mito-cabecera" data-abierta={abierta ? '' : undefined}>
        <div>
          <p className="mito-numero">
            Afirmación {indice + 1} de {total}
          </p>
          <h2 className="mito-titulo" id={idTitulo} tabIndex={-1}>
            <button
              type="button"
              className="mito-boton"
              aria-expanded={abierta}
              aria-controls={idPanel}
              aria-describedby={idRespuesta}
              onClick={() => {
                setAbierta((a) => !a);
              }}
            >
              {mito.enunciado}
            </button>
          </h2>
        </div>
        <div>
          <p className="mito-respuesta" id={idRespuesta}>
            {respuesta}
          </p>
          {pendiente ? <EtiquetaPendiente idMito={mito.id} /> : null}
        </div>
      </div>

      <div ref={panel} id={idPanel} className="mito-panel prosa" data-plegable-panel="">
        {resumen ? <div className="mito-resumen">{resumen}</div> : null}

        {children}

        <Collapsible titulo="Definiciones y límites" className="mito-detalle">
          {medible ? (
            <>
              <h3 className="plegable-subtitulo">Qué se puede medir</h3>
              {medible}
            </>
          ) : null}
          {detalle ? (
            <>
              <h3 className="plegable-subtitulo">{tituloDetalle}</h3>
              {detalle}
            </>
          ) : null}
          <h3 className="plegable-subtitulo">Definiciones alternativas</h3>
          <div className="mito-definiciones">
            {mito.definiciones.map((d) =>
              d.definicionId === undefined ? (
                <Definition key={d.nombre} termino={d.nombre}>
                  {d.literal}
                </Definition>
              ) : (
                <DefinicionMitos key={d.nombre} id={d.definicionId} />
              ),
            )}
          </div>
          <h3 className="plegable-subtitulo">Límites de los datos</h3>
          <ul>
            {mito.noSePuedeConcluir.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {mito.faltan && mito.faltan.length > 0 ? (
            <>
              <h3 className="plegable-subtitulo">Qué falta en los datos</h3>
              <ul>
                {mito.faltan.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          ) : null}
        </Collapsible>

        {enlaces.length > 0 ? (
          <>
            <h3>Dónde ver más</h3>
            <ul className="mito-enlaces">
              {enlaces.map((e) => (
                <li key={e.slug}>
                  <Link to={`/${e.slug}`}>{buscarSeccion(e.slug).tituloNav}</Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </section>
  );
}
