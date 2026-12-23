/**
 * Fase MT2: para llevar la pensión de la persona fallecida al año del fallecimiento se encadena la
 * revalorización consolidada. La de 2018 (1,7 %, Real Decreto-ley 28/2018, art. 1.1) y la de 2021 (2,5 %,
 * Real Decreto 65/2022, art. 4) son mayores que la subida inicial de esos años (0,25 y 0,9 %).
 */
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../jubilacion/pruebas.ts';
import { leerParametroDeRepositorio } from '../jubilacion/parametros-datos.ts';
import { serieAnual } from '../jubilacion/parametros.ts';
import { revalorizarPension } from '../jubilacion/revalorizacion.ts';
import { calcularViudedad } from './repositorio.ts';

const general = serieAnual(leerParametroDeRepositorio, 'revalorizacion-general').valores;
const consolidada = serieAnual(leerParametroDeRepositorio, 'revalorizacion-consolidada').valores;

/** Viudedad de una pensión de jubilación con base de 1.000 €/mes. */
const viudedad = (fechaHechoCausante: string, fechaFallecimiento: string) =>
  calcularViudedad(
    {
      fechaFallecimiento,
      causa: 'enfermedad-comun',
      situacion: 'pensionista',
      pension: { baseReguladora: 1000, fechaHechoCausante, clase: 'jubilacion' },
    },
    [
      {
        vinculo: 'conyuge',
        nacimiento: '1950-01-01',
        fechaMatrimonio: '1975-01-01',
      },
    ],
  );

describe('revalorización consolidada', () => {
  it('solo se aparta de la subida inicial en 2018 y en 2021', () => {
    expect([...consolidada.keys()]).toEqual([...general.keys()]);
    const distintos = [...consolidada].filter(([anio, v]) => general.get(anio) !== v);
    expect(distintos).toEqual([
      [2018, 1.7],
      [2021, 2.5],
    ]);
    expect(PARAMS.revalorizacion.fichero).toBe('revalorizacion-consolidada');
  });

  it('viudedad de 2022 con pensión del causante de 2017: cuenta las dos desviaciones', () => {
    const r = viudedad('2017-06-01', '2022-05-10');
    // 2018 a 2022: 1,7 %, 1,6 %, 0,9 %, 2,5 % y 2,5 %.
    expect(r.baseReguladora).toBeCloseTo(1000 * 1.017 * 1.016 * 1.009 * 1.025 * 1.025, 6);
    const conLaInicial = 1000 * 1.0025 * 1.016 * 1.009 * 1.009 * 1.025;
    expect(r.baseReguladora / conLaInicial - 1).toBeCloseTo(0.03055, 5);
    // Los datos citados son los de la serie consolidada, un año por revalorización.
    const paso = r.pasos.find((p) => p.id === 'base-reguladora');
    expect(paso?.parametros.filter((x) => x.includes('revalorizacion-'))).toEqual(
      [2018, 2019, 2020, 2021, 2022].map((a) => `parametros/revalorizacion-consolidada.json#${a}`),
    );
  });

  it('la pensión anterior a 2017 lleva la misma corrección', () => {
    const r = viudedad('2014-03-01', '2024-02-01');
    expect(r.baseReguladora).toBeCloseTo(
      1000 * 1.0025 ** 3 * 1.017 * 1.016 * 1.009 * 1.025 * 1.025 * 1.085 * 1.038,
      6,
    );
  });

  it('pensión del causante de 2018 a 2020: solo la desviación de 2021', () => {
    const r = viudedad('2019-01-15', '2022-05-10');
    expect(r.baseReguladora).toBeCloseTo(1000 * 1.009 * 1.025 * 1.025, 6);
  });

  it('pensión del causante de 2021 o posterior: no cambia', () => {
    const r = viudedad('2021-06-01', '2026-02-10');
    expect(r.baseReguladora).toBeCloseTo(1000 * 1.025 * 1.085 * 1.038 * 1.028 * 1.027, 6);
  });

  it('una jubilación en curso encadena los mismos porcentajes', () => {
    const serie = revalorizarPension(PARAMS, 1000, 2017, 2022);
    expect(serie.map((p) => p.revalorizacionPct)).toEqual([0, 1.7, 1.6, 0.9, 2.5, 2.5]);
  });
});
