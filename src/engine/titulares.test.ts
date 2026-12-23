import { describe, expect, it } from 'vitest';
import { formatearNumero } from './formato';
import type { PuntoAnual } from './series-historicas';
import {
  desdeElMaximo,
  puestoEntre,
  rachaFinal,
  recorrido,
  restarSeries,
  signoComunUltimoAnio,
  superaDesde,
  titularAcumulado,
  titularCaidaPorEdad,
  titularCalendario,
  titularCuota,
  titularEdadYSexo,
  titularIndices,
  titularIndicesReales,
  titularPasan,
  titularPuestoDelGrupo,
  titularRango,
  titularRevalorizacion,
} from './titulares';

const serie = (desde: number, ...valores: number[]): PuntoAnual[] =>
  valores.map((valor, i) => ({ anio: desde + i, valor }));
const un = (v: number) => formatearNumero(v, { decimales: 1 });

describe('recorrido', () => {
  const base = { sujeto: 'El gasto', valor: un, unidad: 'millones' };

  it('el verbo sale de los datos', () => {
    expect(recorrido({ ...base, puntos: serie(2020, 10, 12, 15) })).toBe(
      'El gasto sube de 10,0 millones en 2020 a 15,0 en 2022',
    );
    expect(recorrido({ ...base, puntos: serie(2020, 15, 12, 10) })).toBe(
      'El gasto baja de 15,0 millones en 2020 a 10,0 en 2022',
    );
    expect(recorrido({ ...base, plural: true, puntos: serie(2020, 10, 15) })).toMatch(/ suben /);
  });

  it('cuenta un máximo o un mínimo intermedio claro', () => {
    expect(recorrido({ ...base, puntos: serie(2020, 10, 4, 8) })).toBe(
      'El gasto baja de 10,0 millones en 2020 a 4,0 en 2021 y sube a 8,0 en 2022',
    );
  });

  it('sin una conclusión clara no hay titular', () => {
    expect(recorrido({ ...base, puntos: serie(2020, 10, 10.1) })).toBeUndefined();
    expect(recorrido({ ...base, puntos: serie(2020, 10) })).toBeUndefined();
    // Un máximo y un mínimo intermedios: dos tramos no cuentan lo que pasa.
    expect(recorrido({ ...base, puntos: serie(2020, 10, 20, 4, 8) })).toBeUndefined();
  });

  it('escribe porcentajes y el cierre de la frase', () => {
    expect(
      recorrido({
        sujeto: 'El gasto',
        puntos: serie(2020, 10, 12),
        valor: (v) => `${un(v)} %`,
        unidad: 'del PIB',
        porcentaje: true,
        cola: ', según el modelo',
      }),
    ).toBe('El gasto sube del 10,0 % del PIB en 2020 al 12,0 % en 2021, según el modelo');
  });
});

describe('comparaciones año a año', () => {
  const gastos = serie(2019, 10, 9, 12, 13);
  const ingresos = serie(2019, 9, 10, 11, 11);

  it('dice desde qué año se cumple sin interrupción', () => {
    expect(superaDesde('Los gastos', 'superan a los ingresos', gastos, ingresos)).toBe(
      'Los gastos superan a los ingresos todos los años desde 2021',
    );
  });

  it('deja de decirlo si el último año no lo cumple o si solo lo cumple un año', () => {
    expect(superaDesde('A', 'superan a B', serie(2019, 10, 8), serie(2019, 9, 9))).toBeUndefined();
    expect(superaDesde('A', 'superan a B', serie(2019, 8, 10), serie(2019, 9, 9))).toBeUndefined();
  });

  it('racha, resta de series y puntos desde el máximo', () => {
    expect(rachaFinal(restarSeries(gastos, ingresos), (p) => p.valor > 0)).toEqual({
      desde: 2021,
      hasta: 2022,
      siempre: false,
    });
    expect(desdeElMaximo(serie(2019, 1, 5, 3)).map((p) => p.anio)).toEqual([2020, 2021]);
  });

  it('el signo es común solo si coincide en todas las series', () => {
    expect(signoComunUltimoAnio([serie(2020, 1, -1), serie(2020, 1, -3)])).toEqual({
      anio: 2021,
      signo: 'negativo',
    });
    expect(signoComunUltimoAnio([serie(2020, 1, 1), serie(2020, 1, -3)])).toBeUndefined();
  });
});

