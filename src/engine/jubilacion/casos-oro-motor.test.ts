/**
 * Casos de oro construidos a mano. Cada cuenta se puede repetir con una calculadora a partir del
 * texto de la ley y de los datos citados; el desglose paso a paso está en docs/CASOS_ORO_MOTOR.md.
 *
 * Todos usan bases constantes y sin actualizar (para que la cuenta sea de cabeza), el escenario
 * de IPC del 2 % solo para los años sin dato (2027 en adelante) y la opción de 25 años apagada
 * salvo que se diga lo contrario.
 */
import { describe, expect, it } from 'vitest';
import { PARAMS, calc, contexto, continua, paso, requisito } from './pruebas.ts';

const BASE = { escenario: { ipc: 0.02 }, actualizarBases: false, usarOpcion25Anos: false } as const;
const BR_2030 = (310 * 2500) / 361.67; // 310 mejores bases de 320 meses entre 361,67 (DT 40.ª, 2030)

describe('caso de oro 1 · jubilación ordinaria con carrera completa', () => {
  // Nacida el 1-1-1965, se jubila el 1-1-2030 a los 65 años con 43 años cotizados (516 meses) a 2.500 €/mes.
  const r = calc(
    [continua('1987-01', '2029-12', 2500)],
    '1965-01-01',
    '2030-01-01',
    'ordinaria',
    BASE,
  );
  it('cumple los requisitos y la edad exigida es de 65 años', () => {
    expect(r.cumpleRequisitos).toBe(true);
    expect(requisito(r, 'edad').exigido).toBe(780);
    expect(r.mesesCotizados).toBe(516);
  });
  it('base reguladora: 310 × 2.500 ÷ 361,67; porcentaje 100 %', () => {
    expect(r.baseReguladora).toBeCloseTo(2142.8374, 3);
    expect(r.porcentaje).toBe(100);
  });
  it('pensión: 2.142,84 € por paga y 29.999,72 € al año (14 pagas)', () => {
    expect(r.pensionMensual).toBeCloseTo(BR_2030, 6);
    expect(r.pensionMensual).toBeCloseTo(2142.84, 2);
    expect(r.pensionAnual).toBeCloseTo(29999.72, 2);
    expect(r.estado).toBe('contributiva');
    expect(r.pagas).toBe(14);
  });
});

describe('caso de oro 2 · jubilación anticipada voluntaria (12 meses)', () => {
  // Nacida el 1-1-1966: a 1-1-2030 tiene 64 años; la edad ordinaria (65, con 516 meses proyectados) llega el 1-1-2031.
  const r = calc(
    [continua('1988-01', '2029-12', 2500)],
    '1966-01-01',
    '2030-01-01',
    'anticipada-voluntaria',
    BASE,
  );
  it('cumple: 12 meses de anticipación, 504 meses cotizados (más de 35 años)', () => {
    expect(r.cumpleRequisitos).toBe(true);
    expect(r.mesesCotizados).toBe(504);
  });
  it('coeficiente del cuadro del art. 208.2: tramo de 41 años y 6 meses a menos de 44 y 6, 12 meses → 5,00 %', () => {
    expect(paso(r, 'coeficiente-reductor').valor).toBe(5);
  });
  it('pensión: 2.142,84 × (1 − 0,05) = 2.035,70 € por paga', () => {
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.95, 6);
    expect(r.pensionMensual).toBeCloseTo(2035.7, 1);
    expect(r.pensionAnual).toBeCloseTo(28499.74, 2);
  });
});

