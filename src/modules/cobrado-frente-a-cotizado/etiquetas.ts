/** Rótulos de las opciones de la página «Cobrado frente a cotizado». Sin cifras. */
import type {
  Mortalidad,
  Persona,
  Sexo,
  TipoCotizacion,
  Viudedad,
} from '../../engine/cobrado-cotizado';
import { formatearEuros, formatearNumero, formatearPorcentaje } from '../../engine/formato';

export const ETIQUETA_PERSONA: Readonly<Record<Persona, string>> = {
  A: 'Base mínima',
  B: 'Base media',
  C: 'Base máxima',
};

/** Rótulo largo de la persona tipo (qué base cotiza cada año). */
export const DESCRIPCION_PERSONA: Readonly<Record<Persona, string>> = {
  A: 'cotiza cada año por la base mínima',
  B: 'cotiza cada año por la base media de su edad',
  C: 'cotiza cada año por la base máxima',
};

export const ETIQUETA_SEXO: Readonly<Record<Sexo, string>> = {
  hombres: 'Hombre',
  mujeres: 'Mujer',
};

export const ETIQUETA_VIUDEDAD: Readonly<Record<Viudedad, string>> = {
  no: 'Sin viudedad',
  si: 'Con viudedad',
};

export const ETIQUETA_TIPO: Readonly<Record<TipoCotizacion, string>> = {
  imputable: 'Parte imputable a la jubilación',
  total: 'Tipo total de contingencias comunes',
};

export const ETIQUETA_MORTALIDAD: Readonly<Record<Mortalidad, string>> = {
  ine_cohorte: 'INE, de su generación',
  pensionistas: 'Pensionistas (aproximación)',
};

/** TIR y tipos de descuento: porcentaje con dos decimales. */
export const pct = (fraccion: number): string => formatearPorcentaje(fraccion, { decimales: 2 });

/** Tipo de descuento: porcentaje con los decimales que tenga (cero, uno o dos). */
export const pctDescuento = (fraccion: number): string =>
  formatearPorcentaje(fraccion, { maxDecimales: 2 });

/** Cociente con dos decimales. */
export const cociente = (valor: number): string => formatearNumero(valor, { decimales: 2 });

/** Importe en euros sin decimales. */
export const euros = (valor: number): string => formatearEuros(valor, { decimales: 0 });

/** Importe mensual en euros con dos decimales. */
export const eurosMes = (valor: number): string => formatearEuros(valor, { decimales: 2 });

/** Años con un decimal. */
export const anios = (valor: number): string => formatearNumero(valor, { decimales: 1 });

/** Puntos porcentuales con tres decimales (diferencias del contraste). */
export const puntos = (valor: number): string => formatearNumero(valor, { decimales: 3 });

/** Rótulo de una opción del selector de descuento: el 0 % se rotula como lo que es. */
export const etiquetaDescuento = (fraccion: number): string =>
  fraccion === 0
    ? `${pctDescuento(fraccion)} (sin descontar, solo actualizado con el IPC)`
    : pctDescuento(fraccion);
