/**
 * Confianza en palabras (fase RA3, decisión del autor del 10-12-2026): donde el texto visible daría la confianza de
 * una lectura o de una afirmación como porcentaje («con confianza del 85 al 95 %»), se muestra «alta», «media» o
 * «baja». Los datos de origen (`lecturas-por-defecto.json`) conservan el porcentaje de la revisión actuarial; la
 * conversión se hace al mostrarlos. Lógica pura, sin React ni DOM.
 *
 * Corte (`docs/DECISIONES.md`, «Confianza en palabras»): se lee el límite inferior del porcentaje o del intervalo;
 * «alta» desde `CORTE_CONFIANZA_ALTA`, «media» desde `CORTE_CONFIANZA_MEDIA` y «baja» por debajo. Es coherente con
 * el campo `confidence` de los datos (alta, media, baja) y con las palabras que ya llevaban los motivos.
 */

/** Porcentaje mínimo (límite inferior) para escribir «alta». */
export const CORTE_CONFIANZA_ALTA = 85;
/** Porcentaje mínimo (límite inferior) para escribir «media»; por debajo, «baja». */
export const CORTE_CONFIANZA_MEDIA = 65;

export type ConfianzaEnPalabras = 'alta' | 'media' | 'baja';

/** Palabra que corresponde a un porcentaje (o al límite inferior de un intervalo). */
export function palabraDeConfianza(porcentaje: number): ConfianzaEnPalabras {
  if (porcentaje >= CORTE_CONFIANZA_ALTA) return 'alta';
  if (porcentaje >= CORTE_CONFIANZA_MEDIA) return 'media';
  return 'baja';
}

/** «, con confianza del 85 al 95 %», «con confianza del 70 %» (con espacio normal o de no separación antes de «%»). */
const PORCENTAJE_DE_CONFIANZA = /,?\s+con confianza del (\d{1,3})(?: al (\d{1,3}))?[\u00a0 ]%/gu;

/**
 * Sustituye cada «con confianza del N %» (o «del N al M %») por «; confianza alta|media|baja». Un texto sin
 * porcentaje de confianza no cambia.
 */
export function confianzaEnPalabras(texto: string): string {
  return texto.replace(PORCENTAJE_DE_CONFIANZA, (_, inferior: string) => {
    return `; confianza ${palabraDeConfianza(Number(inferior))}`;
  });
}
