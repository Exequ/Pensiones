/** Formatos propios de «Mitos y realidades». */
import { formatearNumero } from '../../engine/formato';

/** Indicador entre cero y uno, con los decimales de su fuente: «0,7757». */
export const cuatroDecimales = (v: number): string => formatearNumero(v, { decimales: 4 });
