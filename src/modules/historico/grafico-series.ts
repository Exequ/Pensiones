/**
 * Cálculos de maquetación de `GraficoSeries` (sin React): marcas del eje de años y tramo del eje
 * vertical con hueco para las etiquetas directas.
 */

/** Trazos distintos por serie (guiones SVG): la lectura no depende solo del color. */
export const TRAZOS = ['none', '7 3', '2 3', '9 3 2 3', '1 4'] as const;
/** Trazo de la regla vertical de las anotaciones. */
export const TRAZO_ANOTACION = '2 3';
/** Glifos de la etiqueta directa de cada línea, con el mismo trazo. */
export const GLIFOS_LINEA = ['━', '╍', '┅', '╌', '┈'] as const;

/**
 * Ancho medio (px) de un carácter de las etiquetas directas (Public Sans seminegrita de 13 px), con
 * margen: medido en Chromium, unos 6,3 px; se usa algo más para que la estimación no se quede corta.
 */
export const ANCHO_CARACTER_ETIQUETA = 6.8;

/**
 * Parte una etiqueta directa en líneas de como mucho `maxCaracteres` caracteres, por palabras (fase
 * R17b: a 360 px algunas etiquetas se salían del gráfico). Una palabra más larga que el máximo va
 * sola en su línea. Con un máximo menor que uno, devuelve la etiqueta entera.
 */
export function partirEtiqueta(texto: string, maxCaracteres: number): string[] {
  const palabras = texto.split(/\s+/).filter((p) => p !== '');
  if (maxCaracteres < 1 || palabras.length === 0) return [texto];
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of palabras) {
    if (actual === '') actual = palabra;
    else if (actual.length + 1 + palabra.length <= maxCaracteres) actual += ` ${palabra}`;
    else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  lineas.push(actual);
  return lineas;
}

/**
 * Fase R17b: lado y líneas de la etiqueta de una regla vertical (ruptura de serie). Va a la izquierda
 * de la regla si cabe en una línea; si no, a la derecha si allí cabe; si no cabe en ningún lado, se
 * parte en líneas en el lado con más sitio. Los espacios son los píxeles libres a cada lado.
 */
export function colocarEtiquetaRegla(
  texto: string,
  espacioIzquierdaPx: number,
  espacioDerechaPx: number,
): { readonly lado: 'izquierda' | 'derecha'; readonly lineas: string[] } {
  const caben = (px: number) => Math.floor(px / ANCHO_CARACTER_ETIQUETA);
  if (texto.length <= caben(espacioIzquierdaPx)) return { lado: 'izquierda', lineas: [texto] };
  if (texto.length <= caben(espacioDerechaPx)) return { lado: 'derecha', lineas: [texto] };
  const lado = espacioIzquierdaPx >= espacioDerechaPx ? 'izquierda' : 'derecha';
  const px = lado === 'izquierda' ? espacioIzquierdaPx : espacioDerechaPx;
  return { lado, lineas: partirEtiqueta(texto, caben(px)) };
}

/** Años enteros para el eje, con un paso que no supere `maximoMarcas` marcas; incluye el último año. */
export function ticksAnuales(primero: number, ultimo: number, maximoMarcas: number): number[] {
  if (ultimo <= primero) return [primero];
  const paso = Math.max(1, Math.ceil((ultimo - primero) / Math.max(1, maximoMarcas - 1)));
  const marcas: number[] = [];
  for (let a = primero; a <= ultimo; a += paso) marcas.push(a);
  const ultimaMarca = marcas.at(-1) ?? primero;
  // El último año solo se añade si queda separado de la última marca (evita etiquetas pegadas).
  if (ultimaMarca !== ultimo && ultimo - ultimaMarca >= paso / 2) marcas.push(ultimo);
  return marcas;
}

/** Fracción del rango que se añade bajo el valor más bajo cuando es negativo. */
const MARGEN_INFERIOR = 0.04;

interface OpcionesTramo {
  readonly series: readonly (readonly number[])[];
  /** En barras apiladas el máximo es la suma de las series de cada posición. */
  readonly apilado: boolean;
  readonly incluirCero: boolean;
  /** Altura (px) que ocupan las etiquetas directas en la esquina superior. */
  readonly alturaReservadaPx: number;
  /** Altura aproximada (px) del área de trazado. */
  readonly alturaTotalPx: number;
}

/**
 * Dominio vertical [mínimo, máximo] que deja libre, por encima de los datos, el espacio de las
 * etiquetas directas, para que no se pisen con ninguna marca.
 */
export function tramoDelEje({
  series,
  apilado,
  incluirCero,
  alturaReservadaPx,
  alturaTotalPx,
}: OpcionesTramo): [number, number] {
  let maximo = Number.NEGATIVE_INFINITY;
  let minimo = Number.POSITIVE_INFINITY;
  if (apilado) {
    const longitud = Math.max(0, ...series.map((s) => s.length));
    for (let i = 0; i < longitud; i++) {
      const suma = series.reduce((acc, s) => acc + (s[i] ?? 0), 0);
      maximo = Math.max(maximo, suma);
      minimo = Math.min(minimo, suma, ...series.map((s) => s[i] ?? 0));
    }
  } else {
    for (const s of series) {
      for (const v of s) {
        maximo = Math.max(maximo, v);
        minimo = Math.min(minimo, v);
      }
    }
  }
  if (!Number.isFinite(maximo) || !Number.isFinite(minimo)) return [0, 1];
  if (incluirCero) {
    maximo = Math.max(maximo, 0);
    minimo = Math.min(minimo, 0);
  }
  const rango = maximo - minimo || Math.abs(maximo) || 1;
  // Con valores negativos, un pequeño margen inferior evita que la marca más baja toque el borde.
  if (minimo < 0) minimo -= rango * MARGEN_INFERIOR;
  const fraccion = Math.min(0.6, alturaReservadaPx / Math.max(alturaTotalPx, 1));
  return [minimo, maximo + (rango * fraccion) / (1 - fraccion)];
}