describe('caso de oro 3 · jubilación anticipada involuntaria (24 meses)', () => {
  // Nacida el 1-1-1967: 63 años a 1-1-2030. 492 meses cotizados (41 años): tramo de 38 años y 6 meses a menos de 41 y 6.
  const r = calc(
    [continua('1989-01', '2029-12', 2500)],
    '1967-01-01',
    '2030-01-01',
    'anticipada-involuntaria',
    BASE,
  );
  it('cumple con demanda de empleo y causa de cese indicadas', () => {
    const r2 = calc(
      [continua('1989-01', '2029-12', 2500)],
      '1967-01-01',
      '2030-01-01',
      'anticipada-involuntaria',
      { ...BASE, mesesDemandanteEmpleo: 6, ceseCausaTasada: true },
    );
    expect(r2.cumpleRequisitos).toBe(true);
    expect(r2.avisos.some((a) => a.includes('demanda de empleo'))).toBe(false);
    expect(r.cumpleRequisitos).toBe(true);
    expect(r.avisos.some((a) => a.includes('demanda de empleo'))).toBe(true);
  });
  it('coeficiente del art. 207.2: 24 meses, 492 meses cotizados → 14,00 %', () => {
    expect(paso(r, 'coeficiente-reductor').valor).toBe(14);
  });
  it('pensión: 2.142,84 × (1 − 0,14) = 1.842,84 € por paga', () => {
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.86, 6);
    expect(r.pensionMensual).toBeCloseTo(1842.84, 2);
  });
  it('tope por trimestres: 8 trimestres de anticipación reducen el tope un 4 %', () => {
    const tope = paso(r, 'tope-trimestres').valor;
    const maxima2030 = contexto({ escenario: { ipc: 0.02 } }).pensionMaxima(2030).valor;
    expect(Number(tope)).toBeCloseTo(maxima2030 * 0.96, 6);
  });
});

describe('caso de oro 4 · jubilación demorada (dos años)', () => {
  // Nacida el 1-1-1964: 65 años el 1-1-2029 (516 meses cotizados: carrera suficiente). Se jubila el 1-1-2031 con 2 años más cotizados (540 meses).
  const carrera = [continua('1986-01', '2030-12', 2500)];
  const BR_2031 = (312 * 2500) / 364; // 2031: 312 mejores bases de 324 meses entre 364
  it('porcentaje adicional: 4 % × 2 años → 108 %', () => {
    const r = calc(carrera, '1964-01-01', '2031-01-01', 'demorada', BASE);
    expect(r.cumpleRequisitos).toBe(true);
    expect(paso(r, 'demora-porcentaje-adicional').valor).toBe(8);
    expect(r.porcentaje).toBe(108);
    expect(r.baseReguladora).toBeCloseTo(BR_2031, 6);
    expect(r.pensionMensual).toBeCloseTo(BR_2031 * 1.08, 6);
    expect(r.pensionMensual).toBeCloseTo(2314.29, 2);
    expect(r.pensionAnual).toBeCloseTo(32400, 2);
  });
  it('tanto alzado: 800 × (pensión anual / 500)^(1/1,65) por año completo (menos de 44 años y 6 meses al cumplir la edad)', () => {
    const r = calc(carrera, '1964-01-01', '2031-01-01', 'demorada', {
      ...BASE,
      demora: { opcion: 'tanto-alzado' },
    });
    const porAnio = 800 * Math.pow((BR_2031 * 14) / 500, 1 / 1.65);
    expect(porAnio).toBeCloseTo(9566.6, 1);
    expect(r.pagoUnicoDemora).toBeCloseTo(2 * porAnio, 6);
    expect(r.pagoUnicoDemora).toBeCloseTo(19133.19, 2);
    expect(r.pensionMensual).toBeCloseTo(BR_2031, 6);
  });
});

