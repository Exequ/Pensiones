import { movimientoReducido } from './anclas';

/** Marca de las líneas de un gráfico, que se dibujan de izquierda a derecha al llegar a él. */
export const ATRIBUTO_LINEA = 'data-linea';

const DURACION_MS = 700;
/** Parte del gráfico que tiene que verse para empezar. */
const PARTE_VISIBLE = 0.35;
/** Espera máxima (ms) con la línea sin dibujar cuando el gráfico se queda a medias en la pantalla. */
const ESPERA_MS = 900;

/**
 * La línea que se dibuja (fase UX10, propuesta K7): corta, una sola vez y nada con movimiento reducido.
 * Usa la API de animaciones web, así que sin ella, sin `IntersectionObserver` o al imprimir la línea está
 * entera desde el principio. Devuelve cómo dejarlo. `alEmpezar` avisa de que ya no se repite.
 */
export function dibujarLineas(grafico: Element, alEmpezar: () => void): () => void {
  const lineas = [...grafico.querySelectorAll(`[${ATRIBUTO_LINEA}]`)];
  const puede =
    typeof IntersectionObserver === 'function' &&
    typeof lineas[0]?.animate === 'function' &&
    !movimientoReducido();
  if (!puede) return () => {};
  let animaciones: Animation[] = [];
  let espera: number | undefined;
  const correr = () => {
    window.clearTimeout(espera);
    observador.disconnect();
    for (const a of animaciones) a.play();
  };
  const observador = new IntersectionObserver(
    ([entrada]) => {
      if (entrada?.isIntersecting !== true) return;
      if (animaciones.length === 0) {
        alEmpezar();
        // En pausa, sin dibujar, desde que asoma el gráfico: así no se ve entera y luego desaparece.
        animaciones = lineas.map((l) => {
          const a = l.animate(
            [{ clipPath: 'inset(-20px 100% -20px 0)' }, { clipPath: 'inset(-20px 0 -20px 0)' }],
            { duration: DURACION_MS, easing: 'ease-out' },
          );
          a.pause();
          return a;
        });
        espera = window.setTimeout(correr, ESPERA_MS);
      }
      if (entrada.intersectionRatio >= PARTE_VISIBLE) correr();
    },
    { threshold: [0, PARTE_VISIBLE] },
  );
  observador.observe(grafico);
  return () => {
    window.clearTimeout(espera);
    observador.disconnect();
    for (const a of animaciones) a.cancel();
  };
}
