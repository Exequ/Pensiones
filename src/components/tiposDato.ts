import type { Dato } from '../engine/esquema-datos';

/**
 * Las formas de decir qué es una cifra, iguales en toda la web (fase UX5, propuesta D4): dato
 * observado, fijado por ley (normas con valores para años futuros, fase UX5b), cálculo de la web y
 * proyección.
 */
export type TipoDato = 'observado' | 'ley' | 'calculo' | 'proyeccion';

export const ETIQUETA_TIPO: Readonly<Record<TipoDato, string>> = {
  observado: 'Dato observado',
  ley: 'Fijado por ley',
  calculo: 'Cálculo de la web',
  proyeccion: 'Proyección',
};

const ORDEN: readonly TipoDato[] = ['observado', 'ley', 'calculo', 'proyeccion'];

/** Etiqueta que corresponde a cada naturaleza del dato en `/data`. */
export const TIPO_DE_NATURALEZA: Readonly<Record<NonNullable<Dato['naturaleza']>, TipoDato>> = {
  observado: 'observado',
  derivado: 'calculo',
  'proyeccion-publicada': 'proyeccion',
  'proyeccion-de-modelo': 'proyeccion',
};

/** Tipos distintos, siempre en el mismo orden. */
export const ordenarTipos = (tipos: readonly TipoDato[]): TipoDato[] =>
  ORDEN.filter((t) => tipos.includes(t));
