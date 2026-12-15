import { useEffect, useState } from 'react';

const CONSULTA_MOVIMIENTO_REDUCIDO = '(prefers-reduced-motion: reduce)';
/** Cada cuánto se actualiza el contador (ms): cada segundo; cada diez con movimiento reducido. */
export const INTERVALO_NORMAL_MS = 1000;
export const INTERVALO_REDUCIDO_MS = 10_000;

function prefiereMovimientoReducido(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia(CONSULTA_MOVIMIENTO_REDUCIDO).matches
  );
}

/**
 * Instante actual (ms desde la época) que se actualiza con un intervalo: cada segundo, o cada diez si
 * la persona prefiere movimiento reducido. Se detiene mientras la pestaña no es visible y, al volver,
 * recalcula el instante al momento (el valor sale del reloj, no de sumar ticks, así que no se
 * desfasa).
 */
export function useAhora(): number {
  const [ahora, setAhora] = useState(() => Date.now());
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
    const intervalo = reducido ? INTERVALO_REDUCIDO_MS : INTERVALO_NORMAL_MS;
    let temporizador: number | undefined;
    const parar = (): void => {
      if (temporizador !== undefined) window.clearInterval(temporizador);
      temporizador = undefined;
    };
    const arrancar = (): void => {
      parar();
      setAhora(Date.now());
      temporizador = window.setInterval(() => {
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
  }, [reducido]);

  return ahora;
}
