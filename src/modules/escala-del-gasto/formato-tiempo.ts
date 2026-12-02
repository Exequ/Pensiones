import type { TiempoDescompuesto } from '../../engine/escala-gasto';
import { formatearNumero } from '../../engine/formato';

const entero = (v: number): string => formatearNumero(v, { decimales: 0 });

/** «1 día» o «2 días»; «1 hora» o «2 horas»; «1 minuto» o «2 minutos». */
function cantidad(valor: number, singular: string, plural: string): string {
  return `${entero(valor)} ${valor === 1 ? singular : plural}`;
}

/** Tiempo descompuesto en frase: «2 días, 12 horas y 5 minutos». Siempre con las tres unidades. */
export function tiempoEnFrase(t: TiempoDescompuesto): string {
  return `${cantidad(t.dias, 'día', 'días')}, ${cantidad(t.horas, 'hora', 'horas')} y ${cantidad(t.minutos, 'minuto', 'minutos')}`;
}

/**
 * Número de un campo de importe escrito en es-ES: punto de miles y coma decimal («1.250,5»).
 * Devuelve `null` si el texto no es un número válido (vacío, letras, varios separadores decimales).
 */
export function leerImporte(texto: string): number | null {
  const limpio = texto.trim().replace(/\s/g, '');
  if (limpio === '') return null;
  if (!/^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+(,\d+)?$/.test(limpio)) return null;
  const valor = Number(limpio.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(valor) ? valor : null;
}