describe('caso de oro 5 · pensión topada', () => {
  // Bases altas (se reducen a la base máxima de cada mes y se actualizan con el IPC): la pensión se limita a la máxima de 2030.
  const r = calc([continua('1988-01', '2029-12', 9000)], '1965-01-01', '2030-01-01', 'ordinaria', {
    escenario: { ipc: 0.02 },
    usarOpcion25Anos: false,
  });
  it('base máxima de 2030: 5.101,20 de 2026 × 1,032 cada año (revalorización 2 % + 1,2 puntos)', () => {
    expect(r.avisos.some((a) => a.includes('base máxima'))).toBe(true);
  });
  it('pensión máxima de 2030: 3.359,60 de 2026 × 1,02115 cada año (2 % + 0,115 puntos) = 3.652,97 €', () => {
    expect(r.estado).toBe('maxima');
    expect(r.baseReguladora).toBeGreaterThan(r.pensionMensual);
    expect(r.pensionMensual).toBeCloseTo(3359.6 * Math.pow(1.02115, 4), 6);
    expect(r.pensionMensual).toBeCloseTo(3652.97, 2);
  });
});

describe('caso de oro 6 · pensión mínima', () => {
  // Bases bajas: la pensión contributiva queda por debajo de la mínima de 2030 y se complementa.
  const r = calc(
    [continua('1988-01', '2029-12', 900)],
    '1965-01-01',
    '2030-01-01',
    'ordinaria',
    BASE,
  );
  it('mínima de 2030 (jubilación a los 65 años, sin cónyuge a cargo): 13.106,80 € de 2026 × 1,02 cada año', () => {
    const minimaAnual = 13106.8 * Math.pow(1.02, 4);
    expect(minimaAnual).toBeCloseTo(14187.22, 2);
    expect(r.estado).toBe('minima');
    expect(r.pensionMensual).toBeCloseTo(minimaAnual / 14, 6);
    expect(r.pensionMensual).toBeCloseTo(1013.37, 2);
  });
  it('la pensión contributiva sin complemento era inferior', () => {
    expect(paso(r, 'pension-contributiva').valor as number).toBeLessThan(r.pensionMensual);
    expect(Number(paso(r, 'complemento-minimos').valor)).toBeGreaterThan(0);
  });
  it('los parámetros usados son los de /data', () => {
    expect(PARAMS.pensionMinima.get('2026-jub65-unipersonal')).toBe(13106.8);
    expect(PARAMS.pensionMaxima.valores.get(2026)).toBe(3359.6);
  });
});

describe('caso de oro 7 · anticipada voluntaria topada con la salvaguarda de la DT 34.ª.1 (lectura A y B)', () => {
  // Nacida el 1-1-1963, se jubila el 1-1-2027 (cumple 65 el 1-1-2028: 12 meses = 4 trimestres) con 42 años cotizados
  // a 20.000 €/mes (la base máxima los limita): el 100 % de la base reguladora supera con mucho la pensión máxima.
  const carrera = [continua('1985-01', '2026-12', 20000)];
  const con = (l: 'A' | 'B') =>
    calc(carrera, '1963-01-01', '2027-01-01', 'anticipada-voluntaria', {
      ...BASE,
      actualizarBases: true, // con las bases actualizadas, la pensión supera con mucho la máxima
      lecturas: { salvaguardaDT34: l },
    });
  it('B: pensión máxima de 2027 × (1 − 3,20 %) (DT 34.ª, 2027, 12 meses, tramo 3)', () => {
    // Máxima de 2027: 3.359,60 × (1 + 0,02 + 0,00115) = 3.359,60 × 1,02115 = 3.430,66; × 0,968 = 3.320,87.
    expect(con('B').pensionMensual).toBeCloseTo(3359.6 * 1.02115 * (1 - 0.032), 6);
    expect(con('B').pensionMensual).toBeCloseTo(3320.87, 2);
  });
  it('A: máxima solo con el IPC (3.175,04 × 1,028 × 1,027 × 1,02) × (1 − 0,50 % × 4 trimestres)', () => {
    // Máxima de 2024 (3.175,04) con la revalorización de 2025 (2,8 %), 2026 (2,7 %) y 2027 (2 %), sin el
    // incremento de la DT 39.ª: 3.175,04 × 1,028 × 1,027 × 1,02 = 3.419,11; × 0,98 = 3.350,73.
    const maximaSoloIPC = 3175.04 * 1.028 * 1.027 * 1.02;
    expect(con('A').pensionMensual).toBeCloseTo(maximaSoloIPC * 0.98, 6);
    expect(con('A').pensionMensual).toBeGreaterThan(con('B').pensionMensual);
  });
});