describe('cuotas, rangos y puestos', () => {
  it('cuota de una serie en el último año común', () => {
    const a = serie(2024, 60, 75);
    const b = serie(2024, 40, 25);
    expect(titularCuota(a, [a, b], 'del gasto', 'va a jubilación')).toBe(
      'El 75\u00a0% del gasto va a jubilación en 2025',
    );
  });

  it('rango de una serie', () => {
    expect(titularRango(serie(1982, 2, 1.5, 2.6), un, 'afiliados')).toBe(
      'Entre 1982 y 1984 hay entre 1,5 y 2,6 afiliados',
    );
    expect(titularRango(serie(1982, 2, 2), un, 'afiliados')).toBeUndefined();
  });

  it('puesto entre varios países, y nada si hay empate o son menos de tres', () => {
    const p = (v: number, todos: number[], s?: 'porcentaje') =>
      puestoEntre(v, todos, un, 'países', s);
    expect(p(5, [5, 4, 3])).toBe('la más alta de los tres países');
    expect(p(3, [5, 4, 3])).toBe('la más baja de los tres países');
    expect(p(4, [5, 4, 3, 2])).toBe('la segunda más alta de los cuatro países');
    expect(p(3, [6, 5, 4, 3, 2, 1], 'porcentaje')).toBe(
      'el tercer porcentaje más bajo de los seis países',
    );
    expect(p(1, [2, 1, 3], 'porcentaje')).toBe('el porcentaje más bajo de los tres países');
    expect(p(4, [5, 4, 4.01])).toBeUndefined();
    expect(p(4, [5, 4])).toBeUndefined();
  });

  it('dos series con los mismos años', () => {
    const [a, b] = [
      { nombre: 'los afiliados', puntos: serie(2020, 10, 12) },
      { nombre: 'el resto', puntos: serie(2020, 1, 2) },
    ];
    expect(titularPasan(a, b, un, 'millones')).toBe(
      'Entre 2020 y 2021, los afiliados pasan de 10,0 a 12,0 millones y el resto, de 1,0 a 2,0',
    );
    expect(titularPasan(a, { ...b, puntos: serie(2019, 1, 2) }, un, 'millones')).toBeUndefined();
  });
});

describe('edades, calendarios e índices', () => {
  const frase = (mayor: string, menor: string) => `hay más ${mayor} que ${menor}`;

  it('edad desde la que un sexo supera al otro hasta el final', () => {
    expect(titularEdadYSexo([5, 5, 3], [1, 2, 4], [60, 65, 70], frase)).toBe(
      'A partir de los 70 años, hay más mujeres que hombres',
    );
    expect(titularEdadYSexo([5, 5, 5], [1, 2, 4], [60, 65, 70], frase)).toBe(
      'En todos los grupos de edad, hay más hombres que mujeres',
    );
    expect(titularEdadYSexo([5, 5], [1, 5], [60, 65], frase)).toBeUndefined();
    expect(titularEdadYSexo([5, 5, 3], [1, 2, 4], [60, 65, 70], frase, { porGrupos: true })).toBe(
      'En todos los grupos de edad desde los 70 años, hay más mujeres que hombres',
    );
  });

  it('parámetro legal en meses, entre el último año con el valor inicial y el primero con el final', () => {
    expect(titularCalendario('La edad', serie(2011, 780, 780, 781, 804, 804))).toBe(
      'La edad sube de 65 a 67 años entre 2012 y 2014',
    );
    expect(titularCalendario('La edad', serie(2011, 780, 770, 804))).toBeUndefined();
    expect(titularCalendario('La edad', serie(2011, 780, 780))).toBeUndefined();
  });

  it('dos índices, solo si van en el mismo sentido', () => {
    const a = { nombre: 'las pensiones', segun: 'uno', puntos: serie(2026, 100, 149.5) };
    const b = { nombre: 'los pensionistas', segun: 'otro', puntos: serie(2026, 100, 148.5) };
    expect(titularIndices(a, b)).toBe(
      'Entre 2026 y 2027, las pensiones suben un 49,5\u00a0% según uno y los pensionistas, un 48,5\u00a0% según otro',
    );
    expect(titularIndices(a, { ...b, puntos: serie(2026, 100, 90) })).toBeUndefined();
  });
});

