import { describe, expect, it } from 'vitest';
import {
  anioEnMadrid,
  enMilesDeMillones,
  etiquetaInicioDePeriodo,
  etiquetaSelectorPeriodo,
  gastoAcumuladoEnAnio,
  gastoDesdeInicioDeAnio,
  gastoDesdeInicioDePeriodo,
  inicioDeAnio,
  inicioDelAnioEnCurso,
  instantesDelAnio,
  largosDeBarra,
  leerPeriodo,
  segundosDesdeInicioDeAnio,
  eurosPorSegundo,
  etiquetaInicioDeMes,
  gastoDesdeInicioDeMes,
  inicioDeMes,
  inicioDelMesEnCurso,
  inicioDelMesSiguiente,
  partesEnMadrid,
  segundosDelAnio,
  segundosDesdeInicioDeMes,
} from './contador-gasto';

const t = (iso: string): number => Date.parse(iso);

describe('inicio de mes en Madrid', () => {
  it('en invierno las 00:00 de Madrid son las 23:00 UTC del día anterior', () => {
    expect(new Date(inicioDeMes(2026, 12)).toISOString()).toBe('2026-11-30T23:00:00.000Z');
    expect(new Date(inicioDeMes(2027, 1)).toISOString()).toBe('2026-12-31T23:00:00.000Z');
  });

  it('en verano las 00:00 de Madrid son las 22:00 UTC del día anterior', () => {
    expect(new Date(inicioDeMes(2026, 7)).toISOString()).toBe('2026-06-30T22:00:00.000Z');
    expect(new Date(inicioDeMes(2026, 4)).toISOString()).toBe('2026-03-31T22:00:00.000Z');
    expect(new Date(inicioDeMes(2026, 11)).toISOString()).toBe('2026-10-31T23:00:00.000Z');
  });

  it('el mes de un instante se decide con la hora de Madrid, no con la de UTC', () => {
    // 23:30 UTC del 30 de noviembre ya es 00:30 del 1 de diciembre en Madrid.
    const p = partesEnMadrid(t('2026-11-30T23:30:00Z'));
    expect([p.anio, p.mes, p.dia, p.hora, p.minuto]).toEqual([2026, 12, 1, 0, 30]);
    expect(inicioDelMesEnCurso(t('2026-11-30T23:30:00Z'))).toBe(inicioDeMes(2026, 12));
    // 22:30 UTC del 30 de noviembre sigue siendo noviembre.
    expect(inicioDelMesEnCurso(t('2026-11-30T22:30:00Z'))).toBe(inicioDeMes(2026, 11));
  });

  it('rechaza un mes que no existe', () => {
    expect(() => inicioDeMes(2026, 13)).toThrow(RangeError);
    expect(() => inicioDeMes(2026, 0)).toThrow(RangeError);
  });

  it('el mes siguiente de diciembre es enero del año siguiente', () => {
    expect(inicioDelMesSiguiente(t('2026-12-15T12:00:00Z'))).toBe(inicioDeMes(2027, 1));
    expect(inicioDelMesSiguiente(t('2026-03-10T12:00:00Z'))).toBe(inicioDeMes(2026, 4));
  });
});

describe('segundos del año', () => {
  it('un año normal tiene 365 días y uno bisiesto 366, con los dos cambios de hora dentro', () => {
    expect(segundosDelAnio(2026)).toBe(365 * 86_400);
    expect(segundosDelAnio(2024)).toBe(366 * 86_400);
    expect(segundosDelAnio(2100)).toBe(365 * 86_400);
    expect(segundosDelAnio(2000)).toBe(366 * 86_400);
  });
});

