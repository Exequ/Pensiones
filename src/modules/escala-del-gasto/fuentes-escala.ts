import type { DatoRotulado } from '../../components/fuentes';
import { fuentesDefinicionHucha } from '../hucha/fuentes-hucha';
import { datoSueltoCofog } from './datos-escala';

/** Definiciones del módulo que se añadieron en la fase RC para la pestaña del tiempo equivalente. */
export const DEFINICIONES_ESCALA_TIEMPO: readonly string[] = [
  'division-cofog',
  'tiempo-equivalente-de-gasto-en-pensiones',
];

/**
 * `Dato` de cada referencia de las definiciones de la pestaña del tiempo equivalente. Las que
 * remiten a COFOG se leen del fichero de COFOG; las demás (el gasto en pensiones, con su fila de la
 * ejecución y su complemento a mínimos) con los cargadores de «Financiación y déficit».
 */
export function fuentesDefinicionEscalaTiempo(
  referencia: string,
  idDefinicion: string,
): DatoRotulado | readonly DatoRotulado[] | undefined {
  const [fichero, id] = referencia.split('#');
  if (fichero === 'internacional/eurostat-cofog-espana.json') {
    return id === undefined ? undefined : datoSueltoCofog(id);
  }
  return fuentesDefinicionHucha(referencia, idDefinicion);
}