describe('personas mayores y revalorización (fase MT1)', () => {
  it('dos índices reales con la misma base, solo si el primero sube y queda por encima', () => {
    const a = { nombre: 'la pensión media', puntos: serie(2000, 100, 156.6) };
    const b = { nombre: 'el salario medio', puntos: serie(2000, 100, 99.5) };
    expect(titularIndicesReales(a, b)).toBe(
      'Desde 2000, la pensión media sube un 56,6 % por encima de los precios y el salario medio baja un 0,5 %',
    );
    expect(titularIndicesReales(b, a)).toBeUndefined();
    expect(titularIndicesReales(a, { ...b, puntos: serie(2001, 100, 99) })).toBeUndefined();
  });

  it('puesto de un grupo de edad, sin titular si empata', () => {
    expect(
      titularPuestoDelGrupo('la tasa de los mayores', 2025, 16.4, [28.5, 17.3, 16.4], un),
    ).toBe('En 2025, la tasa de los mayores es la más baja de los tres grupos de edad');
    expect(titularPuestoDelGrupo('la tasa', 2025, 16.4, [28.5, 16.4, 16.4], un)).toBeUndefined();
  });

  it('caída por edad, solo si baja en los dos grupos y más en el primero', () => {
    const mas = { nombre: 'de 30 a 44 años', antes: 61.9, despues: 44.9 };
    const menos = { nombre: 'desde los 65', antes: 88.2, despues: 87.6 };
    expect(titularCaidaPorEdad('la vivienda propia', [2005, 2025], mas, menos, un)).toBe(
      'Entre 2005 y 2025, la vivienda propia baja del 61,9 al 44,9 de 30 a 44 años y del 88,2 al 87,6 desde los 65',
    );
    expect(titularCaidaPorEdad('x', [2005, 2025], menos, mas, un)).toBeUndefined();
    expect(
      titularCaidaPorEdad('x', [2005, 2025], mas, { ...menos, despues: 90 }, un),
    ).toBeUndefined();
  });

  it('revalorización: el recuento y el conjunto, solo si las dos partes se cumplen', () => {
    const b = {
      desde: 2011,
      hasta: 2013,
      encima: [2011, 2012],
      debajo: [2013],
      revalorizacion: serie(2010, 100, 101, 102, 103),
      precios: serie(2010, 100, 102, 104, 110),
      diferencia: -0.06,
    };
    expect(titularRevalorizacion(b)).toBe(
      'Desde 2011, la revalorización supera al IPC medio en 2 de los 3 años, pero en el conjunto queda por debajo',
    );
    expect(titularAcumulado(b)).toBe(
      'Entre 2010 y 2013, los precios suben un 10,0 % y la revalorización acumulada, un 3,0 %',
    );
    for (const otro of [{ diferencia: 0.01 }, { encima: [] }, { debajo: [] }])
      expect(titularRevalorizacion({ ...b, ...otro })).toBeUndefined();
    expect(titularAcumulado({ ...b, diferencia: 0.01 })).toBeUndefined();
  });
});
