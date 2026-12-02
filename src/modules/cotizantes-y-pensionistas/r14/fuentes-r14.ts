import type { DatoRotulado } from '../../../components/fuentes';
import { datosR14 } from './datos-r14';

/** Definiciones del módulo que se añadieron en la fase R14. */
export const DEFINICIONES_R14: readonly string[] = [
  'afiliados-por-pension-serie-larga',
  'efecto-sustitucion-pensiones',
  'aportacion-por-nacionalidad',
  'descomposicion-poblacion-por-tasa',
];

/** `Dato` de cada referencia de las definiciones de la fase R14, con los ficheros que ya se cargan. */
export function fuentesDefinicionR14(referencia: string): DatoRotulado | undefined {
  return datosR14().fuente(referencia);
}
