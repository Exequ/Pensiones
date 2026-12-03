/**
 * Notas de gráficos y pies de tabla (fase RT): una nota corta se muestra entera; de una nota larga
 * se muestra la primera frase (el aviso que evita una mala lectura: «Cálculo propio», «Una sola
 * fuente», «Proyecciones, no datos observados», «Perímetro no verificado»…) y el resto va plegado.
 * Lógica pura, sin React ni DOM.
 */

/** Número de palabras a partir del cual una nota se divide. */
export const UMBRAL_PALABRAS_NOTA = 35;

export interface NotaDividida {
  /** Lo que se ve sin abrir nada. */
  readonly visible: string;
  /** Lo que va plegado; vacío si la nota se muestra entera. */
  readonly resto: string;
}

const contarPalabras = (t: string): number => t.split(/\s+/).filter((p) => p !== '').length;

/**
 * `true` si la palabra que termina en punto es una abreviatura («EE.», «UU.», «art.», «n.º»…) y el
 * punto no cierra la frase.
 */
function esAbreviatura(palabra: string): boolean {
  return (
    /^[A-ZÁÉÍÓÚÑ]{1,3}\.$/u.test(palabra) ||
    /^(?:art|arts|núm|pág|págs|apdo|aprox|etc|vid|cfr|n\.º)\.$/iu.test(palabra)
  );
}

/**
 * Frases que nunca se pliegan, estén donde estén en la nota: los avisos de ruptura de serie y de
 * magnitud que no es lo que parece («No es…», «No son…»).
 */
const AVISO_SIEMPRE_VISIBLE = /^(?:Ruptura de serie|No es |No son )/u;

/** Frases de una nota (corta en el punto final, salvo abreviaturas). */
export function dividirEnFrases(texto: string): string[] {
  const salida: string[] = [];
  const fin = /\.\s+(?=[«"(]?[A-ZÁÉÍÓÚÑ¿¡0-9])/gu;
  let desde = 0;
  for (let m = fin.exec(texto); m !== null; m = fin.exec(texto)) {
    const palabra =
      texto
        .slice(0, m.index + 1)
        .split(/\s+/)
        .at(-1) ?? '';
    if (esAbreviatura(palabra)) continue;
    salida.push(texto.slice(desde, m.index + 1));
    desde = m.index + m[0].length;
  }
  salida.push(texto.slice(desde));
  return salida.filter((f) => f.trim() !== '');
}

/**
 * Divide un párrafo largo (fase RT, segunda tanda): a la vista, las primeras frases hasta reunir al
 * menos `minimo` palabras (un aviso de una sola palabra no basta) y las frases que nunca se pliegan;
 * plegado, el resto en su orden. Un texto de `umbral` palabras o menos se muestra entero.
 */
export function dividirParrafo(texto: string, umbral: number, minimo: number): NotaDividida {
  const limpio = texto.trim();
  if (contarPalabras(limpio) <= umbral) return { visible: limpio, resto: '' };
  const lista = dividirEnFrases(limpio);
  const visibles: string[] = [];
  const plegadas: string[] = [];
  let palabras = 0;
  for (const f of lista) {
    if (palabras < minimo || AVISO_SIEMPRE_VISIBLE.test(f)) {
      visibles.push(f);
      palabras += contarPalabras(f);
    } else plegadas.push(f);
  }
  if (plegadas.length === 0) return { visible: limpio, resto: '' };
  return { visible: visibles.join(' '), resto: plegadas.join(' ') };
}

/**
 * Divide una nota larga: a la vista, las primeras `frasesVisibles` frases (una por defecto) y los avisos que nunca se pliegan
 * (`AVISO_SIEMPRE_VISIBLE`); plegado, el resto, en su orden.
 */
export function dividirNota(
  texto: string,
  umbral = UMBRAL_PALABRAS_NOTA,
  frasesVisibles = 1,
): NotaDividida {
  const limpio = texto.trim();
  if (contarPalabras(limpio) <= umbral) return { visible: limpio, resto: '' };
  const lista = dividirEnFrases(limpio);
  if (lista.length < 2) return { visible: limpio, resto: '' };
  const sePliega = (f: string, i: number): boolean =>
    i >= frasesVisibles && !AVISO_SIEMPRE_VISIBLE.test(f);
  const visibles = lista.filter((f, i) => !sePliega(f, i));
  const resto = lista.filter(sePliega);
  if (resto.length === 0) return { visible: limpio, resto: '' };
  return { visible: visibles.join(' '), resto: resto.join(' ') };
}
