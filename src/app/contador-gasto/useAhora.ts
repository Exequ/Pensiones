import { useEffect, useState } from 'react';

const CONSULTA_MOVIMIENTO_REDUCIDO = '(prefers-reduced-motion: reduce)';
/** Cada cuánto se actualiza el contador (ms): cada dos segundos; cada diez con movimiento reducido. */
export const INTERVALO_NORMAL_MS = 2000;
export const INTERVALO_REDUCIDO_MS = 10_000;

function prefiereMovimientoReducido(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia(CONSULTA_MOVIMIENTO_REDUCIDO).matches
  );
}

/** Intervalo de actualización según la preferencia de movimiento (ms). */
export function intervaloActualizacion(reducido: boolean): number {
  return reducido ? INTERVALO_REDUCIDO_MS : INTERVALO_NORMAL_MS;
}

/**
 * Instante actual (ms desde la época) que se actualiza con un intervalo: cada dos segundos, o cada
 * diez si la persona prefiere movimiento reducido. Se detiene mientras la pestaña no es visible y, al
 * volver, recalcula el instante al momento (el valor sale del reloj, no de sumar ticks, así que no se
 * desfasa). `animar` es verdadero solo en las actualizaciones del intervalo con movimiento normal: el
 * primer pintado, el regreso a la pestaña y el movimiento reducido cambian la cifra directamente. Con
 * `pausado` el instante se queda fijo (también al volver a la pestaña) y corta cualquier giro en curso;
 * al reanudar salta al valor del reloj, sin animar.
 */
export function useAhora(pausado = false): { readonly ahora: number; readonly animar: boolean } {
  const [ahora, setAhora] = useState(() => Date.now());
  const [animar, setAnimar] = useState(false);
  const [reducido, setReducido] = useState(prefiereMovimientoReducido);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const consulta = window.matchMedia(CONSULTA_MOVIMIENTO_REDUCIDO);
    const alCambiar = (): void => {
      setReducido(consulta.matches);
    };
    consulta.addEventListener('change', alCambiar);
    return () => {
      consulta.removeEventListener('change', alCambiar);
    };
  }, []);

  useEffect(() => {
    if (pausado) return undefined;
    const intervalo = intervaloActualizacion(reducido);
    let temporizador: number | undefined;
    const parar = (): void => {
      if (temporizador !== undefined) window.clearInterval(temporizador);
      temporizador = undefined;
    };
    const arrancar = (): void => {
      parar();
      setAnimar(false);
      setAhora(Date.now());
      temporizador = window.setInterval(() => {
        setAnimar(!reducido);
        setAhora(Date.now());
      }, intervalo);
    };
    const alCambiarVisibilidad = (): void => {
      if (document.visibilityState === 'visible') arrancar();
      else parar();
    };
    if (document.visibilityState === 'visible') arrancar();
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    return () => {
      parar();
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    };
  }, [reducido, pausado]);

  return { ahora, animar: animar && !pausado };
}
