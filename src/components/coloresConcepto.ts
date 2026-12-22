/**
 * Un color para cada concepto, el mismo en toda la web (fase UX5): cotizaciones y afiliados, verde
 * azulado; pensiones, gasto y pensionistas, vino; aportaciones del Estado, ocre; Fondo de Reserva,
 * azul principal; deuda con el Estado, gris cálido. Los tonos oscuro y medio separan partes del
 * mismo concepto (clases de pensión, regímenes, sexos). Todo lo demás va en tinta y grises.
 */
import { token } from './estiloGrafico';

export type ColorSerie =
  | 'cotizaciones'
  | 'cotizaciones-oscuro'
  | 'cotizaciones-medio'
  | 'pensiones'
  | 'pensiones-oscuro'
  | 'pensiones-medio'
  | 'estado'
  | 'estado-oscuro'
  | 'fondo-reserva'
  | 'deuda'
  | 'tinta'
  | 'apagado'
  | 'neutro-medio'
  | 'resaltado';

/** Color del trazo o del relleno. */
export const colorTrazo = (c: ColorSerie): string => token(c);

/** Tono con contraste de texto (≥ 4,5:1) para los rótulos de cada color. */
const TEXTO: Readonly<Record<ColorSerie, string>> = {
  cotizaciones: 'cotizaciones',
  'cotizaciones-oscuro': 'cotizaciones-oscuro',
  'cotizaciones-medio': 'cotizaciones',
  pensiones: 'pensiones',
  'pensiones-oscuro': 'pensiones-oscuro',
  'pensiones-medio': 'pensiones',
  estado: 'cat-ocre-texto',
  'estado-oscuro': 'cat-ocre-texto',
  'fondo-reserva': 'fondo-reserva',
  deuda: 'cat-gris-texto',
  tinta: 'tinta',
  apagado: 'apagado',
  'neutro-medio': 'apagado',
  resaltado: 'acento',
};

export const colorTexto = (c: ColorSerie): string => token(TEXTO[c]);

/** Tono claro del concepto para rellenar el área bajo una línea. */
const RELLENO: Readonly<Record<ColorSerie, string>> = {
  cotizaciones: 'cotizaciones-claro',
  'cotizaciones-oscuro': 'cotizaciones-claro',
  'cotizaciones-medio': 'cotizaciones-claro',
  pensiones: 'pensiones-claro',
  'pensiones-oscuro': 'pensiones-claro',
  'pensiones-medio': 'pensiones-claro',
  estado: 'estado-claro',
  'estado-oscuro': 'estado-claro',
  'fondo-reserva': 'fondo-reserva-claro',
  deuda: 'deuda-claro',
  tinta: 'filete',
  apagado: 'filete',
  'neutro-medio': 'filete',
  resaltado: 'pensiones-claro',
};

export const colorArea = (c: ColorSerie): string => token(RELLENO[c]);

/** Tono de cada clase de pensión (todas son pensiones: tonos de vino). */
const COLOR_CLASE: Readonly<Record<string, ColorSerie>> = {
  jubilacion: 'pensiones',
  viudedad: 'pensiones-medio',
  incapacidad: 'pensiones-oscuro',
  orfandad: 'pensiones-medio',
  'favor-familiares': 'pensiones-oscuro',
};

export const colorDeClase = (clase: string): ColorSerie => COLOR_CLASE[clase] ?? 'pensiones';
