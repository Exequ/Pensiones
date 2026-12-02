/**
 * Ficheros de /data que importa `datos-r14.ts` (fase R14). Es la lista que comprueba el test de
 * procedencia (`scripts/r14-procedencia.test.ts`). Sin dependencias.
 */
export const FICHEROS_R14 = [
  'data/sistema/mites-bel-pensiones.json',
  'data/sistema/mites-series-afiliados-pensiones.json',
  'data/sistema/afiliados-nacionalidad-pxweb.json',
  'data/demografia/poblacion-nacionalidad-ine.json',
  'data/sistema/relacion-afiliados-pensiones-alternativa-1.json',
] as const;
