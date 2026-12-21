/**
 * Texto corto de una fuente (fase RF1, criterio del 21-12-2026): lo que ve el lector es el organismo y
 * el conjunto de datos («Eurostat, gasto de las Administraciones Públicas por función (COFOG)»), sin
 * rótulos de tablas, gráficos, hojas, identificadores de series ni citas de página. Para las normas,
 * el nombre corto y el número («Real Decreto Legislativo 8/2015, texto refundido de la Ley General de
 * la Seguridad Social»), sin la fórmula completa del título del BOE.
 *
 * El título completo, la ubicación, la cita literal y la huella siguen en `/data` y `/data-raw`: este
 * módulo solo decide lo que se muestra. Lógica pura, con pruebas en `fuente-corta.test.ts` y la
 * comprobación de todo `/data` en `scripts/fuentes-visibles.test.ts`.
 *
 * Para una fuente nueva: una línea en `TITULOS_CORTOS` (`fuente-corta-tabla.ts`); si la prueba de
 * `/data` falla, indica cuál falta.
 */
import { ORGANISMOS_CORTOS, TITULOS_CORTOS, NORMAS_CORTAS } from './fuente-corta-tabla.ts';

export interface FuenteCorta {
  /** Texto que se muestra: «Organismo, conjunto de datos», o el nombre de la norma. */
  readonly texto: string;
  /** Organismo en forma corta. */
  readonly organismo: string;
  /** Conjunto de datos o norma, en forma corta. */
  readonly titulo: string;
  /** Cómo se obtuvo: una regla de la tabla, el analizador de normas o el recurso genérico. */
  readonly origen: 'tabla' | 'norma' | 'generico';
}

/** Longitud máxima del texto visible de una fuente. */
export const MAX_CARACTERES_FUENTE = 140;

const ES_NORMA =
  /^(?:Corrección de errores del )?(?:Real Decreto|Decreto|Ley|Orden|Resolución|Sentencia|Constitución)\b/;
const ES_BOE = /^Bolet[íi]n Oficial del Estado/;

/** Organismo en forma corta: la tabla y, si no figura, el texto sin paréntesis de detalle. */
export function organismoCorto(publisher: string): string {
  for (const [patron, corto] of ORGANISMOS_CORTOS) if (patron.test(publisher)) return corto;
  return publisher.replace(/\s*\([^)]*\)\s*$/, '').trim() || publisher;
}

/** Descripción de una norma: sin fecha, sin «por el que se…» ni paréntesis de versión. */
const REGLAS_DESCRIPCION: readonly (readonly [RegExp, string])[] = [
  [/^por el que se aprueba el texto refundido de /, 'texto refundido de '],
  [/^texto refundido de /, 'texto refundido de '],
  [
    /^sobre limitación de la cuantía inicial de las pensiones públicas y revalorización de las pensiones.*?(\d{4})$/,
    'limitación de la cuantía inicial y revalorización de las pensiones para $1',
  ],
  [
    /^sobre revalorización y complementos de pensiones.*?(\d{4})$/,
    'revalorización de las pensiones para $1',
  ],
  [/^sobre revalorización de.*?(\d{4})$/, 'revalorización de las pensiones para $1'],
  [/^sobre actualización de las pensiones.*?(\d{4})$/, 'actualización de las pensiones para $1'],
  [
    /^para la revalorización de las pensiones públicas y otras medidas urgentes.*$/,
    'revalorización de las pensiones públicas y otras medidas urgentes',
  ],
  [
    /^por el que se fija el salario mínimo interprofesional para (\d{4})$/i,
    'salario mínimo interprofesional (SMI) para $1',
  ],
  [
    /^de Presupuestos Generales del Estado para (?:el año )?(\d{4})$/,
    'Presupuestos Generales del Estado para $1',
  ],
  [
    /^por la que se modifica la (Orden [A-Z]+\/\d+\/\d{4}).*$/,
    'modificación de la $1, normas de cotización',
  ],
  [
    /^(?:por la que se desarrollan|sobre).*normas.*de cotización.*(?:ejercicio|para) (\d{4})$/,
    'normas de cotización a la Seguridad Social para $1',
  ],
  [
    /^por la que se desarrollan las normas.*de cotización.*$/,
    'normas de cotización a la Seguridad Social',
  ],
  [
    /^sobre cotización a la Seguridad Social.*?(\d{4})$/,
    'cotización a la Seguridad Social para $1',
  ],
];

