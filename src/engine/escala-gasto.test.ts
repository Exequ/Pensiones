import { describe, expect, it } from 'vitest';
import {
  descomponerMinutos,
  diasDelAnio,
  equivalenteEnTiempo,
  esBisiesto,
  saldoSobreIngresos,
  type ResultadoEscala,
} from './escala-gasto';

/** Casos de oro con cifras inventadas para la prueba y resultado calculado a mano. */
function convertible(r: ResultadoEscala) {
  if (!r.convertible) throw new Error(`No convertible: ${r.motivo}`);
  return r;
}

describe('calendario', () => {
  it('reconoce los años bisiestos por la regla gregoriana', () => {
    expect([2024, 2000, 2400].every(esBisiesto)).toBe(true);
    expect([2023, 1900, 2100].some(esBisiesto)).toBe(false);
  });
  it('un año tiene 365 o 366 días', () => {
    expect(diasDelAnio(2023)).toBe(365);
    expect(diasDelAnio(2024)).toBe(366);
  });
  it('rechaza un año no entero', () => {
    expect(() => diasDelAnio(2024.5)).toThrow(RangeError);
  });
});

describe('descomposición en días, horas y minutos', () => {
  it('un día son 1.440 minutos y una hora, 60', () => {
    expect(descomponerMinutos(0)).toEqual({ dias: 0, horas: 0, minutos: 0 });
    expect(descomponerMinutos(59)).toEqual({ dias: 0, horas: 0, minutos: 59 });
    expect(descomponerMinutos(60)).toEqual({ dias: 0, horas: 1, minutos: 0 });
    expect(descomponerMinutos(1439)).toEqual({ dias: 0, horas: 23, minutos: 59 });
    expect(descomponerMinutos(1440)).toEqual({ dias: 1, horas: 0, minutos: 0 });
    // 3 días (4.320) + 5 horas (300) + 7 minutos
    expect(descomponerMinutos(4320 + 300 + 7)).toEqual({ dias: 3, horas: 5, minutos: 7 });
  });
  it('rechaza minutos negativos o no enteros', () => {
    expect(() => descomponerMinutos(-1)).toThrow(RangeError);
    expect(() => descomponerMinutos(1.5)).toThrow(RangeError);
  });
});

describe('equivalente en tiempo: casos de oro', () => {
  it('año de 365 días: el gasto diario es el gasto anual entre 365', () => {
    // Pensiones: 36.500 (100 por día). Concepto: 250 → 2,5 días = 2 días y 12 horas.
    const r = convertible(
      equivalenteEnTiempo({
        gasto: 250,
        anioGasto: 2023,
        gastoPensiones: 36_500,
        anioPensiones: 2023,
      }),
    );
    expect(r.diasDelAnio).toBe(365);
    expect(r.diasExactos).toBe(2.5);
    expect(r.minutosTotales).toBe(3600);
    expect(r.tiempo).toEqual({ dias: 2, horas: 12, minutos: 0 });
  });

  it('año bisiesto: el mismo gasto en pensiones se reparte en 366 días', () => {
    // Pensiones: 36.600 (100 por día). Concepto: 250 → 2,5 días. Mismo importe, mismo resultado
    // porque aquí el gasto por día es el mismo; con el gasto en pensiones de 36.500 en un año
    // bisiesto, el día vale 36.500/366 y el tiempo es mayor.
    const igual = convertible(
      equivalenteEnTiempo({
        gasto: 250,
        anioGasto: 2024,
        gastoPensiones: 36_600,
        anioPensiones: 2024,
      }),
    );
    expect(igual.diasDelAnio).toBe(366);
    expect(igual.tiempo).toEqual({ dias: 2, horas: 12, minutos: 0 });

    // 36.500 en 366 días: 100 × 366 / 365 por día. 365 de gasto = 366 días exactos del año.
    const entero = convertible(
      equivalenteEnTiempo({
        gasto: 36_500,
        anioGasto: 2024,
        gastoPensiones: 36_500,
        anioPensiones: 2024,
      }),
    );
    expect(entero.diasExactos).toBe(366);
    expect(entero.tiempo).toEqual({ dias: 366, horas: 0, minutos: 0 });
    const noBisiesto = convertible(
      equivalenteEnTiempo({
        gasto: 36_500,
        anioGasto: 2023,
        gastoPensiones: 36_500,
        anioPensiones: 2023,
      }),
    );
    expect(noBisiesto.tiempo).toEqual({ dias: 365, horas: 0, minutos: 0 });
  });

  it('descompone en horas y minutos', () => {
    // Pensiones: 365 (1 por día). Concepto: 1,25 → 1 día, 6 horas.
    const a = convertible(
      equivalenteEnTiempo({
        gasto: 1.25,
        anioGasto: 2023,
        gastoPensiones: 365,
        anioPensiones: 2023,
      }),
    );
    expect(a.tiempo).toEqual({ dias: 1, horas: 6, minutos: 0 });
    // Concepto: 0,5 → 12 horas. 0,25 → 6 horas. 1/1440 → 1 minuto.
    expect(
      convertible(
        equivalenteEnTiempo({
          gasto: 0.5,
          anioGasto: 2023,
          gastoPensiones: 365,
          anioPensiones: 2023,
        }),
      ).tiempo,
    ).toEqual({ dias: 0, horas: 12, minutos: 0 });
    expect(
      convertible(
        equivalenteEnTiempo({
          gasto: 1 / 1440,
          anioGasto: 2023,
          gastoPensiones: 365,
          anioPensiones: 2023,
        }),
      ).tiempo,
    ).toEqual({ dias: 0, horas: 0, minutos: 1 });
  });

  it('redondea al minuto más próximo, con las mitades hacia arriba', () => {
    // Pensiones 1.440 × 365 = 525.600: un minuto de gasto son 1 unidad exacta.
    const p = 525_600;
    const en = (gasto: number) =>
      convertible(
        equivalenteEnTiempo({ gasto, anioGasto: 2023, gastoPensiones: p, anioPensiones: 2023 }),
      );
    expect(en(0.4).minutosTotales).toBe(0);
    expect(en(0.5).minutosTotales).toBe(1);
    expect(en(1.49).minutosTotales).toBe(1);
    expect(en(1.5).minutosTotales).toBe(2);
    // 1.440 unidades son 1.440 minutos: un día exacto.
    expect(en(1440).tiempo).toEqual({ dias: 1, horas: 0, minutos: 0 });
  });

  it('un gasto mayor que el de pensiones da más días que los del año', () => {
    // Concepto = 3 veces las pensiones, en un año de 365 días → 1.095 días.
    const r = convertible(
      equivalenteEnTiempo({
        gasto: 300,
        anioGasto: 2023,
        gastoPensiones: 100,
        anioPensiones: 2023,
      }),
    );
    expect(r.tiempo).toEqual({ dias: 1095, horas: 0, minutos: 0 });
  });
});

