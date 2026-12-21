/**
 * Fuentes sencillas (fase RF1, criterio del 21-12-2026, `docs/DECISIONES.md`): el texto visible de una
 * fuente es el organismo y el conjunto de datos en forma corta (`src/engine/fuente-corta.ts`), nunca el
 * título completo de la publicación ni sus rótulos internos. La prueba falla si un texto visible de
 * fuente:
 *   - supera `MAX_CARACTERES_FUENTE` (140) caracteres;
 *   - lleva un rótulo detallado: «Tabla 12», «Cuadro I.3», «hoja …», «Anexo», «gráfico», «pág. 45»;
 *   - lleva un identificador de serie o de documento: `gov_10a_exp`, `nama_10_gdp`, `IPC290751`,
 *     `BOE-A-2015-11724`, `PEN-31`;
 *   - termina en puntos suspensivos (un texto cortado).
 *
 * Dónde se aplica: todas las fuentes de `/data` pasadas por el formateador (`scripts/fuentes-visibles.test.ts`)
 * y el texto de los desplegables «Fuente» de todas las rutas (`src/app/voz-rutas.test.tsx`).
 *
 * ESTE FICHERO ES EDITABLE: para añadir un patrón, una entrada en `PATRONES_FUENTE_DETALLADA` y una muestra en
 * `scripts/fuentes-visibles.test.ts`. Una excepción justificada va en `EXCEPCIONES_FUENTES_VISIBLES` con su
 * motivo; las de páginas aún sin revisar, en `EXCEPCIONES_TEMPORALES_FUENTES`, marcadas «pendiente de RF2».
 * Una excepción que ya no se usa hace fallar la prueba y se retira.
 */
import { MAX_CARACTERES_FUENTE } from '../../src/engine/fuente-corta.ts';

export { MAX_CARACTERES_FUENTE };

export interface PatronFuenteDetallada {
  readonly nombre: string;
  readonly patron: RegExp;
}

export const PATRONES_FUENTE_DETALLADA: readonly PatronFuenteDetallada[] = [
  {
    nombre: '«tabla 12» / «tabla “X”» (rótulo de una tabla)',
    patron: /\btablas?\s+(?:n\.?º\s*)?(?:\d|[«"“'])|\btabla\s+[A-Z]\b|\bTabla\b/,
  },
  {
    nombre: '«cuadro I.3» / «Cuadro»',
    patron: /\bcuadros?\s+(?:[IVX]+\b|\d)|\bCuadro\b/,
  },
  { nombre: '«hoja»', patron: /\bhojas?\b/i },
  { nombre: '«anexo»', patron: /\banexos?\b/i },
  { nombre: '«gráfico» / «figura»', patron: /\bgr[áa]ficos?\b|\bfig(?:ura)?\.\s*\d/i },
  { nombre: '«pág. 45» (cita de página)', patron: /\bp[áa]gs?\.|\bp[áa]ginas?\s+\d|\bpp\.\s*\d/i },
  {
    nombre: 'código de serie o de conjunto de datos (gov_10a_exp, IPC290751, PEN-31…)',
    patron:
      /\b[a-z0-9]+_[a-z0-9_@]+\b|\bIPC\d{4,}\b|\b(?:PEN|AFI|DSD)[-_@]\w+|\bserie\s+[A-Z]{2,}\d+|\bBOE-[A-Z]-\d{4}-\d+\b/,
  },
  { nombre: 'texto cortado con «…»', patron: /…\s*$/ },
];

export interface ExcepcionFuenteVisible {
  /** Fragmento exacto del texto que queda exento. */
  readonly fragmento: string;
  /** Por qué el fragmento no es un rótulo detallado. */
  readonly motivo: string;
}

/**
 * Excepciones permanentes y justificadas: un nombre propio de una publicación que contenga una palabra de
 * un patrón (un título literal con «Tabla 3», por ejemplo) es el título, no un rótulo. Hoy no hay ninguna.
 */
export const EXCEPCIONES_FUENTES_VISIBLES: readonly ExcepcionFuenteVisible[] = [];

/** Excepción temporal: texto de una página que aún no se ha revisado. */
export interface ExcepcionTemporalFuente extends ExcepcionFuenteVisible {
  readonly pendiente: 'RF2';
  /** Ruta de la web («/fuentes») en la que vale. */
  readonly ambito: string;
}

/** Vacía mientras no haya páginas sin revisar; una nueva se marca «pendiente de RF2». */
export const EXCEPCIONES_TEMPORALES_FUENTES: readonly ExcepcionTemporalFuente[] = [];

export interface HallazgoFuenteVisible {
  readonly nombre: string;
  readonly texto: string;
}

/** Problemas de un texto visible de fuente, salvo los de las excepciones indicadas. */
export function fuenteVisibleEn(
  texto: string,
  excepciones: readonly ExcepcionFuenteVisible[] = EXCEPCIONES_FUENTES_VISIBLES,
  usadas?: Set<ExcepcionFuenteVisible>,
): HallazgoFuenteVisible[] {
  let revisado = texto.replace(/\s+/g, ' ').trim();
  for (const e of excepciones) {
    if (revisado.includes(e.fragmento)) {
      usadas?.add(e);
      revisado = revisado.split(e.fragmento).join('');
    }
  }
  const hallazgos: HallazgoFuenteVisible[] = [];
  if (texto.replace(/\s+/g, ' ').trim().length > MAX_CARACTERES_FUENTE) {
    hallazgos.push({
      nombre: `más de ${String(MAX_CARACTERES_FUENTE)} caracteres`,
      texto,
    });
  }
  for (const { nombre, patron } of PATRONES_FUENTE_DETALLADA) {
    if (patron.test(revisado)) hallazgos.push({ nombre, texto });
  }
  return hallazgos;
}