/** Parte de una norma: tipo y número, y descripción. */
function partirNorma(titulo: string): { cabeza: string; descripcion: string } | undefined {
  const m =
    /^(Real Decreto Legislativo|Real Decreto-ley|Real Decreto|Decreto|Ley|Orden [A-Z]+\/\d+\/\d{4}|Orden de \d{1,2} de [a-zé]+ de \d{4})\s*(\d+\/\d{4})?(.*)$/.exec(
      titulo,
    );
  if (!m) return undefined;
  const [, tipo = '', numero, resto = ''] = m;
  return { cabeza: numero ? `${tipo} ${numero}` : tipo, descripcion: resto };
}

function limpiarDescripcion(bruta: string): string {
  let d = bruta
    // «, de 25 de marzo,» / «, 23 de diciembre,» / «de 31 de julio de 1985»
    .replace(/^,?\s*(?:de\s+)?\d{1,2}\s+de\s+[a-zé]+(?:\s+de\s+\d{4})?\s*,?/i, '')
    .trim()
    .replace(/^,\s*/, '');
  // Versión, artículo y redacción: son detalle de /data.
  d = d.replace(/\s*[:,]\s*(?:TRLGSS:\s*)?art(?:ículo|\.)\s.*$/i, '');
  d = d.replace(/^TRLGSS(?::.*)?$/, 'texto refundido de la Ley General de la Seguridad Social');
  d = d.replace(/^Ley General de la Seguridad Social$/, 'Ley General de la Seguridad Social');
  d = d.replace(/\s*\((?:texto consolidado|PDF|art\.|metadatos)[^)]*\)\s*$/i, '');
  d = d.replace(/\s*\(([^)]*)\)\s*$/, (_, dentro: string) => `, ${dentro}`);
  d = d.replace(/\.\s*$/, '').trim();
  for (const [patron, sustituto] of REGLAS_DESCRIPCION) {
    if (patron.test(d)) return d.replace(patron, sustituto);
  }
  return d;
}

function cortar(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max - 1);
  const ultimo = Math.max(corte.lastIndexOf(','), corte.lastIndexOf(' '));
  return `${corte.slice(0, ultimo > max / 2 ? ultimo : max - 1).trimEnd()}…`;
}

/** Nombre corto de una norma, o `undefined` si el título no es el de una norma. */
export function normaCorta(titulo: string): string | undefined {
  const t = titulo.trim().replace(/\.\s*$/, '');
  if (!ES_NORMA.test(t)) return undefined;
  const directo = NORMAS_CORTAS.find(([patron]) => patron.test(t));
  if (directo) return directo[1];
  const corr = /^Corrección de errores del (.*)$/.exec(t);
  if (corr?.[1]) {
    const interna = normaCorta(corr[1]);
    return interna === undefined ? undefined : `Corrección de errores del ${interna}`;
  }
  const partes = partirNorma(t);
  if (!partes) return undefined;
  const descripcion = limpiarDescripcion(partes.descripcion);
  const texto = descripcion === '' ? partes.cabeza : `${partes.cabeza}, ${descripcion}`;
  return cortar(texto, 110);
}

/** Título de un conjunto de datos en forma corta; sin regla, se limpian los rótulos más comunes. */
function tituloGenerico(titulo: string): string {
  const limpio = titulo
    .replace(/\s*\((?:serie|tablas?|hoja|fichero)\s[^)]*\)/gi, '')
    .replace(/\s*\([a-z0-9_@.]*[_@.0-9][a-z0-9_@.]*\)/g, '')
    .replace(/,?\s*(?:hoja|tabla|tablas|cuadro|anexo)\s+[«"]?[^,;()]*[»"]?/gi, '')
    .replace(/\s*:\s*metadatos de referencia.*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cortar(limpio, 110);
}

