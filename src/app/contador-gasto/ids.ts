/**
 * Identificadores de /data que usa el contador de gasto público de la portada (fase RCG): series del
 * primer nivel de la COFOG (`eurostat-cofog-espana.json`), series de los grupos (`eurostat-cofog-grupos-espana.json`)
 * y datos sueltos con las definiciones de la fuente.
 */
export const DIVISION_DEFENSA = 'GF02';
export const DIVISION_SANIDAD = 'GF07';
export const DIVISION_EDUCACION = 'GF09';
/** Operaciones de deuda pública (01.7) y transporte (04.5). */
export const GRUPO_DEUDA = 'GF0107';
export const GRUPO_TRANSPORTE = 'GF0405';
/** Subfunciones de I+D de la COFOG: 01.4, 02.4, 03.5, 04.8, 05.5, 06.5, 07.5, 08.5, 09.7 y 10.8. */
export const GRUPOS_IDI = [
  'GF0104',
  'GF0204',
  'GF0305',
  'GF0408',
  'GF0505',
  'GF0605',
  'GF0705',
  'GF0805',
  'GF0907',
  'GF1008',
] as const;

/** Datos sueltos de `eurostat-cofog-grupos-espana.json`. */
export const DEFINICIONES = {
  sanidad: 'contenido-sanidad-cofog',
  educacion: 'contenido-educacion-cofog',
  defensa: 'contenido-defensa-cofog',
  transporte: 'contenido-asuntos-economicos-cofog',
  deuda: 'contenido-deuda-publica-cofog',
  subsectores: 'subsectores-administraciones-publicas',
  otanCifra: 'otan-defensa-espana-2024',
  otanPensiones: 'otan-defensa-incluye-pensiones',
} as const;

/** Dato suelto de `eurostat-cofog-espana.json` con la definición del sector de las Administraciones Públicas. */
export const DEFINICION_SECTOR = 'sector-administraciones-publicas';
