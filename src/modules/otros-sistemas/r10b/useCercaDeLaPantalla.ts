import { useEffect, useRef, useState } from 'react';
import { reponiendoPosicion } from '../../../components/posicion';

/**
 * Devuelve `true` cuando el elemento está cerca de la zona visible (o enseguida, si el navegador no
 * tiene `IntersectionObserver` o si se vuelve al punto de antes de refrescar, que puede estar dentro o
 * más abajo). Una vez cargado no se vuelve a descargar.
 */
export function useCercaDeLaPantalla<T extends HTMLElement = HTMLDivElement>(): [
  boolean,
  React.RefObject<T | null>,
] {
  const ref = useRef<T>(null);
  const [cerca, setCerca] = useState(
    () => typeof IntersectionObserver === 'undefined' || reponiendoPosicion(),
  );
  useEffect(() => {
    const el = ref.current;
    if (cerca || el === null) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setCerca(true);
          observador.disconnect();
        }
      },
      { rootMargin: '900px 0px' },
    );
    observador.observe(el);
    return () => {
      observador.disconnect();
    };
  }, [cerca]);
  return [cerca, ref];
}