// Fase RS2: jubilación parcial y demora con pago único. Cuentas en docs/CASOS_ORO_MOTOR.md (casos 8 a 13).
const BR_2031 = (312 * 2500) / 364; // 312 mejores bases de 324 meses entre 364 (DT 40.ª, 2031)
const PAGO_UNICO = (anual: number, numerador: number) =>
  numerador * Math.pow(anual / 500, 1 / 1.65); // art. 210.2.b) y Ley 21/2021, art. 1.Ocho

describe('caso de oro 8 · jubilación parcial sin relevo (art. 215.1)', () => {
  // Nacida el 1-1-1965, a 1-1-2030 tiene 65 años y 516 meses cotizados (a 2.500 €): la edad ordinaria es la de 65 años.
  const carrera = [continua('1987-01', '2029-12', 2500)];
  const con = (reduccion: number) =>
    calc(carrera, '1965-01-01', '2030-01-01', 'parcial', {
      ...BASE,
      parcial: { reduccionJornadaPct: reduccion, conRelevo: false },
    });
  it('cumple y la pensión a jornada completa es la del caso 1: 2.142,84 € por paga', () => {
    const r = con(50);
    expect(r.cumpleRequisitos).toBe(true);
    expect(Number(paso(r, 'parcial-pension-jornada-completa').valor)).toBeCloseTo(BR_2030, 6);
  });
  it('reducción del 50 %: 2.142,84 × 0,50 = 1.071,42 € por paga y 14.999,86 € al año', () => {
    const r = con(50);
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.5, 6);
    expect(r.pensionMensual).toBeCloseTo(1071.42, 2);
    expect(r.pensionAnual).toBeCloseTo(14999.86, 2);
    expect(r.estado).toBe('contributiva');
  });
  it('reducción del 75 %: 2.142,84 × 0,75 = 1.607,13 € por paga', () => {
    expect(con(75).pensionMensual).toBeCloseTo(1607.13, 2);
  });
  it('fuera del margen del 25 al 75 % no cumple el requisito de reducción de jornada', () => {
    expect(requisito(con(24), 'reduccion-jornada').cumple).toBe(false);
    expect(requisito(con(76), 'reduccion-jornada').cumple).toBe(false);
  });
});

describe('caso de oro 9 · jubilación parcial con relevo (art. 215.2)', () => {
  // Nacida el 1-1-1965: a 1-1-2030 tiene 65 años. Carrera de 396 meses (33 años, 1-1997 a 12-2029) a 2.500 €: no llega
  // a los 462 de la carrera larga de 2027, así que la edad ordinaria es la de la DT 7.ª para 2030 (67 años = 804 meses).
  const carrera = [continua('1997-01', '2029-12', 2500)];
  const con = (extra: object = {}) =>
    calc(carrera, '1965-01-01', '2030-01-01', 'parcial', {
      ...BASE,
      parcial: { reduccionJornadaPct: 50, conRelevo: true, antiguedadEmpresaMeses: 72, ...extra },
    });
  it('cumple: 24 meses de anticipación (máximo 36), 396 meses cotizados (33 años) y 72 de antigüedad', () => {
    const r = con();
    expect(r.cumpleRequisitos).toBe(true);
    expect(requisito(r, 'edad').valor).toBe(12); // 36 − 24 meses de margen
    expect(requisito(r, 'cotizacion-efectiva').exigido).toBe(396);
    expect(requisito(r, 'antiguedad-empresa').exigido).toBe(72);
  });
  it('porcentaje: 50 % + 0,19 % × (396 − 180) = 91,04 %, sin coeficiente reductor por edad', () => {
    const r = con();
    expect(r.porcentaje).toBeCloseTo(91.04, 6);
    expect(r.pasos.some((p) => p.id === 'coeficiente-reductor')).toBe(false);
  });
  it('pensión a jornada completa 2.142,84 × 0,9104 = 1.950,84 €; con el 50 %: 975,42 € por paga', () => {
    const r = con();
    expect(Number(paso(r, 'parcial-pension-jornada-completa').valor)).toBeCloseTo(
      BR_2030 * 0.9104,
      6,
    );
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.9104 * 0.5, 6);
    expect(r.pensionMensual).toBeCloseTo(975.42, 2);
  });
  it('con discapacidad igual o superior al 33 % bastan 25 años (300 meses) cotizados', () => {
    expect(requisito(con({ discapacidad33: true }), 'cotizacion-efectiva').exigido).toBe(300);
  });
});

