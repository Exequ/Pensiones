import { describe, expect, it } from 'vitest';
import {
  brechaPais,
  cambioPuntos,
  ordenarPorCobertura,
  resumenCobertura,
  totalPartidas,
} from './brecha-comparada';

describe('brecha contributiva comparada (fase RBC)', () => {
  it('suma y resta partidas', () => {
    expect(totalPartidas({ sumar: [10, 5], restar: [3] })).toBe(12);
    expect(totalPartidas({ sumar: [7] })).toBe(7);
    expect(() => totalPartidas({ sumar: [] })).toThrow();
  });

  it('calcula cobertura, brecha y brecha sobre el PIB', () => {
    const f = brechaPais({ pais: 'AAA', anio: 2025, cotizaciones: 75, gasto: 100, pib: 1000 });
    expect(f.cobertura).toBeCloseTo(0.75, 12);
    expect(f.brecha).toBe(25);
    expect(f.brechaPib).toBeCloseTo(0.025, 12);
  });

  it('da brecha negativa si las cotizaciones superan el gasto', () => {
    const f = brechaPais({ pais: 'AAA', anio: 2025, cotizaciones: 110, gasto: 100, pib: 1000 });
    expect(f.brecha).toBe(-10);
    expect(f.cobertura).toBeGreaterThan(1);
  });

  it('rechaza gasto o PIB no positivos', () => {
    expect(() => brechaPais({ pais: 'A', anio: 1, cotizaciones: 1, gasto: 0, pib: 1 })).toThrow();
    expect(() => brechaPais({ pais: 'A', anio: 1, cotizaciones: 1, gasto: 1, pib: 0 })).toThrow();
  });

  it('ordena de menor a mayor cobertura y sitúa al país de referencia', () => {
    const filas = [
      brechaPais({ pais: 'B', anio: 1, cotizaciones: 95, gasto: 100, pib: 1 }),
      brechaPais({ pais: 'ESP', anio: 1, cotizaciones: 75, gasto: 100, pib: 1 }),
      brechaPais({ pais: 'C', anio: 1, cotizaciones: 80, gasto: 100, pib: 1 }),
    ];
    expect(ordenarPorCobertura(filas).map((f) => f.pais)).toEqual(['ESP', 'C', 'B']);
    const r = resumenCobertura(filas, 'ESP');
    expect(r.posicion).toBe(1);
    expect(r.total).toBe(3);
    expect(r.resto.map((f) => f.pais)).toEqual(['C', 'B']);
    expect(() => resumenCobertura(filas, 'ZZZ')).toThrow();
  });

  it('cambio en puntos', () => {
    expect(cambioPuntos(13.1, 17.3)).toBeCloseTo(4.2, 12);
  });
});
