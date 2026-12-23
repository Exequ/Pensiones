import { useRef, type KeyboardEvent } from 'react';
import { Collapsible } from '../../components/Collapsible';
import { InternalLink } from '../../components/InternalLink';
import type { ReformaVista } from './datos-reformas';
import { ID_FICHA } from './FichaReforma';
import { buscaEnLoOculto, idPanel, idPestana } from './seleccion';

export const ID_LINEA = 'ref-linea';

/** Título de la línea del tiempo (lo repite el índice «En esta página»). */
export const TITULO_LINEA = 'Línea del tiempo';

interface LineaDelTiempoProps {
  /** Normas en orden cronológico. */
  readonly reformas: readonly ReformaVista[];
  /** Identificador de la norma elegida. */
  readonly elegida: string;
  readonly onElegir: (id: string) => void;
}

/** Una columna del eje: un año, con las normas aprobadas en él (ninguna, en los años sin normas). */
interface Anio {
  readonly anio: string;
  readonly normas: readonly ReformaVista[];
}

const anioDe = (r: ReformaVista): string => r.norma.fecha.slice(0, 4);

/** Todos los años entre la primera y la última norma, para que la distancia en el eje sea tiempo. */
function aniosDelEje(reformas: readonly ReformaVista[]): readonly Anio[] {
  const primera = reformas[0];
  const ultima = reformas.at(-1);
  if (primera === undefined || ultima === undefined) return [];
  const desde = Number(anioDe(primera));
  const hasta = Number(anioDe(ultima));
  return Array.from({ length: hasta - desde + 1 }, (_, i) => {
    const anio = String(desde + i);
    return { anio, normas: reformas.filter((r) => anioDe(r) === anio) };
  });
}

/**
 * Línea del tiempo (fase UX8b, propuesta H2): un punto por norma sobre un eje de años, por fecha de
 * aprobación y sin otro criterio. Los puntos son pestañas (patrón WAI-ARIA «tabs», como `Tabs`): uno
 * solo en el orden de tabulación; flechas, Inicio y Fin para moverse, y al moverse se elige la norma.
 * Debajo, la misma relación como lista de enlaces, para buscar una norma por su nombre.
 */
export function LineaDelTiempo({ reformas, elegida, onElegir }: LineaDelTiempoProps) {
  const puntos = useRef(new Map<string, HTMLButtonElement>());

  const mover = (indice: number) => {
    const destino = reformas[(indice + reformas.length) % reformas.length];
    if (destino === undefined) return;
    onElegir(destino.id);
    puntos.current.get(destino.id)?.focus();
  };
  const alPulsarTecla = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    switch (evento.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        evento.preventDefault();
        mover(indice + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        evento.preventDefault();
        mover(indice - 1);
        break;
      case 'Home':
        evento.preventDefault();
        mover(0);
        break;
      case 'End':
        evento.preventDefault();
        mover(reformas.length - 1);
        break;
      default:
    }
  };
  const alPulsar = (id: string) => {
    onElegir(id);
    // Sin paneles ocultos (todas las fichas a la vista), el punto lleva a la suya.
    const panel = document.getElementById(idPanel(id));
    if (!buscaEnLoOculto())
      (panel?.scrollIntoView as Element['scrollIntoView'] | undefined)?.call(panel);
  };

  return (
    <nav className="ref-linea ancho-completo" aria-labelledby={`${ID_LINEA}-titulo`}>
      <h2 className="ref-linea-titulo" id={`${ID_LINEA}-titulo`} tabIndex={-1}>
        {TITULO_LINEA}
      </h2>
      <div className="ref-eje" role="tablist" aria-label="Normas, por fecha de aprobación">
        {aniosDelEje(reformas).map(({ anio, normas }) =>
          normas.length === 0 ? (
            <span key={anio} className="ref-eje-hueco" aria-hidden="true" />
          ) : (
            <div
              key={anio}
              className="ref-eje-anio"
              role="presentation"
              {...(normas.some((r) => r.id === elegida) ? { 'data-elegido': '' } : {})}
            >
              <span className="ref-eje-rotulo" aria-hidden="true">
                {anio}
              </span>
              <div className="ref-eje-puntos" role="presentation">
                {normas.map((r) => {
                  const activa = r.id === elegida;
                  return (
                    <button
                      key={r.id}
                      ref={(nodo) => {
                        if (nodo) puntos.current.set(r.id, nodo);
                        else puntos.current.delete(r.id);
                      }}
                      type="button"
                      role="tab"
                      id={idPestana(r.id)}
                      className="ref-eje-punto"
                      aria-selected={activa}
                      aria-controls={idPanel(r.id)}
                      aria-label={`${r.nombre}, ${r.aprobacion}`}
                      title={r.nombre}
                      tabIndex={activa ? 0 : -1}
                      onClick={() => {
                        alPulsar(r.id);
                      }}
                      onKeyDown={(e) => {
                        alPulsarTecla(e, reformas.indexOf(r));
                      }}
                    >
                      <svg aria-hidden="true" focusable="false">
                        <circle />
                      </svg>
                    </button>
                  );
                })}
              </div>
            </div>
          ),
        )}
      </div>
      <Collapsible titulo="Las normas en una lista" tipo="lista">
        <ol className="ref-linea-lista">
          {reformas.map((r) => (
            <li key={r.id}>
              <time className="ref-linea-fecha" dateTime={r.norma.fecha}>
                {r.aprobacion}
              </time>
              <InternalLink
                destino={`${ID_FICHA(r.id)}-titulo`}
                // Con los paneles ocultos, el propio desplazamiento al encabezado elige la norma.
                {...(buscaEnLoOculto()
                  ? {}
                  : {
                      onIr: () => {
                        onElegir(r.id);
                      },
                    })}
              >
                {r.nombre}
              </InternalLink>
            </li>
          ))}
        </ol>
      </Collapsible>
    </nav>
  );
}