describe('caso de oro 10 · jubilación parcial con relevo y más de dos años de anticipación (art. 215.2.c)', () => {
  // Nacida el 1-1-1966: a 1-1-2030 tiene 64 años; con 396 meses cotizados la edad ordinaria es de 67 años (804 meses):
  // 36 meses de anticipación, más de dos años, así que la reducción del primer año debe estar entre el 20 y el 33 %.
  const carrera = [continua('1997-01', '2029-12', 2500)];
  const con = (reduccion: number, tramoPrimerAnio?: boolean) =>
    calc(carrera, '1966-01-01', '2030-01-01', 'parcial', {
      ...BASE,
      parcial: {
        reduccionJornadaPct: reduccion,
        conRelevo: true,
        antiguedadEmpresaMeses: 72,
        ...(tramoPrimerAnio === undefined ? {} : { tramoPrimerAnio }),
      },
    });
  it('reducción del 30 % el primer año: cumple y la pensión es 1.950,84 × 0,30 = 585,25 €', () => {
    const r = con(30, true);
    expect(r.cumpleRequisitos).toBe(true);
    expect(requisito(r, 'reduccion-jornada').exigido).toBe(20);
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.9104 * 0.3, 6);
    expect(r.pensionMensual).toBeCloseTo(585.25, 2);
  });
  it('reducción del 50 % el primer año: no cumple el margen del 20 al 33 %', () => {
    const r = con(50, true);
    expect(requisito(r, 'reduccion-jornada').cumple).toBe(false);
    expect(requisito(r, 'reduccion-jornada').articulo).toBe('art. 215.2.c) TRLGSS');
    expect(r.cumpleRequisitos).toBe(false);
  });
  it('sin indicar que es la del primer año, rige el margen general (el resultado anterior no cambia)', () => {
    expect(requisito(con(50), 'reduccion-jornada').cumple).toBe(true);
    expect(requisito(con(50), 'reduccion-jornada').articulo).toBe('art. 215.1 TRLGSS');
  });
});

describe('caso de oro 11 · demora con cantidad a tanto alzado, 44 años y 6 meses cotizados y un semestre (art. 210.2.b)', () => {
  // Nacida el 1-1-1964: cumple 65 años el 1-1-2029 con 534 meses cotizados (7-1984 a 12-2028 = 44 años y 6 meses): rige
  // la cifra de 880. Sigue cotizando hasta 7-2031 y se jubila el 1-8-2031: 31 meses de demora = 2 años y 7 meses.
  const r = calc([continua('1984-07', '2031-07', 2500)], '1964-01-01', '2031-08-01', 'demorada', {
    ...BASE,
    demora: { opcion: 'tanto-alzado' },
  });
  it('cumple; la pensión no lleva porcentaje adicional: 312 × 2.500 ÷ 364 = 2.142,86 € por paga', () => {
    expect(r.cumpleRequisitos).toBe(true);
    expect(r.porcentaje).toBe(100);
    expect(r.pensionMensual).toBeCloseTo(BR_2031, 6);
  });
  it('pago único por año: 880 × (2.142,86 × 14 ÷ 500)^(1/1,65) = 10.523,26 €', () => {
    const porAnio = PAGO_UNICO(BR_2031 * 14, 880);
    expect(porAnio).toBeCloseTo(10523.26, 2);
    expect(Number(paso(r, 'demora-pago-unico').detalle?.split(' ')[0])).toBeCloseTo(porAnio, 2);
  });
  it('dos años completos y el semestre cuenta la mitad: 2,5 × 10.523,26 = 26.308,14 €', () => {
    expect(r.pagoUnicoDemora).toBeCloseTo(2.5 * PAGO_UNICO(BR_2031 * 14, 880), 6);
    expect(r.pagoUnicoDemora).toBeCloseTo(26308.14, 2);
  });
});

