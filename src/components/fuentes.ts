import type { Dato } from '../engine/esquema-datos';
import { ordenarTipos, TIPO_DE_NATURALEZA, type TipoDato } from './tiposDato.ts';
import { articulosDe, fuenteCorta } from '../engine/fuente-corta.ts';

/**
 * Dato con un rótulo opcional (Fase R5): describe a qué parte del bloque corresponde el dato. Desde
 * la fase RF1 la interfaz no lo muestra (el detalle exacto queda en `/data`); se conserva para quien
 * construye la lista de datos de un bloque.
 */
export type DatoRotulado = Dato & { readonly rotulo?: string | undefined };

export interface ReferenciaFuente {
  readonly clave: string;
  /** Texto corto que se muestra: «Organismo, conjunto de datos», o el nombre de la norma (fase RF1). */
  readonly texto: string;
  readonly url: string;
  /** Naturaleza del dato, si se indica (observado, derivado o proyección de modelo). */
  readonly naturaleza: Dato['naturaleza'];
  /** Artículos o disposiciones de la norma que respaldan los datos («art. 205.1.b) TRLGSS»), sin repetir. */
  readonly articulos: readonly string[];
}

/** Texto con el que se detalla cada naturaleza al abrir la fuente. */
export const ETIQUETA_NATURALEZA = {
  observado: 'Dato observado',
  derivado: 'Cálculo de la web con datos observados',
  'proyeccion-publicada': 'Proyección publicada por la fuente',
  'proyeccion-de-modelo': 'Proyección de un modelo de la web',
} as const;

/**
 * Agrupa las fuentes distintas, conservando el orden de aparición. Dos datos con el mismo texto corto
 * cuentan como una sola fuente (el enlace es el del primero), aunque sus títulos completos o citas difieran: ese
 * detalle sigue en los datos (`/data`), no en la interfaz. De la ubicación solo se conservan los artículos
 * de las normas (`articulosDe`). La fecha de descarga y la
 * confianza tampoco forman parte de la referencia.
 */
export function fuentesUnicas(datos: readonly DatoRotulado[]): ReferenciaFuente[] {
  const vistas = new Map<string, Omit<ReferenciaFuente, 'articulos'> & { articulos: string[] }>();
  for (const dato of datos) {
    const { texto } = fuenteCorta(dato.source);
    const clave = [texto, dato.naturaleza ?? ''].join('|');
    let fuente = vistas.get(clave);
    if (!fuente) {
      fuente = { clave, texto, url: dato.source.url, naturaleza: dato.naturaleza, articulos: [] };
      vistas.set(clave, fuente);
    }
    for (const a of articulosDe(dato.source.publisher, dato.location)) {
      if (!fuente.articulos.includes(a)) fuente.articulos.push(a);
    }
  }
  return [...vistas.values()];
}

/** Etiquetas de tipo de dato de una lista de fuentes (las que declaran su naturaleza). */
export function tiposDeFuentes(fuentes: readonly ReferenciaFuente[]): TipoDato[] {
  return ordenarTipos(
    fuentes.flatMap((f) => (f.naturaleza === undefined ? [] : [TIPO_DE_NATURALEZA[f.naturaleza]])),
  );
}
