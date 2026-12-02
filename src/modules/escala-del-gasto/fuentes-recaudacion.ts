import type { DatoRotulado } from '../../components/fuentes';
import { fuentesDefinicionHucha } from '../hucha/fuentes-hucha';
import { datoSueltoRecaudacion } from './datos-recaudacion';

/** Definiciones del módulo que se añadieron en la fase RC para la pestaña de recaudación. */
export const DEFINICIONES_ESCALA_RECAUDACION: readonly string[] = [
  'recaudacion-por-impuestos-sec',
  'saldo-sec-sobre-recaudacion',
];

/** Definiciones de saldo que ya existían (R7) y que esta pestaña muestra una al lado de otra. */
export const DEFINICIONES_DE_SALDO: readonly string[] = [
  'saldo-presupuestario-no-financiero',
  'saldo-presupuestario-total',
  'saldo-no-financiero-menos-transferencias',
  'capacidad-necesidad-financiacion-sec',
];

/**
 * `Dato` de cada referencia de las definiciones de la pestaña de recaudación. Las que remiten a los
 * ingresos por impuestos se leen de su fichero; las demás, con los cargadores de «Financiación y
 * déficit».
 */
export function fuentesDefinicionEscalaRecaudacion(
  referencia: string,
  idDefinicion: string,
): DatoRotulado | readonly DatoRotulado[] | undefined {
  const [fichero, id] = referencia.split('#');
  if (fichero === 'internacional/eurostat-recaudacion-espana.json') {
    return id === undefined ? undefined : datoSueltoRecaudacion(id);
  }
  return fuentesDefinicionHucha(referencia, idDefinicion);
}
