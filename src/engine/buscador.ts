import type { SlugNavegable } from '../modules/navegacion';

export type TipoEntrada = 'pagina' | 'apartado' | 'grafico' | 'definicion';

/** Algo que se puede encontrar con el buscador de la cabecera (fase UX10, propuesta B4). */
export interface EntradaBuscador {
  readonly tipo: TipoEntrada;
  readonly titulo: string;
  readonly pagina: SlugNavegable;
  /** `id` del elemento al que se va; sin él, el principio de la página. */
  readonly destino?: string | undefined;
  /** Texto en el que también se busca: la descripción de una página o el principio de un apartado. */
  readonly texto?: string;
}

/** Título de un gráfico sin la opción elegida («… · escenario base»), que cambia con los selectores. */
export const tituloDeGrafico = (texto: string): string =>
  (texto.split(' · ')[0] ?? texto).replace(/\s+/g, ' ').trim();

/** Palabras que no ayudan a elegir. */
const VACIAS = new Set(
  'a al como con cual cuanto cuando de del el en es la las lo los mi me por para que se si su sus un una y o'.split(
    ' ',
  ),
);

/** Con títulos igual de parecidos, primero la página, luego sus apartados. */
const PESO_TIPO: Readonly<Record<TipoEntrada, number>> = {
  pagina: 6,
  apartado: 2,
  definicion: 1,
  grafico: 0,
};

/** Palabras de un texto, sin tildes, mayúsculas ni signos. */
export function palabrasDe(texto: string): string[] {
  return (
    texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? []
  );
}

/** Quita el plural, para que «pensiones» encuentre «pensión» y «edades», «edad». */
const singular = (palabra: string): string =>
  palabra.length > 4 ? palabra.replace(/(?<=[^aeiou])es$|s$/, '') : palabra;

/** Lo que se busca en cada palabra: su comienzo, así que sirve mientras se escribe. */
function terminosDe(consulta: string): string[] {
  const palabras = palabrasDe(consulta);
  const utiles = palabras.filter((p) => !VACIAS.has(p));
  return (utiles.length > 0 ? utiles : palabras).map(singular);
}

/** Puntos de una entrada, o `null` si le falta alguna de las palabras buscadas. */
function puntuar(entrada: EntradaBuscador, terminos: readonly string[]): number | null {
  const titulo = palabrasDe(entrada.titulo);
  const texto = palabrasDe(entrada.texto ?? '');
  let puntos = 0;
  for (const t of terminos) {
    const donde = titulo.findIndex((p) => p.startsWith(t));
    if (donde >= 0) {
      const palabra = titulo[donde] ?? '';
      puntos += 10 + (singular(palabra) === t ? 4 : 0) + (donde === 0 ? 3 : 0);
    } else if (texto.some((p) => p.startsWith(t))) puntos += 4;
    else return null;
  }
  // Cuanto menos título sobra, más se parece a lo buscado.
  const sobra = Math.max(0, titulo.filter((p) => !VACIAS.has(p)).length - terminos.length);
  return puntos - Math.min(sobra, 8) + PESO_TIPO[entrada.tipo];
}

/** Entradas que tienen todas las palabras de la consulta, de más a menos parecidas. */
export function buscar(
  consulta: string,
  entradas: readonly EntradaBuscador[],
  maximo: number,
): EntradaBuscador[] {
  const terminos = terminosDe(consulta);
  if (terminos.length === 0) return [];
  const ordenadas = entradas
    .flatMap((entrada) => {
      const puntos = puntuar(entrada, terminos);
      return puntos === null ? [] : [{ entrada, puntos }];
    })
    .sort((a, b) => b.puntos - a.puntos)
    .map((r) => r.entrada);
  // La misma definición está en varias páginas: basta con una.
  const vistas = new Set<string>();
  return ordenadas
    .filter((e) => {
      if (e.tipo !== 'definicion') return true;
      const repetida = vistas.has(e.titulo);
      vistas.add(e.titulo);
      return !repetida;
    })
    .slice(0, maximo);
}
