import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * `true` si el contenido del elemento es más ancho que el propio elemento (se desplaza en horizontal).
 * Se mide antes de pintar y cada vez que cambia el tamaño del elemento o de su primer hijo (por
 * ejemplo, al abrir el desplegable que lo contiene). Sin `ResizeObserver` (jsdom), se mide una vez.
 * Fase R17b: las tablas solo se anuncian como región desplazable, con su indicación, cuando lo son.
 */
export function useDesbordaHorizontal(ref: RefObject<HTMLElement | null>): boolean {
  const [desborda, setDesborda] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    const medir = () => {
      setDesborda(el.scrollWidth > el.clientWidth + 1);
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    if (el.firstElementChild) observador.observe(el.firstElementChild);
    return () => {
      observador.disconnect();
    };
  }, [ref]);
  return desborda;
}