describe('segundos desde el inicio del mes', () => {
  it('vale cero en el primer instante del mes', () => {
    expect(segundosDesdeInicioDeMes(t('2026-11-30T23:00:00Z'))).toBe(0);
  });

  it('un segundo antes del cambio de mes todavía cuenta el mes anterior entero menos un segundo', () => {
    // Noviembre de 2026 (31 días con cambio de hora en octubre, no en noviembre): 30 días.
    expect(segundosDesdeInicioDeMes(t('2026-11-30T22:59:59Z'))).toBe(30 * 86_400 - 1);
    // Diciembre de 2026: 31 días; su último segundo es el 31 a las 23:59:59 de Madrid.
    expect(segundosDesdeInicioDeMes(t('2026-12-31T22:59:59Z'))).toBe(31 * 86_400 - 1);
  });

  it('el mes del cambio de hora de marzo tiene una hora menos', () => {
    // El cambio fue el 29 de marzo de 2026 (las 02:00 pasan a las 03:00).
    const fin = inicioDelMesSiguiente(t('2026-03-15T12:00:00Z'));
    expect(segundosDesdeInicioDeMes(fin - 1000)).toBe(31 * 86_400 - 3600 - 1);
  });

  it('el mes del cambio de hora de octubre tiene una hora más', () => {
    // El cambio fue el 25 de octubre de 2026 (las 03:00 pasan a las 02:00).
    const fin = inicioDelMesSiguiente(t('2026-10-15T12:00:00Z'));
    expect(segundosDesdeInicioDeMes(fin - 1000)).toBe(31 * 86_400 + 3600 - 1);
  });

  it('febrero de un año bisiesto tiene 29 días', () => {
    const fin = inicioDelMesSiguiente(t('2028-02-10T12:00:00Z'));
    expect(segundosDesdeInicioDeMes(fin - 1000)).toBe(29 * 86_400 - 1);
    const finNormal = inicioDelMesSiguiente(t('2027-02-10T12:00:00Z'));
    expect(segundosDesdeInicioDeMes(finNormal - 1000)).toBe(28 * 86_400 - 1);
  });

  it('el cambio de hora se cuenta con segundos reales: el tramo duplicado de octubre suma dos horas', () => {
    // 00:30 de Madrid del 25 de octubre y 03:30 del mismo día (ya en horario de invierno).
    const antes = segundosDesdeInicioDeMes(t('2026-10-24T22:30:00Z'));
    const despues = segundosDesdeInicioDeMes(t('2026-10-25T02:30:00Z'));
    expect(despues - antes).toBe(4 * 3600);
  });
});

describe('ritmo y gasto acumulado', () => {
  it('euros por segundo = gasto anual entre los segundos del año del dato', () => {
    expect(eurosPorSegundo(365 * 86_400, 2026)).toBeCloseTo(1_000_000, 6);
    // Un gasto igual en un año bisiesto da un ritmo menor, porque el año tiene más segundos.
    expect(eurosPorSegundo(366 * 86_400, 2024)).toBeCloseTo(1_000_000, 6);
    expect(eurosPorSegundo(365 * 86_400, 2024)).toBeLessThan(1_000_000);
  });

  it('rechaza un gasto negativo o no finito', () => {
    expect(() => eurosPorSegundo(-1, 2026)).toThrow(RangeError);
    expect(() => eurosPorSegundo(Number.NaN, 2026)).toThrow(RangeError);
  });

  it('es cero al inicio del mes y crece en proporción a los segundos transcurridos', () => {
    const inicio = inicioDeMes(2026, 12);
    const gasto = 365 * 86_400; // un millón de euros por segundo en 2026
    expect(gastoDesdeInicioDeMes(gasto, 2026, inicio)).toBe(0);
    expect(gastoDesdeInicioDeMes(gasto, 2026, inicio + 1000)).toBeCloseTo(1_000_000, 4);
    expect(gastoDesdeInicioDeMes(gasto, 2026, inicio + 60_000)).toBeCloseTo(60_000_000, 3);
  });

  it('el último segundo del mes acumula todos los del mes menos uno, y a las 00:00 del siguiente vuelve a cero', () => {
    const gasto = 365 * 86_400;
    const fin = inicioDelMesSiguiente(t('2026-12-15T12:00:00Z'));
    expect(gastoDesdeInicioDeMes(gasto, 2026, fin - 1000)).toBeCloseTo(
      (31 * 86_400 - 1) * 1_000_000,
      0,
    );
    expect(gastoDesdeInicioDeMes(gasto, 2026, fin)).toBe(0);
  });

  it('un mes de 31 días lleva al final la fracción 31/365 del gasto anual cuando el año del dato es normal', () => {
    const gasto = 218_157.37;
    const fin = inicioDelMesSiguiente(t('2026-12-15T12:00:00Z'));
    const total =
      gastoDesdeInicioDeMes(gasto, 2026, fin - 1) + eurosPorSegundo(gasto, 2026) * 0.001;
    expect(total / (gasto * 1_000_000)).toBeCloseTo(31 / 365, 9);
  });
});