describe('equivalente en tiempo: casos límite', () => {
  it('un gasto cero es convertible y da cero', () => {
    const r = convertible(
      equivalenteEnTiempo({ gasto: 0, anioGasto: 2023, gastoPensiones: 100, anioPensiones: 2023 }),
    );
    expect(r.minutosTotales).toBe(0);
    expect(r.tiempo).toEqual({ dias: 0, horas: 0, minutos: 0 });
  });

  it('años distintos: no convertible, sin interpolar', () => {
    expect(
      equivalenteEnTiempo({ gasto: 10, anioGasto: 2022, gastoPensiones: 100, anioPensiones: 2023 }),
    ).toEqual({ convertible: false, motivo: 'anios-distintos' });
  });

  it('año sin dato del concepto o de las pensiones: no convertible', () => {
    expect(
      equivalenteEnTiempo({
        gasto: undefined,
        anioGasto: 2023,
        gastoPensiones: 100,
        anioPensiones: 2023,
      }),
    ).toEqual({ convertible: false, motivo: 'sin-dato-del-concepto' });
    expect(
      equivalenteEnTiempo({
        gasto: 10,
        anioGasto: 2023,
        gastoPensiones: null,
        anioPensiones: 2023,
      }),
    ).toEqual({ convertible: false, motivo: 'sin-dato-de-pensiones' });
  });

  it('gasto en pensiones nulo o negativo: no convertible (cociente no definido)', () => {
    for (const p of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        equivalenteEnTiempo({ gasto: 10, anioGasto: 2023, gastoPensiones: p, anioPensiones: 2023 }),
      ).toEqual({ convertible: false, motivo: 'pensiones-no-positivas' });
    }
  });

  it('gasto negativo o no finito: no convertible', () => {
    for (const g of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        equivalenteEnTiempo({
          gasto: g,
          anioGasto: 2023,
          gastoPensiones: 100,
          anioPensiones: 2023,
        }),
      ).toEqual({ convertible: false, motivo: 'gasto-no-valido' });
    }
  });

  it('año no entero: no convertible', () => {
    expect(
      equivalenteEnTiempo({
        gasto: 1,
        anioGasto: 2023.5,
        gastoPensiones: 100,
        anioPensiones: 2023.5,
      }),
    ).toEqual({ convertible: false, motivo: 'anio-no-valido' });
  });
});

describe('saldo sobre los ingresos por un impuesto', () => {
  const base = {
    saldo: -50,
    anioSaldo: 2020,
    criterioSaldo: 'sec',
    ingresos: 200,
    anioIngresos: 2020,
    criterioIngresos: 'sec',
  } as const;

  it('divide el saldo entre los ingresos del mismo año y criterio, con signo', () => {
    // −50 ÷ 200 = −0,25
    expect(saldoSobreIngresos(base)).toEqual({ convertible: true, fraccion: -0.25 });
    expect(saldoSobreIngresos({ ...base, saldo: 50 })).toEqual({
      convertible: true,
      fraccion: 0.25,
    });
    expect(saldoSobreIngresos({ ...base, saldo: 0 })).toEqual({ convertible: true, fraccion: 0 });
  });

  it('años distintos o criterios distintos: no convertible', () => {
    expect(saldoSobreIngresos({ ...base, anioIngresos: 2019 })).toEqual({
      convertible: false,
      motivo: 'anios-distintos',
    });
    expect(saldoSobreIngresos({ ...base, criterioSaldo: 'presupuestario' })).toEqual({
      convertible: false,
      motivo: 'criterios-distintos',
    });
    expect(saldoSobreIngresos({ ...base, criterioIngresos: 'caja' })).toEqual({
      convertible: false,
      motivo: 'criterios-distintos',
    });
  });

  it('sin dato o ingresos nulos o negativos: no convertible', () => {
    expect(saldoSobreIngresos({ ...base, saldo: undefined })).toEqual({
      convertible: false,
      motivo: 'sin-dato-del-saldo',
    });
    expect(saldoSobreIngresos({ ...base, ingresos: null })).toEqual({
      convertible: false,
      motivo: 'sin-dato-de-ingresos',
    });
    for (const ingresos of [0, -1, Number.NaN]) {
      expect(saldoSobreIngresos({ ...base, ingresos })).toEqual({
        convertible: false,
        motivo: 'ingresos-no-positivos',
      });
    }
    expect(saldoSobreIngresos({ ...base, saldo: Number.NaN })).toEqual({
      convertible: false,
      motivo: 'saldo-no-valido',
    });
  });
});
