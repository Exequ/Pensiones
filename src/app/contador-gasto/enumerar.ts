/** «Sanidad, Educación, Transporte y Defensa». */
export function enumerar(nombres: readonly string[]): string {
  return nombres.join(', ').replace(/, ([^,]*)$/, ' y $1');
}
