/**
 * Colocación de las etiquetas directas al final de cada línea (fase UX5, propuesta E1): nombre de la
 * serie y último valor a la derecha del gráfico, a la altura del último punto y sin pisarse. Lógica
 * pura, sin React ni DOM.
 */

/** Ancho medio (px) de un carácter de las etiquetas (13 px, seminegrita), con margen. */
const ANCHO_CARACTER = 6.8;
/** Alto (px) de cada línea de texto. */
export const ALTO_LINEA_ETIQUETA = 16;
/** Hueco (px) entre dos etiquetas seguidas. */
const HUECO = 5;
/** Separación (px) entre el final de la línea y su etiqueta. */
export const SEPARACION_ETIQUETA = 10;
/** Por debajo de este ancho (px), las etiquetas no van al lado: se listan sobre el gráfico. */
export const ANCHO_MINIMO_AL_LADO = 520;

/** Parte un texto en líneas de como mucho `maximo` caracteres, por palabras. */
export function partirEnLineas(texto: string, maximo: number): string[] {
  const palabras = texto.split(/\s+/).filter((p) => p !== '');
  if (maximo < 1 || palabras.length === 0) return [texto];
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of palabras) {
    if (actual === '') actual = palabra;
    else if (actual.length + 1 + palabra.length <= maximo) actual += ` ${palabra}`;
    else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  lineas.push(actual);
  return lineas;
}

/**
 * Bordes superiores de unos bloques de alturas distintas, lo más cerca posible de su centro ideal,
 * sin pisarse y dentro de [`minimo`, `maximo`]. `null` si no caben. Mismo orden que la entrada.
 */
export function apilarBloques(
  centros: readonly number[],
  alturas: readonly number[],
  minimo: number,
  maximo: number,
  hueco = HUECO,
): number[] | null {
  const n = centros.length;
  const total = alturas.reduce((a, b) => a + b, 0) + hueco * Math.max(0, n - 1);
  if (total > maximo - minimo) return null;
  const orden = centros.map((_, i) => i).sort((a, b) => (centros[a] ?? 0) - (centros[b] ?? 0));
  const alto = (k: number) => alturas[orden[k] ?? 0] ?? 0;
  const arriba = orden.map((i) => (centros[i] ?? 0) - (alturas[i] ?? 0) / 2);
  for (let k = 0; k < n; k++) {
    const suelo = k === 0 ? minimo : (arriba[k - 1] ?? 0) + alto(k - 1) + hueco;
    arriba[k] = Math.max(arriba[k] ?? 0, suelo);
  }
  for (let k = n - 1; k >= 0; k--) {
    const techo = (k === n - 1 ? maximo : (arriba[k + 1] ?? 0) - hueco) - alto(k);
    arriba[k] = Math.min(arriba[k] ?? 0, techo);
  }
  const salida = new Array<number>(n).fill(0);
  orden.forEach((i, k) => {
    salida[i] = arriba[k] ?? 0;
  });
  return salida;
}

export interface EtiquetaFinal {
  readonly nombre: string;
  /** Último valor, ya formateado; vacío si el eje no es temporal. */
  readonly valor: string;
  /** Altura ideal (px desde el borde superior del trazado). */
  readonly y: number;
}

export interface EtiquetaColocada {
  readonly lineas: readonly string[];
  readonly valor: string;
  /** Borde superior (px desde el borde superior del trazado). */
  readonly arriba: number;
}

/** Caracteres por línea de la etiqueta según el ancho del gráfico. */
const caracteresPorLinea = (ancho: number): number => (ancho >= 900 ? 28 : ancho >= 640 ? 21 : 17);

/**
 * Etiquetas a la derecha del trazado y margen derecho que necesitan, o `null` si el gráfico es
 * estrecho o no caben en altura (entonces se listan arriba, con su último valor).
 */
export function etiquetasAlLado(
  etiquetas: readonly EtiquetaFinal[],
  ancho: number,
  altoTrazado: number,
): { readonly margen: number; readonly etiquetas: EtiquetaColocada[] } | null {
  if (ancho < ANCHO_MINIMO_AL_LADO) return null;
  const maximo = caracteresPorLinea(ancho);
  const lineas = etiquetas.map((e) => partirEnLineas(e.nombre, maximo));
  const arriba = apilarBloques(
    etiquetas.map((e) => e.y),
    lineas.map((l, i) => (l.length + (etiquetas[i]?.valor === '' ? 0 : 1)) * ALTO_LINEA_ETIQUETA),
    -12,
    altoTrazado + 12,
  );
  if (arriba === null) return null;
  const largo = Math.max(
    0,
    ...lineas.flatMap((l) => l.map((t) => t.length)),
    ...etiquetas.map((e) => e.valor.length),
  );
  return {
    margen: Math.ceil(largo * ANCHO_CARACTER) + SEPARACION_ETIQUETA + 4,
    etiquetas: etiquetas.map((e, i) => ({
      lineas: lineas[i] ?? [e.nombre],
      valor: e.valor,
      arriba: arriba[i] ?? 0,
    })),
  };
}
