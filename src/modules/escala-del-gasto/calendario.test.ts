/** Fase UX9b: reparto del tiempo equivalente en cuadros de calendario, un cuadro por día. */
import { describe, expect, it } from 'vitest';
import { MINUTOS_POR_DIA } from '../../engine/escala-gasto';
import { calendarios, diasDeLosMeses, type Calendario } from './calendario';

const suma = (c: Calendario): number => c.meses.flat().reduce((t, v) => t + v, 0);

describe('calendarios', () => {
  it('los meses suman los días del año, con el veintinueve de febrero en los bisiestos', () => {
    expect(diasDeLosMeses(2023).reduce((a, b) => a + b, 0)).toBe(365);
    expect(diasDeLosMeses(2024).reduce((a, b) => a + b, 0)).toBe(366);
    expect(diasDeLosMeses(2024)[1]).toBe(29);
  });

  it('rellena días enteros desde el primero del año y el último, en parte', () => {
    const [c, ...resto] = calendarios(31.5 * MINUTOS_POR_DIA, 2024);
    expect(resto).toHaveLength(0);
    expect(c?.meses[0]?.every((v) => v === 1)).toBe(true);
    expect(c?.meses[1]?.slice(0, 2)).toEqual([0.5, 0]);
    expect(c && suma(c)).toBeCloseTo(31.5, 9);
  });

  it('lo que pasa de un año va a otro calendario, sin perder ni añadir tiempo', () => {
    const cs = calendarios(800.25 * MINUTOS_POR_DIA, 2023);
    expect(cs.map((c) => c.minutos / MINUTOS_POR_DIA)).toEqual([365, 365, 70.25]);
    expect(cs.reduce((t, c) => t + suma(c), 0)).toBeCloseTo(800.25, 9);
    for (const c of cs) expect(c.meses.flat()).toHaveLength(365);
  });

  it('con un año exacto no añade un calendario vacío, y con cero minutos deja uno vacío', () => {
    expect(calendarios(366 * MINUTOS_POR_DIA, 2024)).toHaveLength(1);
    const cero = calendarios(0, 2024);
    expect(cero).toHaveLength(1);
    expect(cero[0] && suma(cero[0])).toBe(0);
  });
});
