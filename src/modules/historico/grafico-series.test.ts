import { describe, expect, it } from 'vitest';
import { colocarEtiquetaRegla, marcasDeTextos, ticksAnuales, tramoDelEje } from './grafico-series';

describe('ticksAnuales', () => {
  it('años enteros con paso uniforme y sin pasar del máximo de marcas', () => {
    expect(ticksAnuales(2000, 2010, 6)).toEqual([2000, 2002, 2004, 2006, 2008, 2010]);
  });

  it('con pocos años, una marca por año', () => {
    expect(ticksAnuales(2021, 2025, 8)).toEqual([2021, 2022, 2023, 2024, 2025]);
  });

  it('añade el último año solo si no queda pegado a la última marca', () => {
    // paso 4 desde 2000: 2000, 2004, 2008; el último año (2010) está a 2 = paso/2 → se añade.
    expect(ticksAnuales(2000, 2010, 4)).toEqual([2000, 2004, 2008, 2010]);
    // paso 3 desde 2000 hasta 2013: 2012 y 2013 distan 1 < 1,5 → no se añade.
    expect(ticksAnuales(2000, 2013, 6)).toEqual([2000, 2003, 2006, 2009, 2012]);
  });

  it('con el ancho del trazado, omite el último año si tocaría a la marca anterior', () => {
    expect(ticksAnuales(2012, 2025, 8, 260)).toEqual([2012, 2014, 2016, 2018, 2020, 2022, 2024]);
    expect(ticksAnuales(2012, 2025, 8, 900).at(-1)).toBe(2025);
  });

  it('un único año', () => {
    expect(ticksAnuales(2025, 2025, 5)).toEqual([2025]);
  });
});

describe('tramoDelEje', () => {
  const base = { apilado: false, incluirCero: false, alturaReservadaPx: 50, alturaTotalPx: 250 };

  it('deja un quinto del eje libre arriba cuando se reserva el 20 % de la altura', () => {
    // datos de 10 a 20, rango 10; fracción 0,2 → máximo = 20 + 10 × 0,2 / 0,8 = 22,5
    const [min, max] = tramoDelEje({ ...base, series: [[10, 20]] });
    expect(min).toBe(10);
    expect(max).toBeCloseTo(22.5, 10);
  });

  it('incluye el cero cuando se pide', () => {
    const [min, max] = tramoDelEje({ ...base, incluirCero: true, series: [[10, 20]] });
    expect(min).toBe(0);
    expect(max).toBeCloseTo(25, 10);
  });

  it('con valores negativos deja un margen del 4 % del rango bajo el mínimo y lleva el máximo a cero', () => {
    // rango = 0 − (−10) = 10 → mínimo = −10 − 0,4 = −10,4
    const [min, max] = tramoDelEje({ ...base, incluirCero: true, series: [[-10, -2]] });
    expect(min).toBeCloseTo(-10.4, 10);
    expect(max).toBeGreaterThan(0);
  });

  it('en barras apiladas el máximo es la suma por posición', () => {
    const [, max] = tramoDelEje({
      ...base,
      apilado: true,
      incluirCero: true,
      series: [
        [1, 2],
        [3, 4],
      ],
    });
    // máximo apilado 6; fracción 0,2 → 6 + 6 × 0,25 = 7,5
    expect(max).toBeCloseTo(7.5, 10);
  });

  it('sin datos devuelve un tramo válido', () => {
    expect(tramoDelEje({ ...base, series: [] })).toEqual([0, 1]);
  });
});

describe('colocarEtiquetaRegla (fase R17b)', () => {
  const texto = 'Cambio en el recuento de orfandad';
  it('a la izquierda de la regla si cabe en una línea', () => {
    expect(colocarEtiquetaRegla(texto, 400, 50)).toEqual({ lado: 'izquierda', lineas: [texto] });
  });
  it('a la derecha si a la izquierda no cabe y a la derecha sí', () => {
    expect(colocarEtiquetaRegla(texto, 100, 400)).toEqual({ lado: 'derecha', lineas: [texto] });
  });
  it('partida en líneas en el lado con más sitio si no cabe en ninguno', () => {
    const r = colocarEtiquetaRegla(texto, 150, 60);
    expect(r.lado).toBe('izquierda');
    expect(r.lineas.join(' ')).toBe(texto);
    for (const l of r.lineas) expect(l.length).toBeLessThanOrEqual(Math.floor(150 / 6.8));
  });
});

describe('marcasDeTextos', () => {
  const duracion = (m: number) => {
    const [a, r] = [Math.floor(m / 12), m % 12];
    const anios = `${String(a)} ${a === 1 ? 'año' : 'años'}`;
    const meses = `${String(r)} ${r === 1 ? 'mes' : 'meses'}`;
    return a === 0 ? meses : r === 0 ? anios : `${anios} y ${meses}`;
  };
  const eje = (desde: number, hasta: number) =>
    Array.from({ length: hasta - desde + 1 }, (_, i) => duracion(desde + i));

  it('pone las duraciones en años enteros o medios, con la primera y la última', () => {
    const e = eje(1, 48);
    expect(marcasDeTextos(e, 640, 8).map((i) => e[i])).toEqual([
      '1 mes',
      '1 año',
      '2 años',
      '3 años',
      '4 años',
    ]);
    const corto = eje(1, 24);
    expect(marcasDeTextos(corto, 640, 8).map((i) => corto[i])).toEqual([
      '1 mes',
      '6 meses',
      '1 año',
      '1 año y 6 meses',
      '2 años',
    ]);
  });

  it('con poco sitio quita marcas, no la primera ni la última', () => {
    const e = eje(1, 48);
    const marcas = marcasDeTextos(e, 150, 4);
    expect(marcas[0]).toBe(0);
    expect(marcas.at(-1)).toBe(47);
    expect(marcas.length).toBeLessThan(5);
  });

  it('con textos que no son duraciones, reparte las posiciones', () => {
    expect(marcasDeTextos(['0 a 4', '5 a 9', '10 a 14'], 600, 8)).toEqual([0, 1, 2]);
  });
});
