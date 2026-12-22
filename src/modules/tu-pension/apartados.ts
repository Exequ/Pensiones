/** Apartados de datos poco frecuentes de la frase (fase UX6, propuesta G3). */
import type { ErroresFormulario } from './tipos';
import type { ErrorTramo } from './tramos';

export type ApartadoFrase = 'lagunas' | 'tramos' | 'trabajo' | 'opciones' | 'ayuda';

/** Primer apartado con un dato que corregir: se abre al calcular, para que el error no quede oculto. */
export function apartadoConErrores(
  errores: ErroresFormulario,
  erroresTramos: readonly ErrorTramo[],
): ApartadoFrase | undefined {
  if (errores.mesesSinCotizar ?? errores.ceseActividadMes ?? errores.ceseActividadAnio) {
    return 'lagunas';
  }
  if (erroresTramos.length > 0) return 'tramos';
  return errores.ipcSupuesto === undefined ? undefined : 'opciones';
}