describe('rótulo del inicio del mes', () => {
  it('escribe el día 1 y el mes en español con la hora de Madrid', () => {
    expect(etiquetaInicioDeMes(t('2026-12-15T14:15:00Z'))).toBe('1 de diciembre');
    expect(etiquetaInicioDeMes(t('2026-11-30T23:30:00Z'))).toBe('1 de diciembre');
    expect(etiquetaInicioDeMes(t('2026-11-30T22:30:00Z'))).toBe('1 de noviembre');
  });
});

describe('periodo «año» (fase RCG3)', () => {
  const unMillonPorSegundo2026 = 365 * 86_400;

  it('el año se cuenta desde las 00:00 del 1 de enero en Madrid, no en UTC', () => {
    // 23:30 UTC del 31 de diciembre ya es 00:30 del 1 de enero en Madrid.
    expect(anioEnMadrid(t('2026-12-31T23:30:00Z'))).toBe(2027);
    expect(anioEnMadrid(t('2026-12-31T22:30:00Z'))).toBe(2026);
    expect(inicioDelAnioEnCurso(t('2026-12-31T23:30:00Z'))).toBe(inicioDeAnio(2027));
    expect(new Date(inicioDeAnio(2026)).toISOString()).toBe('2025-12-31T23:00:00.000Z');
  });

  it('vale cero en el primer instante del año y crece un euro-ritmo por segundo', () => {
    const inicio = inicioDeAnio(2026);
    expect(gastoDesdeInicioDeAnio(unMillonPorSegundo2026, 2026, inicio)).toBe(0);
    expect(gastoDesdeInicioDeAnio(unMillonPorSegundo2026, 2026, inicio + 1000)).toBeCloseTo(
      1_000_000,
      4,
    );
  });

  it('el último segundo del año acumula los del año menos uno y a las 00:00 del 1 de enero vuelve a cero', () => {
    const fin = inicioDeAnio(2027);
    expect(segundosDesdeInicioDeAnio(fin - 1000)).toBe(365 * 86_400 - 1);
    expect(gastoDesdeInicioDeAnio(unMillonPorSegundo2026, 2026, fin)).toBe(0);
  });

  it('en un año bisiesto el último segundo del año acumula 366 días', () => {
    const finDeBisiesto = inicioDeAnio(2029) - 1000;
    // 2028 (bisiesto) termina a las 00:00 del 1 de enero de 2029.
    expect(inicioDeAnio(2029) - inicioDeAnio(2028)).toBe(366 * 86_400_000);
    expect(segundosDesdeInicioDeAnio(finDeBisiesto)).toBe(366 * 86_400 - 1);
  });

  it('el cambio de hora de marzo resta una hora y el de octubre la suma, con segundos reales', () => {
    // 1 de abril de 2026 a las 00:00 de Madrid: han pasado 90 días menos una hora.
    expect(segundosDesdeInicioDeAnio(inicioDeMes(2026, 4))).toBe((31 + 28 + 31) * 86_400 - 3600);
    // 1 de noviembre de 2026 a las 00:00: 304 días de calendario; la hora de menos de marzo y la de más
    // de octubre se compensan.
    expect(segundosDesdeInicioDeAnio(inicioDeMes(2026, 11))).toBe(304 * 86_400);
  });

  it('con el periodo «año» y con el periodo «mes» el valor es el de su función', () => {
    const ahora = t('2026-12-15T14:15:00Z');
    expect(gastoDesdeInicioDePeriodo('anio', 1000, 2025, ahora)).toBe(
      gastoDesdeInicioDeAnio(1000, 2025, ahora),
    );
    expect(gastoDesdeInicioDePeriodo('mes', 1000, 2025, ahora)).toBe(
      gastoDesdeInicioDeMes(1000, 2025, ahora),
    );
    // A mitad de diciembre el acumulado del año es mucho mayor que el del mes.
    expect(gastoDesdeInicioDePeriodo('anio', 1000, 2025, ahora)).toBeGreaterThan(
      10 * gastoDesdeInicioDePeriodo('mes', 1000, 2025, ahora),
    );
  });

  it('rotula el inicio del periodo con la hora de Madrid', () => {
    const ahora = t('2026-12-15T14:15:00Z');
    expect(etiquetaInicioDePeriodo('anio', ahora)).toBe('1 de enero');
    expect(etiquetaInicioDePeriodo('mes', ahora)).toBe('1 de diciembre');
    expect(etiquetaInicioDePeriodo('anio', t('2026-12-31T23:30:00Z'))).toBe('1 de enero');
  });

  it('rotula las opciones del selector', () => {
    const ahora = t('2026-12-15T14:15:00Z');
    expect(etiquetaSelectorPeriodo('anio', ahora)).toBe('Desde el 1 de enero');
    expect(etiquetaSelectorPeriodo('mes', ahora)).toBe('Desde el 1 del mes');
  });

  it('lee el periodo de la dirección: lo desconocido o ausente es «año»', () => {
    expect(leerPeriodo('mes')).toBe('mes');
    expect(leerPeriodo('anio')).toBe('anio');
    expect(leerPeriodo(null)).toBe('anio');
    expect(leerPeriodo('semana')).toBe('anio');
  });
});

