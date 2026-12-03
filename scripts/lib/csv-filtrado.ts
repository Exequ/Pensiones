/**
 * Filas de un CSV de /data que usa una página (fase R17a). Una página que solo lee unas filas de un
 * CSV grande (por ejemplo, «ambos» sexos) lo importa con la consulta `?columna=valor&…&filas` y recibe
 * el texto con la cabecera y solo las filas que cumplen todas las condiciones, en el mismo orden y con
 * el mismo texto. El código de la página sigue aplicando su propio filtro, así que el resultado es el
 * mismo que con el fichero completo (lo comprueba `scripts/csv-filtrado.test.ts`).
 *
 * Solo admite CSV sin comillas (los de /data que se filtran así no las llevan): si encuentra una,
 * falla en lugar de partir mal una celda.
 */

/** Sufijo de la consulta de importación que pide el CSV filtrado. */
export const SUFIJO_FILAS = '&filas';

/** Condiciones de una consulta `columna=valor&…&filas` (sin el «?»). */
export function condicionesDeConsulta(consulta: string): Map<string, string> {
  if (!consulta.endsWith(SUFIJO_FILAS))
    throw new Error(`Consulta sin «${SUFIJO_FILAS}»: ${consulta}`);
  const condiciones = new Map<string, string>();
  for (const [columna, valor] of new URLSearchParams(consulta.slice(0, -SUFIJO_FILAS.length))) {
    condiciones.set(columna, valor);
  }
  if (condiciones.size === 0) throw new Error(`Consulta sin condiciones: ${consulta}`);
  return condiciones;
}

/** Texto del CSV con la cabecera y las filas que cumplen todas las condiciones. */
export function filtrarCsv(texto: string, condiciones: ReadonlyMap<string, string>): string {
  if (texto.includes('"')) throw new Error('CSV con comillas: no se filtra por líneas');
  const lineas = texto.split('\n');
  const cabecera = (lineas[0] ?? '').replace(/\r$/, '').split(',');
  const indices = [...condiciones].map(([columna, valor]) => {
    const i = cabecera.indexOf(columna);
    if (i < 0) throw new Error(`Columna «${columna}» no está en la cabecera`);
    return [i, valor] as const;
  });
  const salida = [lineas[0] ?? ''];
  for (const linea of lineas.slice(1)) {
    if (linea.replace(/\r$/, '') === '') continue;
    const celdas = linea.replace(/\r$/, '').split(',');
    if (indices.every(([i, valor]) => celdas[i] === valor)) salida.push(linea);
  }
  return `${salida.join('\n')}${texto.endsWith('\n') ? '\n' : ''}`;
}
