import { useId, useRef } from 'react';
import type { Dato } from '../engine/esquema-datos';
import { DataTypeTags } from './DataTypeTags';
import { ETIQUETA_NATURALEZA, fuentesUnicas, tiposDeFuentes } from './fuentes';
import type { DatoRotulado, ReferenciaFuente } from './fuentes';
import { crearGrupoDialogos, useDialogoModal, useDialogoUnico } from './dialogoModal';
import './SourceLine.css';

interface SourceLineProps {
  /** Uno o varios datos; las fuentes repetidas se muestran una sola vez. */
  datos: DatoRotulado | readonly DatoRotulado[];
  /**
   * Título del gráfico, la tabla o el bloque al que pertenece la fuente. Si se indica, el botón
   * tiene un nombre accesible único («Fuentes: título») y el desplegable lo repite.
   */
  titulo?: string;
}

/** Desplegables de fuentes: solo uno abierto a la vez. */
const GRUPO_FUENTES = crearGrupoDialogos();

/**
 * Línea de fuente generada a partir de los datos: la palabra «Fuentes» (o «Fuente») como botón que
 * abre un desplegable con una línea por fuente: el organismo y el conjunto de datos en forma corta
 * (fase RF1, `src/engine/fuente-corta.ts`), como enlace a la fuente oficial, y la naturaleza si el
 * dato la declara. Si la fuente es una norma, los artículos que respaldan el dato. El título completo,
 * la cita literal y el resto de la ubicación siguen en `/data`. Si el dato declara
 * su naturaleza, su etiqueta («Dato observado», «Cálculo de la web» o «Proyección», fase UX5) se
 * muestra siempre junto al botón, sin abrir nada: una proyección nunca debe leerse como un dato
 * observado. Los gráficos no usan esta línea: la fuente es uno de sus botones (`Chart`).
 *
 * La fecha de descarga y la confianza siguen en los datos (`fetchedAt`, `confidence`) y se validan
 * con `npm run validate:data`, pero la interfaz no las muestra, ni siquiera a los lectores de pantalla.
 */
export function SourceLine({ datos, titulo }: SourceLineProps) {
  const lista: readonly DatoRotulado[] = Array.isArray(datos) ? datos : [datos as Dato];
  const fuentes = fuentesUnicas(lista);
  const boton = useRef<HTMLButtonElement>(null);
  const { abierto, abrir, cerrar } = useDialogoUnico(GRUPO_FUENTES, boton);

  if (fuentes.length === 0) return null;
  const etiquetaBoton = fuentes.length === 1 ? 'Fuente' : 'Fuentes';
  return (
    <div className="linea-fuente">
      <button
        ref={boton}
        type="button"
        className="linea-fuente-boton"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        {...(titulo === undefined ? {} : { 'aria-label': `${etiquetaBoton}: ${titulo}` })}
        onClick={abierto ? cerrar : abrir}
      >
        {etiquetaBoton}
      </button>
      <DataTypeTags tipos={tiposDeFuentes(fuentes)} />
      {abierto ? (
        <DialogoFuentes
          fuentes={fuentes}
          etiqueta={etiquetaBoton}
          {...(titulo === undefined ? {} : { titulo })}
          onCerrar={cerrar}
        />
      ) : null}
    </div>
  );
}

/** Una línea por fuente: el nombre corto, como enlace, y los artículos si es una norma. */
export function ListaFuentes({ fuentes }: { readonly fuentes: readonly ReferenciaFuente[] }) {
  return (
    <ul className="fuentes-lista">
      {fuentes.map((fuente) => (
        <li key={fuente.clave} className="fuentes-dialogo-fuente">
          <a className="fuentes-dialogo-enlace" href={fuente.url}>
            {fuente.texto}
          </a>
          {fuente.naturaleza || fuente.articulos.length > 0 ? (
            <dl className="fuentes-dialogo-datos">
              {fuente.naturaleza ? (
                <div>
                  <dt>Tipo de dato</dt>
                  <dd>{ETIQUETA_NATURALEZA[fuente.naturaleza]}</dd>
                </div>
              ) : null}
              {fuente.articulos.length > 0 ? (
                <div>
                  <dt>{fuente.articulos.length === 1 ? 'Artículo' : 'Artículos'}</dt>
                  {fuente.articulos.map((a) => (
                    <dd key={a}>{a}</dd>
                  ))}
                </div>
              ) : null}
            </dl>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function DialogoFuentes({
  fuentes,
  etiqueta,
  titulo,
  onCerrar,
}: {
  readonly fuentes: readonly ReferenciaFuente[];
  readonly etiqueta: string;
  readonly titulo?: string;
  readonly onCerrar: () => void;
}) {
  const idTitulo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const cerrarBoton = useRef<HTMLButtonElement>(null);
  useDialogoModal(dialogo, cerrarBoton, onCerrar);

  return (
    <dialog ref={dialogo} className="fuentes-dialogo" aria-labelledby={idTitulo}>
      <div className="fuentes-dialogo-contenido">
        <div className="fuentes-dialogo-cabecera">
          <p id={idTitulo} className="fuentes-dialogo-titulo">
            {titulo === undefined ? etiqueta : `${etiqueta}: ${titulo}`}
          </p>
          <button
            ref={cerrarBoton}
            type="button"
            className="fuentes-dialogo-cerrar"
            onClick={onCerrar}
          >
            Cerrar
          </button>
        </div>
        <ListaFuentes fuentes={fuentes} />
      </div>
    </dialog>
  );
}
