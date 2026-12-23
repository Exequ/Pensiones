/**
 * Ficheros de /data que importa directamente `datos-mitos.ts` (página «Mitos y realidades»). El test
 * de procedencia comprueba que cada uno tiene fuente, fecha de descarga y confianza, y que el módulo
 * importa exactamente estos. Además, la página usa los cargadores de «Hucha», «Financiación y
 * déficit», «Cotizantes y pensionistas» y «Otros sistemas», con sus propias listas.
 */
export const FICHEROS_MITOS = [
  'data/demografia/ageing-report-2024-espana.json',
  'data/demografia/europop2025-indicadores.json',
  'data/demografia/fecundidad-indicadores.json',
  'data/demografia/migraciones-exterior-anual.json',
  'data/demografia/proyecciones-hipotesis.json',
  'data/internacional/eurostat-espana.json',
  'data/internacional/ocde-espana.json',
  'data/internacional/ocde-estudio-espana-2025-pensiones.json',
  'data/mitos/afirmaciones-circulantes.json',
  'data/parametros/carrera-jubilacion-65.json',
  'data/parametros/edad-ordinaria-jubilacion.json',
  'data/parametros/ipc-indice-medio-anual.json',
  'data/parametros/ipc-variacion-diciembre.json',
  'data/parametros/ipc-variacion-media-anual.json',
  'data/parametros/mei-reglas.json',
  'data/parametros/pension-minima-jubilacion.json',
  'data/parametros/pnc-importe-anual.json',
  'data/normativa/revalorizacion-2011-regla.json',
  'data/normativa/revalorizacion-2021-compensacion.json',
  'data/parametros/revalorizacion-general.json',
  'data/parametros/revalorizacion-regla.json',
  'data/sistema/esadeecpol-brecha-contributiva.json',
  'data/normativa/trlgss-financiacion.json',
] as const;

/**
 * Ficheros de /data de los gráficos de pobreza (`datos-pobreza.ts`, carga diferida; fase R11): uno por
 * fuente oficial.
 */
export const FICHEROS_POBREZA = [
  'data/internacional/eurostat-pobreza-edad.json',
  'data/demografia/ine-ecv-pobreza-edad.json',
] as const;

/**
 * Ficheros de /data de la tarjeta «Las personas mayores son el grupo de edad más perjudicado»
 * (`datos-mayores.ts`; fase MT1): pobreza por grupos de edad, pensión y salario medios y vivienda propia.
 */
export const FICHEROS_MAYORES = [
  'data/internacional/eurostat-pobreza-tramos-mayores.json',
  'data/demografia/ine-ecv-pobreza-grupos-edad.json',
  'data/sistema/pension-y-salario-medios.json',
  'data/demografia/ine-ecv-vivienda-propia-edad.json',
] as const;

/** Fichero de /data de la tarjeta «más cotizantes, sistema más sano» (`datos-garvey.ts`, carga diferida; fase R11). */
export const FICHEROS_GARVEY = ['data/sistema/garvey-balance-actuarial.json'] as const;

/**
 * Ficheros de /data de la tarjeta «Los jubilados de ahora cobran más de lo que cotizaron»
 * (`datos-jubilados.ts`; fase RV): el resumen de M7 y el cálculo publicado de Devesa et al. (2025).
 */
export const FICHEROS_JUBILADOS = [
  'data/proyecciones/m7-resumen.json',
  'data/sistema/fdea-devesa-2025.json',
] as const;

/**
 * Ficheros de /data de la brecha contributiva y de cómo se cubre (`datos-brecha.ts`; fases RM2b y RM),
 * que usan la tarjeta del déficit y el bloque «Lo esencial» de la portada. La ejecución del presupuesto
 * y el PIB llegan por `historico/datos-financiacion.ts`.
 */
export const FICHEROS_BRECHA = [
  'data/sistema/clases-pasivas-estado.json',
  'data/normativa/trlgss-financiacion.json',
] as const;

/**
 * Ficheros de /data de la tarjeta «Las pensiones sirven para ayudar a los más necesitados»
 * (`datos-necesitados.ts`; fase RN): el dinero no cotizado de M7 y el importe de la pensión no
 * contributiva. El gasto en pensiones llega por `datos-brecha.ts`.
 */
export const FICHEROS_NECESITADOS = [
  'data/proyecciones/m7-no-cotizado.json',
  'data/parametros/pnc-importe-anual.json',
] as const;
