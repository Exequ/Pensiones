/**
 * Ayudante de prueba (fase RT): espera a que terminen de cargarse los apartados diferidos de una
 * página (todos los `Suspense` con un texto «Cargando…» de reserva), para que las pruebas de voz,
 * neutralidad y frases meta recorran también su contenido. El contenido plegado (`<details>`) está
 * siempre en el DOM y lo recorren sin abrir nada.
 */
import { waitFor } from '@testing-library/react';

/** Patrón de los textos de reserva de los `Suspense` de la web. */
export const PATRON_CARGANDO = /Cargando/;

export async function esperarDiferidos(raiz: HTMLElement, plazo = 30000): Promise<void> {
  await waitFor(
    () => {
      if (PATRON_CARGANDO.test(raiz.textContent)) throw new Error('pendiente');
    },
    { timeout: plazo },
  );
  // Los gráficos y las tablas terminan de pintar tras la carga perezosa.
  await new Promise((r) => setTimeout(r, 150));
  if (PATRON_CARGANDO.test(raiz.textContent)) await esperarDiferidos(raiz, plazo);
}
