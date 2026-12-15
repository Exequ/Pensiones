import { describe, expect, it } from 'vitest';
import {
  buscarFilaNoCotizado,
  leerFilasNoCotizado,
  rangoDe,
  recibeMasQueLaPnc,
} from './no-cotizado';

const COLUMNAS = [
  'cohorte',
  'persona',
  'sexo',
  'tipo_cotizacion',
  'descuento',
  'pension_mensual',
  'estado_motor',
  'factor_renta',
  'cobrado',
  'cotizado',
  'no_cotizado',
  'cobrado_por_euro_cotizado',
  'pnc_importe_anual',
  'pnc_valor_actual',
  'no_cotizado_menos_pnc',
  'no_cotizado_sobre_pnc',
].map((id) => ({ id }));

const fila = (
  persona: string,
  sexo: string,
  tipo: string,
  descuento: number,
  noCotizado: number,
  pnc: number,
) => [
  1961,
  persona,
  sexo,
  tipo,
  descuento,
  1000,
  'contributiva',
  15,
  noCotizado + 100,
  100,
  noCotizado,
  (noCotizado + 100) / 100,
  8000,
  pnc,
  noCotizado - pnc,
  noCotizado / pnc,
];

const FILAS = leerFilasNoCotizado(COLUMNAS, [
  fila('C', 'hombres', 'imputable', 2, 200, 150),
  fila('C', 'hombres', 'total', 2, -50, 150),
  fila('A', 'hombres', 'imputable', 2, 80, 150),
  fila('A', 'hombres', 'imputable', 0, 170, 190),
]);

describe('leerFilasNoCotizado', () => {
  it('convierte el descuento de porcentaje a fracción y lee las medidas', () => {
    expect(FILAS).toHaveLength(4);
    expect(FILAS[0]?.descuento).toBeCloseTo(0.02, 12);
    expect(FILAS[3]?.descuento).toBe(0);
    expect(FILAS[0]?.noCotizadoMenosPnc).toBe(50);
  });
  it('rechaza una persona o un tipo de cotización desconocidos y una celda no numérica', () => {
    expect(() =>
      leerFilasNoCotizado(COLUMNAS, [fila('Z', 'hombres', 'imputable', 2, 1, 1)]),
    ).toThrow();
    expect(() => leerFilasNoCotizado(COLUMNAS, [fila('A', 'hombres', 'otro', 2, 1, 1)])).toThrow();
    const rota = fila('A', 'hombres', 'imputable', 2, 1, 1);
    rota[10] = 'texto';
    expect(() => leerFilasNoCotizado(COLUMNAS, [rota])).toThrow();
  });
});

describe('buscarFilaNoCotizado', () => {
  it('encuentra la única fila del criterio', () => {
    const f = buscarFilaNoCotizado(FILAS, {
      persona: 'A',
      sexo: 'hombres',
      tipoCotizacion: 'imputable',
      descuento: 0.02,
    });
    expect(f.noCotizado).toBe(80);
  });
  it('falla si no hay fila o si hay más de una', () => {
    expect(() =>
      buscarFilaNoCotizado(FILAS, {
        persona: 'B',
        sexo: 'hombres',
        tipoCotizacion: 'imputable',
        descuento: 0.02,
      }),
    ).toThrow();
    expect(() =>
      buscarFilaNoCotizado([...FILAS, ...FILAS], {
        persona: 'C',
        sexo: 'hombres',
        tipoCotizacion: 'total',
        descuento: 0.02,
      }),
    ).toThrow();
  });
});

describe('comparaciones', () => {
  it('recibeMasQueLaPnc compara el no cotizado con el valor actual de la PNC', () => {
    expect(recibeMasQueLaPnc(FILAS[0]!)).toBe(true);
    expect(recibeMasQueLaPnc(FILAS[1]!)).toBe(false);
    expect(recibeMasQueLaPnc(FILAS[2]!)).toBe(false);
  });
  it('rangoDe da el mínimo y el máximo y falla sin filas', () => {
    expect(rangoDe(FILAS, (f) => f.noCotizado)).toEqual({ minimo: -50, maximo: 200 });
    expect(() => rangoDe([], (f) => f.noCotizado)).toThrow();
  });
});
