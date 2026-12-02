import { useRef, type KeyboardEvent } from 'react';
import './Pestanas.css';

export interface OpcionPestana<T extends string> {
  readonly valor: T;
  readonly etiqueta: string;
}

interface PestanasProps<T extends string> {
  /** Nombre accesible de la lista de pestañas. */
  readonly etiqueta: string;
  readonly opciones: readonly OpcionPestana<T>[];
  readonly valor: T;
  readonly onCambio: (valor: T) => void;
  /** Prefijo de los `id` (el de cada pestaña es `${prefijo}-pestana-${valor}` y el de su panel `…-panel-…`). */
  readonly prefijo: string;
}

/**
 * Pestañas accesibles (patrón WAI-ARIA «tabs» con activación automática): `tablist` con una sola
 * pestaña en el orden de tabulación, flechas, Inicio y Fin para moverse. Cada pestaña controla el
 * panel `${prefijo}-panel-${valor}`, que pinta la página.
 */
export function Pestanas<T extends string>({
  etiqueta,
  opciones,
  valor,
  onCambio,
  prefijo,
}: PestanasProps<T>) {
  const botones = useRef(new Map<T, HTMLButtonElement>());
  const mover = (indice: number) => {
    const destino = opciones[(indice + opciones.length) % opciones.length];
    if (destino === undefined) return;
    onCambio(destino.valor);
    botones.current.get(destino.valor)?.focus();
  };
  const alPulsar = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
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
        mover(opciones.length - 1);
        break;
      default:
    }
  };
  return (
    <div className="pestanas" role="tablist" aria-label={etiqueta}>
      {opciones.map((o, i) => {
        const activa = o.valor === valor;
        return (
          <button
            key={o.valor}
            ref={(nodo) => {
              if (nodo) botones.current.set(o.valor, nodo);
              else botones.current.delete(o.valor);
            }}
            type="button"
            role="tab"
            id={`${prefijo}-pestana-${o.valor}`}
            aria-selected={activa}
            aria-controls={`${prefijo}-panel-${o.valor}`}
            tabIndex={activa ? 0 : -1}
            className={activa ? 'pestana pestana-activa' : 'pestana'}
            onClick={() => {
              onCambio(o.valor);
            }}
            onKeyDown={(e) => {
              alPulsar(e, i);
            }}
          >
            {o.etiqueta}
          </button>
        );
      })}
    </div>
  );
}
