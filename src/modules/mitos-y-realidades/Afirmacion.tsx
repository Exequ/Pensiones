import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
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

interface AfirmacionProps {
  readonly mito: Mito;
  /** Posición en el catálogo (desde cero) y número de afirmaciones del catálogo. */
  readonly indice: number;
  readonly total: number;
  /**
   * Conclusión visible bajo el título (fase RV): responde a la afirmación con lo que muestran los datos
   * y los cálculos de la web, con sus cifras, y enlaza la página que la calcula si la hay.
   */
  readonly resumen: ReactNode;
  /** «Qué se puede medir» (plegado): el detalle de qué datos hay y con qué definición. */
  readonly medible?: ReactNode;
  /**
   * Definiciones de los cálculos de la tarjeta y notas extensas (fase RT): van al desplegable
   * «Definiciones y límites», bajo «Más detalle».
   */
  readonly detalle?: ReactNode;
  /** Gráficos, tablas y «Cómo leerlo». */
  readonly children: ReactNode;
  /** Páginas de la web donde ya está el dato. */
  readonly enlaces: readonly EnlaceSeccion[];
}

/**
 * Tarjeta de una afirmación circulante. La estructura es la misma para todas, en el orden del
 * catálogo (fase RT): la afirmación tal como circula, la conclusión con lo que muestran los datos y
 * los cálculos de la web (fase RV), los gráficos y las tablas con su fuente (y su «Cómo leerlo»
 * plegado), y un único desplegable «Definiciones y límites» con lo que se puede medir, las
 * definiciones alternativas lado a lado, los límites de los datos y lo que falta. Después, los
 * enlaces a otras páginas.
 */
export function Afirmacion({
  mito,
  indice,
  total,
  resumen,
  medible,
  detalle,
  children,
  enlaces,
}: AfirmacionProps) {
  const idTitulo = `${mito.id}-titulo`;
  const pendiente = mitoPendienteDeRevision(mito);
  return (
    <section className="seccion prosa mito" id={mito.id} aria-labelledby={idTitulo}>
      <p className="mito-numero">
        Afirmación {indice + 1} de {total}
      </p>
      <h2 className="mito-titulo" id={idTitulo} tabIndex={-1}>
        {mito.enunciado}
      </h2>
      {pendiente ? <EtiquetaPendiente idMito={mito.id} /> : null}

      <div className="mito-resumen">{resumen}</div>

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
            <h3 className="plegable-subtitulo">Más detalle</h3>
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
    </section>
  );
}
