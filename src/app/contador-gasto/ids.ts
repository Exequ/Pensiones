/**
 * Identificadores de /data que usa el contador de gasto público de la portada (fase RCG): series del
 * primer nivel de la COFOG (`eurostat-cofog-espana.json`), series de los grupos (`eurostat-cofog-grupos-espana.json`)
 * y datos sueltos con las definiciones de la fuente.
 */
export const DIVISION_DEFENSA = 'GF02';
export const DIVISION_SANIDAD = 'GF07';
export const DIVISION_EDUCACION = 'GF09';
/** Transporte (04.5). */
export const GRUPO_TRANSPORTE = 'GF0405';

/** Datos sueltos de `eurostat-cofog-grupos-espana.json`. */
export const DEFINICIONES = {
  otanCifra: 'otan-defensa-espana-2024',
  otanPensiones: 'otan-defensa-incluye-pensiones',
} as const;
