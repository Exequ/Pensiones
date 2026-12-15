/**
 * Identificadores de los datos del bloque «Lo esencial» de la portada (fase RM). No son textos
 * visibles: las cifras que se ven salen de los ficheros de /data.
 */

/** Primera norma del recuento de reformas: la Ley 27/2011 (edad, periodo de cálculo y escala). */
export const NORMA_INICIO_RECUENTO = 'ley-27-2011';

/** Escenario base de M4 (el mismo que pinta «Proyecciones»). */
export const ESCENARIO_BASE_M4 = 'base';

/** Columnas de la salida de M4 que usa el bloque. */
export const COLUMNAS_M4 = {
  escenario: 'escenario',
  anio: 'anio',
  saldoCotizacionesPensionesPctPib: 'saldo_cot_pens_pct_pib',
} as const;

/** Citas de `data/normativa/constitucion-pensiones.json`. */
export const CITAS = {
  art41: 'ce-41',
  art50: 'ce-50',
  capitulo: 'ce-capitulo-tercero',
  art53: 'ce-53-3',
  stcCuantia: 'stc-134-1987-cuantia',
  stcCotizacion: 'stc-134-1987-cotizacion',
} as const;
