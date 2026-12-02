import { describe, expect, it } from 'vitest';
import {
  afiliadosPorNacionalidad,
  afiliadosPorPensionDiciembreEnero,
  cocienteAnual,
  descomponerPoblacionTasa,
} from './cotizantes-r14';

const p = (anio: number, valor: number) => ({ anio, valor });

describe('afiliadosPorPensionDiciembreEnero', () => {
  it('divide los afiliados de diciembre del año t entre las pensiones de enero de t+1', () => {
    const r = afiliadosPorPensionDiciembreEnero(
      [p(2000, 20), p(2001, 30)],
      [p(2001, 10), p(2002, 15)],
    );
    expect(r).toEqual([p(2000, 2), p(2001, 2)]);
  });
  it('omite los años sin pensiones de enero del año siguiente', () => {
    expect(afiliadosPorPensionDiciembreEnero([p(2025, 20)], [p(2025, 10)])).toEqual([]);
  });
});

describe('cocienteAnual', () => {
  it('divide año a año y omite los años sin denominador', () => {
    expect(cocienteAnual([p(1, 6), p(2, 8)], [p(1, 3), p(3, 2)])).toEqual([p(1, 2)]);
  });
});

describe('afiliadosPorNacionalidad', () => {
  const filas = afiliadosPorNacionalidad(
    [p(2012, 100), p(2013, 90), p(2014, 110)],
    [p(2012, 80), p(2013, 75), p(2014, 85)],
  );
  it('calcula el resto como total menos nacionalidad española', () => {
    expect(filas.map((f) => f.resto)).toEqual([20, 15, 25]);
  });
  it('las aportaciones suman la variación del total', () => {
    for (const f of filas.slice(1)) {
      expect((f.variacionEspanola ?? 0) + (f.variacionResto ?? 0)).toBe(f.variacionTotal);
    }
    expect(filas[0]?.variacionTotal).toBeNull();
  });
  it('no calcula la variación si falta el año anterior', () => {
    const r = afiliadosPorNacionalidad([p(2012, 1), p(2014, 2)], [p(2012, 1), p(2014, 1)]);
    expect(r[1]?.variacionTotal).toBeNull();
  });
});

describe('descomponerPoblacionTasa', () => {
  it('los dos efectos suman exactamente la variación de los afiliados', () => {
    const r = descomponerPoblacionTasa([p(2020, 50), p(2021, 66)], [p(2020, 100), p(2021, 120)]);
    const f = r[1];
    expect(f?.tasa).toBeCloseTo(0.55, 12);
    expect(f?.variacion).toBe(16);
    expect((f?.efectoPoblacion ?? 0) + (f?.efectoTasa ?? 0)).toBeCloseTo(16, 10);
    // ΔP · (T0 + T1)/2 = 20 · 0,525 ; ΔT · (P0 + P1)/2 = 0,05 · 110
    expect(f?.efectoPoblacion).toBeCloseTo(10.5, 10);
    expect(f?.efectoTasa).toBeCloseTo(5.5, 10);
  });
  it('si la tasa no cambia, toda la variación es efecto población', () => {
    const r = descomponerPoblacionTasa([p(1, 10), p(2, 20)], [p(1, 100), p(2, 200)]);
    expect(r[1]?.efectoTasa).toBeCloseTo(0, 12);
    expect(r[1]?.efectoPoblacion).toBeCloseTo(10, 12);
    expect(r[0]?.variacion).toBeNull();
  });
});
