import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ATRIBUTO_PANEL, EVENTO_PANEL, mostrarPanel } from './anclas';
import './Tabs.css';

export interface OpcionPestana<T extends string> {
  readonly valor: T;
  readonly etiqueta: string;
}

interface TabsProps<T extends string> {
  /** Nombre accesible de la lista de pestañas. */
  readonly etiqueta: string;
  readonly opciones: readonly OpcionPestana<T>[];
  readonly valor: T;
  readonly onCambio: (valor: T) => void;
  /** Prefijo de los `id` (el de cada pestaña es `${prefijo}-pestana-${valor}` y el de su panel `…-panel-…`). */
  readonly prefijo: string;
}

/**
 * `true` si el navegador encuentra con su búsqueda lo que está en un panel oculto
 * (`hidden="until-found"`) y avisa al mostrarlo. Donde no, los paneles se ven todos, uno detrás de
 * otro: la búsqueda en la página funciona en cualquier navegador.
 */
const buscaEnLoOculto = (): boolean => 'onbeforematch' in document.documentElement;

/**
 * Pestañas accesibles (patrón WAI-ARIA «tabs» con activación automática): `tablist` con una sola
 * pestaña en el orden de tabulación, flechas, Inicio y Fin para moverse. Cada pestaña controla el
 * panel `${prefijo}-panel-${valor}`: un `TabPanel`, o el que pinte la página si carga su contenido al
 * elegirlo.
 */
export function Tabs<T extends string>({
  etiqueta,
  opciones,
  valor,
  onCambio,
  prefijo,
}: TabsProps<T>) {
  const botones = useRef(new Map<T, HTMLButtonElement>());
  const elegir = (destino: T) => {
    onCambio(destino);
    const panel = document.getElementById(`${prefijo}-panel-${destino}`);
    // Con todos los paneles a la vista, la pestaña lleva al suyo.
    if (panel?.hasAttribute(ATRIBUTO_PANEL) === true && !buscaEnLoOculto())
      (panel.scrollIntoView as Element['scrollIntoView'] | undefined)?.call(panel);
  };
  const mover = (indice: number) => {
    const destino = opciones[(indice + opciones.length) % opciones.length];
    if (destino === undefined) return;
    elegir(destino.valor);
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
              elegir(o.valor);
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

interface TabPanelProps {
  readonly prefijo: string;
  readonly valor: string;
  readonly activo: boolean;
  /**
   * El panel se ha mostrado sin pulsar su pestaña: contiene el destino de un enlace o lo que el lector
   * ha buscado con el navegador. La página pasa a esa pestaña.
   */
  readonly onMostrar: () => void;
  readonly children: ReactNode;
}

/**
 * Panel de una pestaña, con la misma rejilla que la página. El contenido de los que no se ven sigue en
 * la página: lo encuentran la búsqueda del navegador y los enlaces a sus apartados, que cambian de
 * pestaña, y se imprime.
 */
export function TabPanel({ prefijo, valor, activo, onMostrar, children }: TabPanelProps) {
  const panel = useRef<HTMLDivElement>(null);

  // React no admite el valor «until-found» de `hidden`: se pone a mano antes de pintar.
  useLayoutEffect(() => {
    const p = panel.current;
    if (p === null) return;
    if (activo || !buscaEnLoOculto()) p.removeAttribute('hidden');
    else p.setAttribute('hidden', 'until-found');
  }, [activo]);

  useLayoutEffect(() => {
    const p = panel.current;
    if (p === null) return;
    const alBuscar = (evento: Event) => {
      if (evento.target !== p) return;
      mostrarPanel(p);
      onMostrar();
    };
    p.addEventListener('beforematch', alBuscar);
    p.addEventListener(EVENTO_PANEL, onMostrar);
    return () => {
      p.removeEventListener('beforematch', alBuscar);
      p.removeEventListener(EVENTO_PANEL, onMostrar);
    };
  }, [onMostrar]);

  return (
    <div
      ref={panel}
      id={`${prefijo}-panel-${valor}`}
      role="tabpanel"
      aria-labelledby={`${prefijo}-pestana-${valor}`}
      className="articulo pestana-panel"
      {...{ [ATRIBUTO_PANEL]: valor }}
    >
      {children}
    </div>
  );
}