/**
 * Texto corto de la fuente de un dato. Una norma se muestra sin el organismo (el BOE se deduce del
 * enlace); el resto, «Organismo, conjunto de datos».
 */
export function fuenteCorta(source: {
  readonly title: string;
  readonly publisher: string;
}): FuenteCorta {
  const organismo = organismoCorto(source.publisher);
  let reglaCasada:
    | {
        m: RegExpExecArray;
        corto: string | ((m: RegExpExecArray) => string);
        sin: boolean | undefined;
      }
    | undefined;
  for (const [patron, corto, sin] of TITULOS_CORTOS) {
    const m = patron.exec(source.title);
    if (m) {
      reglaCasada = { m, corto, sin };
      break;
    }
  }
  if (reglaCasada) {
    const { m, corto, sin } = reglaCasada;
    const titulo = typeof corto === 'function' ? corto(m) : corto;
    return { texto: unir(organismo, titulo, sin === true), organismo, titulo, origen: 'tabla' };
  }
  if (ES_BOE.test(source.publisher) || ES_NORMA.test(source.title)) {
    const norma = normaCorta(source.title);
    if (norma !== undefined) {
      return { texto: norma, organismo, titulo: norma, origen: 'norma' };
    }
  }
  const titulo = tituloGenerico(source.title);
  return { texto: unir(organismo, titulo, false), organismo, titulo, origen: 'generico' };
}

/**
 * Referencia al articulado de una norma, en forma corta («art. 205.1.b) TRLGSS»): solo para fuentes que
 * son normas y solo las partes que son artículos o disposiciones, sin páginas del PDF ni del BOE, sin
 * tablas ni anexos y de no más de 110 caracteres. Todo lo demás de `location` queda en `/data`.
 */
export function articulosDe(publisher: string, location: string | undefined): readonly string[] {
  if (location === undefined) return [];
  if (!ES_BOE.test(publisher) && !/^Tribunal Constitucional/.test(publisher)) return [];
  const partes: string[] = [];
  for (const bruta of partirFueraDeParentesis(location)) {
    const parte = bruta
      .trim()
      .replace(/\s*\((?:BOE|PDF|p[áa]g)[^)]*\)\s*$/i, '')
      .replace(/,?\s*(?:p[áa]gs?\.|p[áa]ginas?|p\.)\s.*$/i, '')
      // Aclaraciones de versión: «(art. único.23 RDL 2/2023)», «, en vigor desde 01/01/2026».
      .replace(/\s*\([^()]*\)/g, '')
      .replace(/,?\s*en vigor\b.*$/i, '')
      // Texto literal de la norma tras los dos puntos: queda en /data.
      .replace(/\s*:\s*[«"“].*$/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (!/^(?:art\.|art[íi]culos?\b|DA\b|DT\b|disposici[óo]n|disp\.)/i.test(parte)) continue;
    if (/\b(?:tablas?|cuadros?|hojas?|anexos?|gr[áa]ficos?|PDF)\b/i.test(parte)) continue;
    if (parte.length > 110 || partes.includes(parte)) continue;
    partes.push(parte);
  }
  return partes;
}

/** Separa por «;» solo fuera de paréntesis. */
function partirFueraDeParentesis(texto: string): string[] {
  const partes: string[] = [];
  let nivel = 0;
  let actual = '';
  for (const c of texto) {
    if (c === '(') nivel += 1;
    if (c === ')') nivel = Math.max(0, nivel - 1);
    if (c === ';' && nivel === 0) {
      partes.push(actual);
      actual = '';
    } else {
      actual += c;
    }
  }
  partes.push(actual);
  return partes;
}

function unir(organismo: string, titulo: string, sinOrganismo: boolean): string {
  if (sinOrganismo || titulo.startsWith(organismo)) return titulo;
  return `${organismo}, ${titulo}`;
}
