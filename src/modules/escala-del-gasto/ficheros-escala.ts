/**
 * Ficheros de /data que importan directamente los módulos de datos de «Escala del gasto en
 * pensiones» (fase RC). Es la lista que comprueba el test de procedencia
 * (`scripts/escala-procedencia.test.ts`). Sin dependencias. El gasto en pensiones, los saldos y las
 * definiciones del déficit se leen con los cargadores de «Financiación y déficit», que ya tienen su
 * propia lista de ficheros.
 */
export const FICHEROS_ESCALA_TIEMPO = ['data/internacional/eurostat-cofog-espana.json'] as const;
export const FICHEROS_ESCALA_RECAUDACION = [
  'data/internacional/eurostat-recaudacion-espana.json',
] as const;