describe('gasto acumulado del año para el gráfico (fase RCG3)', () => {
  it('da 13 instantes: el día 1 de cada mes y el 1 de enero siguiente', () => {
    const instantes = instantesDelAnio(2026);
    expect(instantes).toHaveLength(13);
    expect(instantes[0]).toBe(inicioDeAnio(2026));
    expect(instantes[12]).toBe(inicioDeAnio(2027));
    expect([...instantes].sort((a, b) => a - b)).toEqual(instantes);
  });

  it('es lineal, vale cero al empezar y suma el gasto del año completo al acabar', () => {
    const partidas = [
      { gastoAnualMillones: 100, anioDato: 2026 },
      { gastoAnualMillones: 50, anioDato: 2026 },
    ];
    expect(gastoAcumuladoEnAnio(partidas, 2026, inicioDeAnio(2026))).toBe(0);
    expect(gastoAcumuladoEnAnio(partidas, 2026, inicioDeAnio(2027))).toBeCloseTo(150e6, 3);
    const mitad = (inicioDeAnio(2026) + inicioDeAnio(2027)) / 2;
    expect(gastoAcumuladoEnAnio(partidas, 2026, mitad)).toBeCloseTo(75e6, 3);
  });

  it('coincide con el contador del periodo «año» en cualquier instante del año', () => {
    const ahora = t('2026-12-15T14:15:00Z');
    const p = { gastoAnualMillones: 218_157.37, anioDato: 2025 };
    expect(gastoAcumuladoEnAnio([p], 2026, ahora)).toBeCloseTo(
      gastoDesdeInicioDeAnio(p.gastoAnualMillones, p.anioDato, ahora),
      3,
    );
  });

  it('con el ritmo de un año bisiesto, el año normal acumula menos que el gasto anual', () => {
    const p = { gastoAnualMillones: 366, anioDato: 2024 };
    // Ritmo de 2024 (366 días) durante 365 días de 2026.
    expect(gastoAcumuladoEnAnio([p], 2026, inicioDeAnio(2027))).toBeCloseTo((365 / 366) * 366e6, 3);
  });

  it('convierte euros en miles de millones de euros', () => {
    expect(enMilesDeMillones(218_157_370_000)).toBeCloseTo(218.15737, 9);
  });
});

describe('largo de las barras (fase UX4)', () => {
  it('es el tanto por ciento de la partida mayor, en el mismo orden', () => {
    expect(largosDeBarra([200, 50, 100])).toEqual([100, 25, 50]);
  });

  it('es la misma proporción que la de lo acumulado en cualquier instante', () => {
    const a = { gastoAnualMillones: 218_157.37, anioDato: 2025 };
    const b = { gastoAnualMillones: 102_942, anioDato: 2024 };
    const ahora = t('2026-05-03T09:00:00Z');
    const [, largo] = largosDeBarra(
      [a, b].map((p) => eurosPorSegundo(p.gastoAnualMillones, p.anioDato)),
    );
    const acumulado = [a, b].map((p) =>
      gastoDesdeInicioDeAnio(p.gastoAnualMillones, p.anioDato, ahora),
    );
    expect(largo).toBeCloseTo((acumulado[1]! / acumulado[0]!) * 100, 9);
  });

  it('rechaza una lista sin ningún ritmo positivo o con uno negativo', () => {
    expect(() => largosDeBarra([0, 0])).toThrow(RangeError);
    expect(() => largosDeBarra([1, -1])).toThrow(RangeError);
  });
});
