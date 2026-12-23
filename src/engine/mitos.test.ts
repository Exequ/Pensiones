import { describe, expect, it } from 'vitest';
import {
  aniosSinDato,
  balanceRevalorizacion,
  conValorEn,
  enDocePagas,
  variantesDePartida,
  diferenciasEntreMedidas,
  filasRevalorizacion,
  indiceEncadenado,
  indiceReal,
  mediaPeriodo,
  mesesAAnios,
  minimoPorValor,
  proporcion,
  razonAPorcentaje,
  tramosDeAnios,
} from './mitos';

const p = (anio: number, valor: number) => ({ anio, valor });

describe('aniosSinDato y tramosDeAnios', () => {
  it('encuentra los huecos de una serie y los agrupa en tramos', () => {
    const serie = [p(2009, 1), p(2010, 1), p(2013, 1), p(2014, 1)];
    expect(aniosSinDato(serie, 2009, 2014)).toEqual([2011, 2012]);
    expect(aniosSinDato(serie, 2013, 2014)).toEqual([]);
    expect(tramosDeAnios([2011, 2012, 2015])).toEqual([
      [2011, 2012],
      [2015, 2015],
    ]);
    expect(tramosDeAnios([])).toEqual([]);
  });
});

describe('mediaPeriodo', () => {
  it('promedia los valores anuales del intervalo', () => {
    expect(mediaPeriodo([p(2022, 10), p(2023, 20), p(2024, 30)], 2022, 2024)).toBe(20);
    expect(mediaPeriodo([p(2022, 10), p(2023, 20), p(2024, 30)], 2023, 2024)).toBe(25);
  });
  it('falla si falta algún año: no promedia un subconjunto', () => {
    expect(() => mediaPeriodo([p(2022, 10), p(2024, 30)], 2022, 2024)).toThrow(/2023/);
  });
});

describe('filasRevalorizacion', () => {
  const revalorizacion = [p(2010, 1), p(2013, 1), p(2014, 0.25)];
  const media = [p(2010, 1.8), p(2011, 3.2), p(2013, 1.4), p(2014, -0.2)];
  const diciembre = [p(2010, 3), p(2013, 0.3), p(2014, -1)];
  const filas = filasRevalorizacion(revalorizacion, media, diciembre, 2010, 2014);

  it('una fila por año, con huecos como null y sin rellenar', () => {
    expect(filas.map((f) => f.anio)).toEqual([2010, 2011, 2012, 2013, 2014]);
    expect(filas[1]).toMatchObject({
      anio: 2011,
      revalorizacion: null,
      ipcMedia: 3.2,
      ipcDiciembre: null,
      diferenciaMedia: null,
      diferenciaDiciembre: null,
    });
    expect(filas[2]?.ipcMedia).toBeNull();
  });
  it('las diferencias solo existen donde están las dos cifras', () => {
    expect(filas[0]?.diferenciaMedia).toBeCloseTo(-0.8, 10);
    expect(filas[0]?.diferenciaDiciembre).toBeCloseTo(-2, 10);
    expect(filas[4]?.diferenciaMedia).toBeCloseTo(0.45, 10);
    expect(filas[4]?.diferenciaDiciembre).toBeCloseTo(1.25, 10);
  });
  it('no existe ningún campo de acumulado', () => {
    expect(Object.keys(filas[0] ?? {}).some((k) => /acumul/i.test(k))).toBe(false);
  });
});

