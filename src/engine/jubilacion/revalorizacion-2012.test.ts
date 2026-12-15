/**
 * Fase RC3: la serie de revalorización general incluye 2012 (1 %, RDL 20/2011, art. 5.1), de modo
 * que revalorizar una pensión en curso a través de 2012 ya no lanza `DatoNoDisponible`.
 */
import { describe, expect, it } from 'vitest';
import { PARAMS } from './pruebas.ts';
import { revalorizarPension } from './revalorizacion.ts';

describe('revalorización de pensiones en curso a través de 2012', () => {
  it('2011 es 0 %, 2012 es 1 % y 2013 es 1 %', () => {
    const serie = revalorizarPension(PARAMS, 1000, 2010, 2013);
    expect(serie.map((p) => [p.anio, p.revalorizacionPct])).toEqual([
      [2010, 0],
      [2011, 0],
      [2012, 1],
      [2013, 1],
    ]);
    expect(serie[1]?.importe).toBeCloseTo(1000, 9);
    expect(serie[2]?.importe).toBeCloseTo(1010, 9);
    expect(serie[3]?.importe).toBeCloseTo(1020.1, 9);
  });

  it('la revalorización de 2012 es la que consta en los datos', () => {
    expect(PARAMS.revalorizacion.valores.get(2012)).toBe(1);
  });
});
