import { describe, expect, it } from 'vitest';
import {
  aniosSinDisposiciones,
  brechaContributiva,
  cotizacionesFrenteAGasto,
  pesoMeiEnDotaciones,
  prestamosDevueltos,
  ratioNecesaria,
  saldoSinTransferencias,
  ultimoAnioComun,
  coberturaRestoBrecha,
  repartoGastoPensiones,
  transferenciasFrenteABrecha,
  ultimoAnioConDisposicion,
} from './financiacion-calculos';

describe('pesoMeiEnDotaciones', () => {
  const filas = [
    { anio: 2021, dotaciones: 0, dotacionesMei: 0 },
    { anio: 2022, dotaciones: 0, dotacionesMei: 0 },
    { anio: 2023, dotaciones: 200, dotacionesMei: 100 },
    { anio: 2024, dotaciones: 300, dotacionesMei: 300 },
    { anio: 2025, dotaciones: null, dotacionesMei: null },
  ];
  it('empieza en el primer año con dotación del MEI y suma el periodo', () => {
    const r = pesoMeiEnDotaciones(filas);
    expect(r.desde).toBe(2023);
    expect(r.hasta).toBe(2024);
    expect(r.anios.map((a) => a.peso)).toEqual([0.5, 1]);
    expect(r.mei).toBe(400);
    expect(r.dotaciones).toBe(500);
    expect(r.peso).toBeCloseTo(0.8, 12);
  });
  it('falla si no hay MEI', () => {
    expect(() => pesoMeiEnDotaciones([{ anio: 2020, dotaciones: 1, dotacionesMei: 0 }])).toThrow();
  });
});

describe('disposiciones del Fondo', () => {
  const filas = [
    { anio: 2018, disposiciones: -3 },
    { anio: 2019, disposiciones: -2 },
    { anio: 2020, disposiciones: 0 },
    { anio: 2021, disposiciones: 0 },
    { anio: 2022, disposiciones: null },
  ];
  it('lista los años sin disposición y no cuenta los años sin dato', () => {
    expect(aniosSinDisposiciones(filas, 2018, 2022)).toEqual([2020, 2021]);
    expect(ultimoAnioConDisposicion(filas)).toBe(2019);
    expect(ultimoAnioConDisposicion([{ anio: 2020, disposiciones: 0 }])).toBeNull();
  });
});

describe('cotizacionesFrenteAGasto', () => {
  it('resta el gasto de las cotizaciones y divide por el PIB del año', () => {
    const r = cotizacionesFrenteAGasto(
      [{ anio: 2025, valor: 90 }],
      [{ anio: 2025, valor: 100 }],
      [{ anio: 2025, valor: 1000 }],
      2025,
    );
    expect(r.diferencia).toBe(-10);
    expect(r.diferenciaPib).toBeCloseTo(-0.01, 12);
    expect(r.cobertura).toBeCloseTo(0.9, 12);
  });
  it('sin PIB del año, la proporción es nula; sin gasto, falla', () => {
    expect(
      cotizacionesFrenteAGasto([{ anio: 1, valor: 1 }], [{ anio: 1, valor: 1 }], [], 1)
        .diferenciaPib,
    ).toBeNull();
    expect(() => cotizacionesFrenteAGasto([{ anio: 1, valor: 1 }], [], [], 1)).toThrow();
  });
  it('último año común a varias series', () => {
    expect(
      ultimoAnioComun(
        [
          { anio: 1, valor: 0 },
          { anio: 2, valor: 0 },
        ],
        [{ anio: 1, valor: 0 }],
      ),
    ).toBe(1);
    expect(ultimoAnioComun([{ anio: 1, valor: 0 }], [{ anio: 2, valor: 0 }])).toBeNull();
  });
});

describe('ratioNecesaria', () => {
  it('afiliados necesarios = gasto / cotización media; ratio = necesarios / pensionistas', () => {
    // 20 millones de afiliados cotizan 160.000 M€ (8.000 € cada uno); el gasto es 200.000 M€:
    // hacen falta 25 millones de afiliados, 2,5 por cada uno de los 10 millones de pensionistas.
    const r = ratioNecesaria({
      anio: 2025,
      cotizaciones: 160_000,
      gasto: 200_000,
      afiliadosMedios: 20_000_000,
      pensionistas: 10_000_000,
    });
    expect(r.cotizacionPorAfiliado).toBeCloseTo(8000, 9);
    expect(r.afiliadosNecesarios).toBeCloseTo(25_000_000, 3);
    expect(r.necesaria).toBeCloseTo(2.5, 12);
    // La existente usa los mismos afiliados: su cociente con la necesaria es lo que cubren las cotizaciones.
    expect(r.existente / r.necesaria).toBeCloseTo(160_000 / 200_000, 12);
  });
  it('rechaza denominadores nulos', () => {
    expect(() =>
      ratioNecesaria({ anio: 1, cotizaciones: 0, gasto: 1, afiliadosMedios: 1, pensionistas: 1 }),
    ).toThrow();
  });
});

describe('préstamos y saldo', () => {
  it('lo devuelto es lo concedido menos el saldo', () => {
    expect(prestamosDevueltos([10.1, 20.2], 30.3)).toBe(0);
    expect(prestamosDevueltos([10, 20], 25)).toBe(5);
  });
  it('el saldo sin transferencias resta las transferencias de cada año', () => {
    expect(
      saldoSinTransferencias(
        [
          { anio: 1, valor: -5 },
          { anio: 2, valor: 1 },
        ],
        [{ anio: 1, valor: 10 }],
      ),
    ).toEqual([{ anio: 1, valor: -15 }]);
  });
});

