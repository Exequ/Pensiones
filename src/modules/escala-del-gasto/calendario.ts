/**
 * Reparto de un tiempo equivalente en los cuadros de un calendario (fase UX9b): un cuadro por día,
 * contados desde el primer día del año. Lógica pura, sin React ni DOM.
 *
 * No calcula nada nuevo: toma los minutos que ya da `equivalenteEnTiempo` y los reparte. Un tiempo
 * mayor que el año ocupa varios calendarios seguidos, todos con la forma del mismo año: el segundo es
 * lo que pasa del año, no el año siguiente.
 */
import { diasDelAnio, esBisiesto, MINUTOS_POR_DIA } from '../../engine/escala-gasto';

/** Días de cada mes del año. */
export function diasDeLosMeses(anio: number): readonly number[] {
  return [31, esBisiesto(anio) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
}

export interface Calendario {
  /** Minutos del tiempo equivalente que caen en este calendario. */
  readonly minutos: number;
  /** Doce filas, una por mes, con la parte rellena de cada día (de 0 a 1). */
  readonly meses: readonly (readonly number[])[];
}

/** Calendarios necesarios para un tiempo en minutos; con cero minutos, uno vacío. */
export function calendarios(minutos: number, anio: number): readonly Calendario[] {
  const porAnio = diasDelAnio(anio) * MINUTOS_POR_DIA;
  const cuantos = Math.max(1, Math.ceil(minutos / porAnio));
  return Array.from({ length: cuantos }, (_, i) => {
    const propios = Math.min(porAnio, Math.max(0, minutos - i * porAnio));
    let diaDelAnio = 0;
    const meses = diasDeLosMeses(anio).map((dias) =>
      Array.from({ length: dias }, () => {
        const parte = (propios - diaDelAnio * MINUTOS_POR_DIA) / MINUTOS_POR_DIA;
        diaDelAnio += 1;
        return Math.min(1, Math.max(0, parte));
      }),
    );
    return { minutos: propios, meses };
  });
}
