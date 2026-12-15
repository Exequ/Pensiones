import { describe, expect, it } from 'vitest';
import {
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
