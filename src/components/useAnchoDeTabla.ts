import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * Cómo se ve una tabla en su sitio: cabe entera, se desplaza en horizontal o, en una pantalla estrecha,
 * cada fila es una ficha con sus datos rotulados (fase UX10, propuesta J3).
 */
export type ModoTabla = 'cabe' | 'desplaza' | 'fichas';

export const CLASE_FICHAS = 'tabla-datos-desplazable--fichas';
/** Ancho del sitio (px) por debajo del que una tabla que no cabe pasa a fichas. */
const ANCHO_FICHAS = 560;

/**
 * Se mide como tabla, antes de pintar y cada vez que cambia el tamaño del elemento o de su primer hijo
 * (por ejemplo, al abrir el desplegable que lo contiene). Sin `ResizeObserver` (jsdom), se mide una vez.
 * Fase R17b: las tablas solo se anuncian como región desplazable, con su indicación, cuando lo son.
 */
export function useAnchoDeTabla(
  ref: RefObject<HTMLElement | null>,
  admiteFichas: boolean,
): ModoTabla {
  const [modo, setModo] = useState<ModoTabla>('cabe');
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    const medir = () => {
      el.classList.remove(CLASE_FICHAS);
      const cabe = el.scrollWidth <= el.clientWidth + 1;
      const nuevo = cabe
        ? 'cabe'
        : admiteFichas && el.clientWidth < ANCHO_FICHAS
          ? 'fichas'
          : 'desplaza';
      el.classList.toggle(CLASE_FICHAS, nuevo === 'fichas');
      setModo(nuevo);
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    if (el.firstElementChild) observador.observe(el.firstElementChild);
    return () => {
      observador.disconnect();
    };
  }, [ref, admiteFichas]);
  return modo;
}