describe('caso de oro 12 · demora con la opción mixta, de dos a ocho años y seis meses (art. 3.2 RD 371/2023)', () => {
  // Como el caso 4: edad ordinaria el 1-1-2029 con 516 meses cotizados (menos de 534: cifra de 800) y jubilación el 1-1-2031.
  // Dos años completos: se dividen en dos partes iguales; uno va al 4 % adicional y otro al tanto alzado.
  const r = calc([continua('1986-01', '2030-12', 2500)], '1964-01-01', '2031-01-01', 'demorada', {
    ...BASE,
    demora: { opcion: 'mixta' },
  });
  it('porcentaje adicional de un año: 4 %, y la pensión es 2.142,86 × 1,04 = 2.228,57 € por paga', () => {
    expect(paso(r, 'demora-mixta').valor).toBe(4);
    expect(r.porcentaje).toBe(104);
    expect(r.pensionMensual).toBeCloseTo(BR_2031 * 1.04, 6);
    expect(r.pensionMensual).toBeCloseTo(2228.57, 2);
  });
  it('tanto alzado de un año: 800 × (2.228,57 × 14 ÷ 500)^(1/1,65) = 9.796,72 €', () => {
    const unico = PAGO_UNICO(BR_2031 * 1.04 * 14, 800);
    expect(unico).toBeCloseTo(9796.72, 2);
    expect(r.pagoUnicoDemora).toBeCloseTo(unico, 6);
  });
});

describe('caso de oro 13 · demora con la opción mixta, nueve o más años (art. 3.3 RD 371/2023)', () => {
  // Nacida el 1-1-1955, con carrera de 1-2004 a 12-2029 (312 meses a 2.500 €). La edad ordinaria de 2020 es de 65 años y
  // 10 meses (790 meses; 202 meses cotizados no llegan a 444): el 1-11-2020, con 202 meses cotizados (menos de 534: 800).
  // Jubilada el 1-1-2030: 110 meses de demora cotizados. Se toman semestres completos: 108 meses = 9 años.
  const r = calc([continua('2004-01', '2029-12', 2500)], '1955-01-01', '2030-01-01', 'demorada', {
    ...BASE,
    demora: { opcion: 'mixta' },
  });
  it('cinco años a tanto alzado y cuatro años al 4 %: 16 % adicional sobre 50 % + 0,19 % × 132 = 75,08 %', () => {
    expect(r.cumpleRequisitos).toBe(true);
    expect(paso(r, 'demora-mixta').valor).toBe(16);
    expect(r.porcentaje).toBeCloseTo(91.08, 6);
  });
  it('pensión 2.142,84 × 0,9108 = 1.951,70 € y pago único 5 × 800 × (anual ÷ 500)^(1/1,65) = 45.199,42 €', () => {
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.9108, 6);
    expect(r.pensionMensual).toBeCloseTo(1951.7, 2);
    const unico = PAGO_UNICO(BR_2030 * 0.9108 * 14, 800);
    expect(r.pagoUnicoDemora).toBeCloseTo(5 * unico, 6);
    expect(r.pagoUnicoDemora).toBeCloseTo(45199.42, 2);
  });
});
