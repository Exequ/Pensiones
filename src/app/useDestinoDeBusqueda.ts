import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { irAEncabezado } from '../components/anclas';
import { tituloDeGrafico } from '../engine/buscador';
import { reponiendoPosicion } from '../components/posicion';

/** Tiempo (ms) que se espera a que la página, o el gráfico, se cargue. */
const PLAZO = 8000;
const CADA = 100;

interface Busqueda {
  readonly destino: string;
  /** Título del gráfico, si el resultado es uno: puede cargarse después que su apartado. */
  readonly grafico?: string;
}

const graficoDe = (titulo: string): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>('figure.grafico')].find(
    (f) => tituloDeGrafico(f.querySelector('.grafico-titulo')?.textContent ?? '') === titulo,
  );

/**
 * Lleva al resultado elegido en el buscador, esté en esta página o en otra: espera a que aparezca y, si
 * es un gráfico, va primero a su apartado y después a él. Si el lector se mueve por su cuenta, lo deja.
 */
export function useDestinoDeBusqueda(): void {
  const { state, key } = useLocation() as { state: { busqueda?: Busqueda } | null; key: string };
  const busqueda = state?.busqueda;
  useEffect(() => {
    if (busqueda === undefined || reponiendoPosicion()) return;
    const inicio = Date.now();
    let enApartado = false;
    const parar = () => {
      window.clearInterval(id);
      window.removeEventListener('wheel', parar);
      window.removeEventListener('touchmove', parar);
      window.removeEventListener('keydown', parar);
    };
    const probar = () => {
      if (Date.now() - inicio > PLAZO) {
        parar();
        return;
      }
      const grafico = busqueda.grafico === undefined ? undefined : graficoDe(busqueda.grafico);
      if (grafico !== undefined) {
        grafico.id ||= `grafico-buscado-${key}`;
        if (irAEncabezado(grafico.id)) parar();
        return;
      }
      if (!enApartado) enApartado = irAEncabezado(busqueda.destino);
      if (enApartado && busqueda.grafico === undefined) parar();
    };
    const id = window.setInterval(probar, CADA);
    window.addEventListener('wheel', parar, { passive: true });
    window.addEventListener('touchmove', parar, { passive: true });
    window.addEventListener('keydown', parar);
    return parar;
  }, [busqueda, key]);
}
