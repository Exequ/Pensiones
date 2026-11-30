import { formatearNumero } from '../../../engine/formato';
import type { Item } from './items';

/** Frases de varios elementos seguidas, para una celda de tabla. */
export const unir = (items: readonly Item[]): string => items.map((i) => String(i.valor)).join(' ');

/** Texto de una celda sin dato: el documento no lo dice. */
export const NO_SE_INDICA = 'No se indica en el documento consultado.';

/** Cifra con tantos decimales como trae el dato (hasta cuatro), con el formato es-ES de la web. */
export function cifraDelDato(valor: number): string {
  const decimales = Math.min(4, (String(valor).split('.')[1] ?? '').length);
  return formatearNumero(valor, { decimales });
}

/** Cifra con su unidad, tal como la da el dato. */
export const cifraConUnidad = (item: Item): string =>
  typeof item.valor === 'number' ? `${cifraDelDato(item.valor)} ${item.unidad}` : item.valor;