describe('brechaContributiva', () => {
  const entrada = {
    anio: 2025,
    cotizacionesSeguridadSocial: 1000,
    mei: 30,
    ceseActividadCotizaciones: 5,
    cuotaDerechosPasivos: 10,
    pensionesSeguridadSocial: 900,
    pensionesClasesPasivas: 150,
    incapacidadTemporal: 100,
    subsidiosYOtras: 140,
    ceseActividadGasto: 2,
    pib: 10000,
  };
  it('resta MEI y cese de las cotizaciones y cese e incapacidad temporal del resto', () => {
    const r = brechaContributiva(entrada);
    expect(r.cotizacionesConDerecho).toBe(965);
    expect(r.ingresos).toBe(975);
    expect(r.restoPrestaciones).toBe(38);
    expect(r.gasto).toBe(900 + 150 + 100 + 38);
    expect(r.brecha).toBe(1188 - 975);
    expect(r.brechaPib).toBeCloseTo(213 / 10000, 12);
    expect(r.cobertura).toBeCloseTo(975 / 1188, 12);
  });
  it('la brecha es la suma de la parte de la Seguridad Social y la de Clases Pasivas', () => {
    const r = brechaContributiva(entrada);
    expect(r.brechaClasesPasivas).toBe(140);
    expect(r.brechaSeguridadSocial).toBe(1038 - 965);
    expect(r.brechaSeguridadSocial + r.brechaClasesPasivas).toBeCloseTo(r.brecha, 12);
  });
  it('falla sin PIB', () => {
    expect(() => brechaContributiva({ ...entrada, pib: 0 })).toThrow();
  });
});

describe('transferenciasFrenteABrecha', () => {
  it('resta el gasto no contributivo de las transferencias y compara con la brecha', () => {
    const r = transferenciasFrenteABrecha(100, 40, 75);
    expect(r.restantes).toBe(60);
    expect(r.brechaTrasTransferencias).toBe(15);
  });
});

describe('coberturaRestoBrecha (fase RM)', () => {
  const base = {
    restoSinCubrir: 100,
    pasivosFinancieros: 90,
    otrosIngresosPropios: 20,
    otrasTransferenciasRecibidas: 30,
    otrasTransferenciasPagadas: 35,
    mei: 40,
    activosFinancierosGasto: 38,
    ceseActividadCotizaciones: 4,
    ceseActividadGasto: 1,
    gastosGestion: 50,
    saldoTotal: -40,
  };
  it('agrupa el resto de ingresos netos y cierra la identidad contable', () => {
    const r = coberturaRestoBrecha(base);
    expect(r.otrosIngresosNetos).toBe(20 + 30 - 35 + 40 - 38 + 4 - 1);
    expect(r.deficitTotal).toBe(40);
    expect(r.descuadre).toBe(90 + 20 + 40 - 50 - 100);
  });
  it('un descuadre distinto de cero delata una partida que falta', () => {
    const r = coberturaRestoBrecha({ ...base, restoSinCubrir: 90 });
    expect(r.descuadre).toBe(10);
  });
});

describe('repartoGastoPensiones (fase RN)', () => {
  const base = {
    anio: 2030,
    pensionesSeguridadSocial: 700,
    complementoMinimos: 40,
    pensionesClasesPasivas: 200,
    pensionesNoContributivas: 60,
  };
  it('suma las cuatro clases y reparte el gasto en fracciones que suman uno', () => {
    const r = repartoGastoPensiones(base);
    expect(r.total).toBe(1000);
    expect(r.partidas.map((p) => p.id)).toEqual([
      'contributivas',
      'complemento-minimos',
      'clases-pasivas',
      'no-contributivas',
    ]);
    expect(r.partidas.reduce((a, p) => a + p.fraccion, 0)).toBeCloseTo(1, 12);
    expect(r.partidas[0]?.fraccion).toBeCloseTo(0.7, 12);
  });
  it('lo sujeto a rentas es el complemento a mínimos más las pensiones no contributivas', () => {
    const r = repartoGastoPensiones(base);
    expect(r.sujetasARentas.importe).toBe(100);
    expect(r.sujetasARentas.fraccion).toBeCloseTo(0.1, 12);
    expect(r.restoDelGasto.importe).toBe(900);
    expect(r.sujetasARentas.fraccion + r.restoDelGasto.fraccion).toBeCloseTo(1, 12);
    expect(r.sujetasARentas.esMayoria).toBe(false);
    expect(
      repartoGastoPensiones({ ...base, pensionesNoContributivas: 900 }).sujetasARentas.esMayoria,
    ).toBe(true);
  });
  it('rechaza importes negativos o un gasto nulo', () => {
    expect(() => repartoGastoPensiones({ ...base, complementoMinimos: -1 })).toThrow();
    expect(() =>
      repartoGastoPensiones({
        anio: 2030,
        pensionesSeguridadSocial: 0,
        complementoMinimos: 0,
        pensionesClasesPasivas: 0,
        pensionesNoContributivas: 0,
      }),
    ).toThrow();
  });
});
