import type { Columna } from './DataTable';
import type { ValorCelda } from './formatoCeldas';

/** Filas a partir de las que una barra ayuda a comparar. */
const FILAS_MINIMAS = 3;

/**
 * Columnas de porcentajes que llevan una barra en cada casilla (fase UX10, propuesta F1) y el valor que
 * llena la casilla: el mismo en toda la tabla, para que las barras de dos columnas se puedan comparar.
 * Una columna con valores de los dos signos se queda sin barras: su longitud no diría hacia dónde van.
 */
export function barrasDeTabla<F extends Record<string, ValorCelda>>(
  columnas: readonly Columna<F>[],
  filas: readonly F[],
): { readonly claves: ReadonlySet<string>; readonly maximo: number } {
  const claves = new Set<string>();
  let maximo = 0;
  if (filas.length < FILAS_MINIMAS) return { claves, maximo };
  for (const c of columnas.slice(1)) {
    const esPorcentaje = c.tipo === 'porcentaje' || (c.tipo === 'numero' && c.titulo.includes('%'));
    if (!esPorcentaje) continue;
    const valores = filas
      .map((f) => f[c.clave])
      .filter((v): v is F[keyof F & string] & number => typeof v === 'number');
    if (valores.length < FILAS_MINIMAS) continue;
    if (valores.some((v) => v < 0) && valores.some((v) => v > 0)) continue;
    claves.add(c.clave);
    maximo = Math.max(maximo, ...valores.map(Math.abs));
  }
  return maximo === 0 ? { claves: new Set(), maximo } : { claves, maximo };
}
