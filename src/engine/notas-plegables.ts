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

/** Divide una nota tras su primera frase si es larga (véase el comentario del módulo). */
export function dividirNota(texto: string, umbral = UMBRAL_PALABRAS_NOTA): NotaDividida {
  const limpio = texto.trim();
  if (contarPalabras(limpio) <= umbral) return { visible: limpio, resto: '' };
  const fin = /\.\s+(?=[«"(]?[A-ZÁÉÍÓÚÑ¿¡0-9])/gu;
  for (let m = fin.exec(limpio); m !== null; m = fin.exec(limpio)) {
    const antes = limpio.slice(0, m.index + 1);
    const palabra = antes.split(/\s+/).at(-1) ?? '';
    if (esAbreviatura(palabra)) continue;
    const resto = limpio.slice(m.index + m[0].length).trim();
    if (resto === '') break;
    return { visible: antes, resto };
  }
  return { visible: limpio, resto: '' };
}