describe('proporcion, diferenciasEntreMedidas y conversiones', () => {
  it('proporción de la parte sobre el total en los años comunes', () => {
    expect(proporcion([p(2020, 50), p(2021, 30)], [p(2020, 200), p(2022, 5)])).toEqual([
      p(2020, 0.25),
    ]);
    expect(() => proporcion([p(2020, 1)], [p(2020, 0)])).toThrow(RangeError);
  });
  it('diferencias por pares con la etiqueta de cada par', () => {
    const d = diferenciasEntreMedidas([
      { etiqueta: 'A', puntos: [p(2020, -10)] },
      { etiqueta: 'B', puntos: [p(2020, -4)] },
      { etiqueta: 'C', puntos: [p(2020, -7)] },
    ]);
    expect(d.map((x) => x.etiqueta)).toEqual(['A − B', 'A − C', 'B − C']);
    expect(d[0]?.puntos).toEqual([p(2020, -6)]);
  });
  it('meses a años, razón a porcentaje y mínimo', () => {
    expect(mesesAAnios([p(2025, 800)])[0]?.valor).toBeCloseTo(66 + 8 / 12, 10);
    expect(razonAPorcentaje([p(2024, 0.5)])[0]?.valor).toBeCloseTo(50, 10);
    expect(minimoPorValor([p(2020, 3), p(2021, -2), p(2022, 0)])).toEqual(p(2021, -2));
    expect(() => minimoPorValor([])).toThrow(RangeError);
  });
});

describe('índices reales y revalorización acumulada (fase MT1)', () => {
  it('indiceReal descuenta los precios y parte de 100 en el año base', () => {
    const real = indiceReal([p(2000, 500), p(2001, 660)], [p(2000, 50), p(2001, 55)], 2000);
    expect(real[0]).toEqual(p(2000, 100));
    expect(real[1]?.valor).toBeCloseTo(120, 10);
  });

  it('indiceEncadenado multiplica las tasas y no admite huecos', () => {
    const indice = indiceEncadenado([p(2011, 10), p(2012, -10)], 2011, 2012);
    expect(indice.map((x) => x.anio)).toEqual([2010, 2011, 2012]);
    expect(indice.at(-1)?.valor).toBeCloseTo(99, 10);
    expect(() => indiceEncadenado([p(2011, 1), p(2013, 1)], 2011, 2013)).toThrow(/2012/);
  });

  it('conValorEn cambia solo el año indicado', () => {
    expect(conValorEn([p(2020, 1), p(2021, 2)], 2021, 9)).toEqual([p(2020, 1), p(2021, 9)]);
  });

  it('balanceRevalorizacion cuenta los años y compara el conjunto, con y sin desfase', () => {
    const revalorizacion = [p(2011, 1), p(2012, 10), p(2013, 3), p(2014, 3)];
    const ipc = [p(2011, 10), p(2012, 3), p(2013, 3)];
    const precios = [p(2010, 100), p(2011, 110), p(2012, 113.3), p(2013, 116.699)];
    const b = balanceRevalorizacion(revalorizacion, ipc, precios, 2011, 2013);
    expect([b.encima, b.debajo, b.iguales]).toEqual([[2012], [2011], [2013]]);
    expect(b.diferencia).toBeCloseTo((1.01 * 1.1 * 1.03) / 1.16699 - 1, 10);
    // Cada subida recoge los precios del año anterior: el conjunto coincide.
    expect(b.diferenciaConDesfase).toBeCloseTo(0, 10);
    expect(() => balanceRevalorizacion(revalorizacion, ipc, precios, 2011, 2014)).toThrow(/2014/);
  });

  it('variantesDePartida repite el balance desde cada año', () => {
    const revalorizacion = [p(2011, 0), p(2012, 10), p(2013, 3), p(2014, 3)];
    const ipc = [p(2011, 10), p(2012, 3), p(2013, 3)];
    const precios = [p(2010, 100), p(2011, 110), p(2012, 113.3), p(2013, 116.699)];
    const v = variantesDePartida(revalorizacion, ipc, precios, [2011, 2012], 2013);
    expect(v.map((x) => x.desde)).toEqual([2011, 2012]);
    expect(v[0]?.diferencia).toBeCloseTo((1.1 * 1.03) / 1.16699 - 1, 10);
    expect(v[1]?.diferencia).toBeCloseTo((1.1 * 1.03) / (1.16699 / 1.1) - 1, 10);
    expect(v[1]?.diferenciaConDesfase).toBeCloseTo(0, 10);
  });

  it('enDocePagas reparte en doce meses lo que se cobra en catorce pagas', () => {
    expect(enDocePagas(1200)).toBeCloseTo(1400, 10);
  });
});
