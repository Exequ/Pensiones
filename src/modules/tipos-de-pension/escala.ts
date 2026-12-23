/**
 * Lado de un cuadrado cuya área es proporcional a `valor`: el mayor de los valores mide `ladoMaximo`.
 * Puro, sin React (fase UX9a, fichas que se comparan).
 */
export function ladoProporcional(valor: number, maximo: number, ladoMaximo: number): number {
  if (maximo <= 0 || valor <= 0) return 0;
  return ladoMaximo * Math.sqrt(valor / maximo);
}
