/**
 * Casos de oro construidos a mano. Cada cuenta se puede repetir con una calculadora a partir del
 * texto de la ley y de los datos citados; el desglose paso a paso está en docs/CASOS_ORO_MOTOR.md.
 *
 * Todos usan bases constantes y sin actualizar (para que la cuenta sea de cabeza), el escenario
 * de IPC del 2 % solo para los años sin dato (2027 en adelante) y la opción de 25 años apagada
 * salvo que se diga lo contrario.
 */
import { describe, expect, it } from 'vitest';
import { NoImplementada } from './errores.ts';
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

describe('caso de oro 14 · jubilación activa con dos años de demora (art. 214.2)', () => {
  // La carrera del caso 4: nacida el 1-1-1964, cumple 65 años el 1-1-2029 con 516 meses cotizados y se jubila el
  // 1-1-2031 tras cotizar dos años más (540 meses, 2.500 €/mes). La pensión demorada es 2.142,86 × 1,08 = 2.314,29 €.
  const carrera = [continua('1986-01', '2030-12', 2500)];
  const con = (extra: object = {}, lecturas: object = {}) =>
    calc(carrera, '1964-01-01', '2031-01-01', 'activa', { ...BASE, ...extra, lecturas });
  it('cumple: dos años completos entre la edad ordinaria y el hecho causante', () => {
    const r = con();
    expect(r.cumpleRequisitos).toBe(true);
    expect(requisito(r, 'demora-jubilacion-activa').valor).toBe(24);
    expect(paso(r, 'activa-demora-anios').valor).toBe(2);
  });
  it('dos años de demora: el 55 % de 2.314,29 = 1.272,86 € por paga y 17.820,00 € al año', () => {
    const r = con();
    expect(paso(r, 'activa-pension-base').valor).toBeCloseTo(BR_2031 * 1.08, 6);
    expect(paso(r, 'activa-porcentaje').valor).toBe(55);
    expect(r.pensionMensual).toBeCloseTo(BR_2031 * 1.08 * 0.55, 6);
    expect(r.pensionMensual).toBeCloseTo(1272.86, 2);
    expect(r.pensionAnual).toBeCloseTo(17820.0, 2);
    expect(r.estado).toBe('contributiva');
  });
  it('lectura alternativa (sin el complemento por demora): el 55 % de 2.142,86 = 1.178,57 €', () => {
    const r = con({}, { baseActiva: 'sin-complemento-demora' });
    expect(r.pensionMensual).toBeCloseTo(BR_2031 * 0.55, 6);
    expect(r.pensionMensual).toBeCloseTo(1178.57, 2);
  });
  it('con 24 meses ininterrumpidos en jubilación activa, 55 + 2 × 5 = 65 %: 1.504,29 €', () => {
    const r = con({ activa: { mesesEnActiva: 24 } });
    expect(paso(r, 'activa-porcentaje').valor).toBe(65);
    expect(r.pensionMensual).toBeCloseTo(BR_2031 * 1.08 * 0.65, 6);
    expect(r.pensionMensual).toBeCloseTo(1504.29, 2);
    // 23 meses no completan el segundo periodo de 12 meses
    expect(paso(con({ activa: { mesesEnActiva: 23 } }), 'activa-porcentaje').valor).toBe(60);
  });
  it('por cuenta propia con un trabajador contratado, de uno a tres años de demora: el 75 % = 1.735,71 €', () => {
    const r = con({ activa: { autonomoConTrabajador: true } });
    expect(paso(r, 'activa-porcentaje').valor).toBe(75);
    expect(r.pensionMensual).toBeCloseTo(BR_2031 * 1.08 * 0.75, 6);
    expect(r.pensionMensual).toBeCloseTo(1735.71, 2);
  });
  it('no se aplica el complemento a mínimos (art. 214.6)', () => {
    const baja = calc(
      [continua('1986-01', '2030-12', 600)],
      '1964-01-01',
      '2031-01-01',
      'activa',
      BASE,
    );
    expect(baja.cumpleRequisitos).toBe(true);
    expect(baja.estado).toBe('contributiva');
    expect(baja.pasos.some((p) => p.id === 'complemento-minimos')).toBe(false);
  });
});

describe('caso de oro 15 · jubilación activa: el año de demora (art. 214.1)', () => {
  // Nacida el 1-1-1964: cumple 65 años el 1-1-2029 con 516 meses cotizados (1-1986 a 12-2028).
  const carrera = (hasta: string) => [continua('1986-01', hasta, 2500)];
  it('con seis meses de demora no se cumple el requisito del año', () => {
    const r = calc(carrera('2029-06'), '1964-01-01', '2029-07-01', 'activa', BASE);
    expect(requisito(r, 'demora-jubilacion-activa').valor).toBe(6);
    expect(requisito(r, 'demora-jubilacion-activa').cumple).toBe(false);
    expect(r.estado).toBe('no-causa-derecho');
  });
  it('con un año justo cumple y la escala da el 45 %: 2.142,84 × 1,04 × 0,45 = 1.002,85 €', () => {
    const r = calc(carrera('2029-12'), '1964-01-01', '2030-01-01', 'activa', BASE);
    expect(requisito(r, 'demora-jubilacion-activa').valor).toBe(12);
    expect(r.cumpleRequisitos).toBe(true);
    expect(paso(r, 'activa-porcentaje').valor).toBe(45);
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 1.04 * 0.45, 6);
  });
  it('una jubilación a los 65 años, antes de cumplir el año de demora, no es activa', () => {
    const r = calc(carrera('2028-12'), '1964-01-01', '2029-01-01', 'activa', BASE);
    expect(r.cumpleRequisitos).toBe(false);
    expect(requisito(r, 'demora-jubilacion-activa').valor).toBe(0);
  });
  it('si el periodo mínimo se reúne después de la edad ordinaria, el año se cuenta desde ese momento', () => {
    // Nacida el 1-1-1960: la edad ordinaria de 2026 es 66 años y 8 meses (1-9-2026), con 170 meses cotizados (2012-07 a
    // 2026-08), menos de los 180 del periodo mínimo, que se reúnen el 1-7-2027.
    const con = (hasta: string, hecho: string) =>
      calc([continua('2012-07', hasta, 2500)], '1960-01-01', hecho, 'activa', BASE);
    // El 1-6-2028 han pasado 11 meses desde el 1-7-2027 (y 21 desde la edad ordinaria): no cumple.
    expect(requisito(con('2028-05', '2028-06-01'), 'demora-jubilacion-activa').valor).toBe(11);
    expect(con('2028-05', '2028-06-01').cumpleRequisitos).toBe(false);
    // El 1-7-2028 se cumple el año.
    const r = con('2028-06', '2028-07-01');
    expect(requisito(r, 'demora-jubilacion-activa').valor).toBe(12);
    expect(r.cumpleRequisitos).toBe(true);
    expect(paso(r, 'activa-porcentaje').valor).toBe(45);
  });
});

describe('caso de oro 16 · jubilación flexible por cuenta ajena (arts. 3 y 4 del RD 416/2026)', () => {
  // La carrera del caso 1: nacida el 1-1-1965, 65 años y 516 meses cotizados a 1-1-2030; pensión 2.142,84 €.
  const carrera = [continua('1987-01', '2029-12', 2500)];
  const con = (jornadaPct: number, mesesHastaInicio = 0) =>
    calc(carrera, '1965-01-01', '2030-01-01', 'flexible', {
      ...BASE,
      flexible: { cuentaPropia: false, jornadaPct, mesesHastaInicio },
    });
  it('con una jornada del 50 % la pensión se reduce en proporción inversa: 2.142,84 × 0,50 = 1.071,42 €', () => {
    const r = con(50);
    expect(r.cumpleRequisitos).toBe(true);
    expect(paso(r, 'flexible-pension-base').valor).toBeCloseTo(BR_2030, 6);
    expect(paso(r, 'flexible-reduccion').valor).toBe(50);
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.5, 6);
    expect(r.pensionMensual).toBeCloseTo(1071.42, 2);
    expect(r.pensionAnual).toBeCloseTo(14999.86, 2);
  });
  it('si la actividad empieza a los seis meses, con jornada del 33 al 55 % se suma el 15 %: 65 % = 1.392,84 €', () => {
    const r = con(50, 6);
    expect(paso(r, 'flexible-incremento').valor).toBe(15);
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.65, 6);
    expect(r.pensionMensual).toBeCloseTo(1392.84, 2);
    // a los cinco meses no hay incremento
    expect(con(50, 5).pensionMensual).toBeCloseTo(BR_2030 * 0.5, 6);
  });
  it('con jornada del 55 al 80 % se suma el 25 %: con el 80 % queda 20 % + 25 % = 45 % = 964,28 €', () => {
    const r = con(80, 6);
    expect(paso(r, 'flexible-incremento').valor).toBe(25);
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.45, 6);
    expect(r.pensionMensual).toBeCloseTo(964.28, 2);
    // el 55 % ya entra en el escalón del 25 %: 45 % + 25 % = 70 % = 1.499,99 €
    expect(con(55, 6).pensionMensual).toBeCloseTo(BR_2030 * 0.7, 6);
    expect(con(54, 6).pensionMensual).toBeCloseTo(BR_2030 * (0.46 + 0.15), 6);
  });
  it('fuera del margen del 33 al 80 % no hay jubilación flexible por cuenta ajena', () => {
    for (const j of [32, 81]) {
      const r = con(j);
      expect(requisito(r, 'jornada-flexible').cumple).toBe(false);
      expect(r.estado).toBe('no-causa-derecho');
    }
    expect(con(33).cumpleRequisitos).toBe(true);
    expect(con(80).cumpleRequisitos).toBe(true);
  });
});

describe('caso de oro 17 · jubilación flexible por cuenta propia y vigencia del RD 416/2026', () => {
  const carrera = [continua('1987-01', '2029-12', 2500)];
  const propia = (extra: object = {}) =>
    calc(carrera, '1965-01-01', '2030-01-01', 'flexible', {
      ...BASE,
      flexible: { cuentaPropia: true, ...extra },
    });
  it('por cuenta propia la pensión es el 25 %: 2.142,84 × 0,25 = 535,71 €', () => {
    const r = propia();
    expect(r.cumpleRequisitos).toBe(true);
    expect(r.pensionMensual).toBeCloseTo(BR_2030 * 0.25, 6);
    expect(r.pensionMensual).toBeCloseTo(535.71, 2);
  });
  it('no cumple si estuvo de alta como persona trabajadora por cuenta propia en los tres años anteriores', () => {
    const r = propia({ altaCuentaPropiaTresAnios: true });
    expect(requisito(r, 'sin-alta-cuenta-propia').cumple).toBe(false);
    expect(r.estado).toBe('no-causa-derecho');
  });
  it('si la actividad empieza antes de la entrada en vigor del RD 416/2026, el motor no la calcula', () => {
    expect(() =>
      calc(carrera, '1965-01-01', '2026-08-01', 'flexible', {
        ...BASE,
        flexible: { cuentaPropia: false, jornadaPct: 50 },
      }),
    ).toThrow(NoImplementada);
    // el mismo hecho causante con inicio de la actividad desde septiembre de 2026 sí se calcula
    const ok = calc(carrera, '1965-01-01', '2026-08-01', 'flexible', {
      ...BASE,
      flexible: { cuentaPropia: false, jornadaPct: 50, mesesHastaInicio: 1 },
    });
    expect(ok.modalidad).toBe('flexible');
  });
  it('la jubilación activa con hecho causante anterior al 1-4-2025 no se calcula', () => {
    expect(() =>
      calc([continua('1980-01', '2024-12', 2500)], '1957-01-01', '2025-01-01', 'activa', BASE),
    ).toThrow(NoImplementada);
  });
});

// Suma año a año de las bases dentro de sus límites (docs/CASOS_ORO_MOTOR.md, caso 19) entre 352,33.
const BR_CASO_19 = 1608.67;

describe('casos de oro 18 a 22 · autónomos (RETA), 2026', () => {
  // Hecho causante el 1-1-2026: 302 mejores bases de 304 meses (8-2000 a 11-2025) entre 352,33.
  const RETA = { ...BASE, regimen: 'autonomos' } as const;
  const HC = '2026-01-01';

  it('18 · los meses sin cotizar entran con base cero (art. 318.d TRLGSS)', () => {
    // Nacido el 1-1-1961; 39 años a 1.500 € con ocho meses sin cotizar en 2015: 460 meses.
    const carrera = [continua('1987-01', '2014-12', 1500), continua('2015-09', '2025-12', 1500)];
    const r = calc(carrera, '1961-01-01', HC, 'ordinaria', RETA);
    expect(r.cumpleRequisitos).toBe(true);
    expect(r.mesesCotizados).toBe(460);
    expect(r.porcentaje).toBe(100);
    // 304 meses − 8 sin cotizar = 296 bases; las otras seis hasta 302 son ceros.
    expect(r.baseReguladora).toBeCloseTo((296 * 1500) / 352.33, 6);
    expect(r.pensionMensual).toBeCloseTo(1260.18, 2);
    expect(r.basesPeriodo.meses.filter((m) => m.tipo === 'laguna-sin-integrar')).toHaveLength(8);
    // La misma carrera en el Régimen General sí rellena esos meses.
    const rg = calc(carrera, '1961-01-01', HC, 'ordinaria', BASE);
    expect(rg.baseReguladora).toBeGreaterThan(r.baseReguladora);
    // La integración reforzada de la DT 41.ª (trabajadoras por cuenta ajena) no se aplica.
    const mujer = calc(carrera, '1961-01-01', HC, 'ordinaria', { ...RETA, sexo: 'mujer' });
    expect(mujer.baseReguladora).toBe(r.baseReguladora);
  });

  it('19 · cada base queda entre la mínima y la máxima de autónomos de su mes', () => {
    const r = calc(
      [continua('1986-01', '2012-12', 6000), continua('2013-01', '2025-12', 600)],
      '1961-01-01',
      HC,
      'ordinaria',
      RETA,
    );
    const base = (mes: string) => r.basesPeriodo.meses.find((m) => m.mes === mes)?.baseNominal;
    expect(base('2012-12')).toBe(3262.5);
    expect(base('2013-01')).toBe(858.6);
    expect(base('2017-06')).toBe(893.1);
    expect(base('2017-07')).toBe(919.8);
    expect(base('2018-07')).toBe(919.8);
    expect(base('2018-08')).toBe(932.7);
    expect(base('2023-01')).toBe(751.63);
    expect(base('2025-11')).toBe(653.59);
    expect(r.baseReguladora).toBeCloseTo(BR_CASO_19, 2);
    expect(r.avisos.some((a) => a.includes('inferior a la mínima de autónomos'))).toBe(true);
  });

  it('20 · anticipada voluntaria con los mismos coeficientes; la involuntaria no existe', () => {
    // Nacido el 1-1-1962: 64 años y 504 meses cotizados; 12 meses de anticipación, 5,00 %.
    const carrera = [continua('1984-01', '2025-12', 2000)];
    const v = calc(carrera, '1962-01-01', HC, 'anticipada-voluntaria', RETA);
    expect(v.cumpleRequisitos).toBe(true);
    expect(paso(v, 'coeficiente-reductor').valor).toBe(5);
    expect(v.pensionMensual).toBeCloseTo(((302 * 2000) / 352.33) * 0.95, 6);
    expect(v.pensionMensual).toBeCloseTo(1628.59, 2);
    const i = calc(carrera, '1962-01-01', HC, 'anticipada-involuntaria', RETA);
    expect(i.estado).toBe('no-causa-derecho');
    expect(requisito(i, 'regimen-con-involuntaria').cumple).toBe(false);
  });

  describe('21 · demorada: los meses exentos toman la base del art. 320.2', () => {
    // Nacido el 1-1-1959: 65 años el 1-1-2024 con 480 meses. Sigue en alta dos años (exento de cotizar).
    const carrera = [
      continua('1984-01', '2022-12', 1000),
      continua('2023-01', '2023-12', 2000),
      continua('2024-01', '2025-12', 3000),
    ];
    it('promedio del año anterior más la variación media del IPC, no la base escrita', () => {
      const r = calc(carrera, '1959-01-01', HC, 'demorada', RETA);
      const base = (mes: string) =>
        r.basesPeriodo.meses.find((m) => m.mes === mes)?.baseNominal ?? NaN;
      expect(base('2024-06')).toBeCloseTo(2000 * 1.035, 6);
      expect(base('2025-06')).toBeCloseTo(2000 * 1.035 * 1.028, 6);
      expect(paso(r, 'autonomos-meses-exentos').valor).toBe(24);
      const suma = 11 * 2127.96 + 12 * 2070 + 12 * 2000 + 267 * 1000;
      expect(r.baseReguladora).toBeCloseTo(suma / 352.33, 6);
      expect(r.porcentaje).toBe(108);
      expect(r.pensionMensual).toBeCloseTo(1039.9, 1);
    });
    it('no cuentan para el porcentaje ni para el periodo mínimo, y sí para la demora', () => {
      const r = calc(carrera, '1959-01-01', HC, 'demorada', RETA);
      expect(r.mesesCotizados).toBe(480);
      expect(requisito(r, 'carencia').valor).toBe(480);
      expect(paso(r, 'demora-tiempo').valor).toBe(24);
      expect(paso(r, 'demora-porcentaje-adicional').valor).toBe(8);
      expect(paso(r, 'autonomos-meses-exentos').detalle).toContain('No cuentan para el porcentaje');
    });
    it('si no cuentan para la demora, queda la pensión ordinaria: 962,87 €', () => {
      const lecturas = { mesesExentosDemora: 'no-cuentan' } as const;
      for (const opcion of ['porcentaje', 'tanto-alzado'] as const) {
        const d = calc(carrera, '1959-01-01', HC, 'demorada', {
          ...RETA,
          lecturas,
          demora: { opcion },
        });
        expect(d.cumpleRequisitos).toBe(true);
        expect(d.porcentaje).toBe(100);
        expect(d.pensionMensual).toBeCloseTo(962.87, 2);
        expect([d.pagoUnicoDemora, d.cantidadAnualDemora]).toEqual([0, 0]);
      }
      const o = calc(carrera, '1959-01-01', HC, 'ordinaria', RETA);
      expect(o.pensionMensual).toBeCloseTo(962.87, 2);
      // La combinada (desde el 28-8-2026) tampoco deja complemento.
      const m = calc(carrera, '1959-01-01', '2026-09-01', 'demorada', {
        ...RETA,
        lecturas,
        escenario: { ipc: 0 },
        demora: { opcion: 'mixta' },
      });
      expect([m.cumpleRequisitos, m.porcentaje, m.pagoUnicoDemora]).toEqual([true, 100, 0]);
    });
    it('con menos de un año de demora no hay complemento con ninguna de las dos lecturas', () => {
      for (const mesesExentosDemora of ['cotizados', 'no-cuentan'] as const) {
        const d = calc(carrera, '1959-01-01', '2024-10-01', 'demorada', {
          ...RETA,
          lecturas: { mesesExentosDemora },
        });
        expect(d.estado).toBe('no-causa-derecho');
        expect(requisito(d, 'demora').cumple).toBe(false);
      }
    });
    it('treinta años cotizados y dos exentos: el porcentaje es el de treinta años', () => {
      // 65 años y 38 años y medio no se cumplen: edad ordinaria de 66 años y 2 meses en marzo de 2024.
      const corta = [continua('1994-03', '2026-02', 1500)];
      const con = (l: 'no-cuentan' | 'cotizados') =>
        calc(corta, '1958-01-01', '2026-03-01', 'demorada', {
          ...RETA,
          lecturas: { mesesExentosPorcentaje: l },
        });
      const r = con('no-cuentan');
      const exentos = paso(r, 'autonomos-meses-exentos').valor as number;
      expect(r.mesesCotizados).toBe(32 * 12 - exentos);
      // Escala de 2023 a 2026 (DT 9.ª TRLGSS): 49 meses al 0,21 % y los siguientes al 0,19 %.
      const pct = 50 + 49 * 0.21 + (r.mesesCotizados - 180 - 49) * 0.19;
      expect(paso(r, 'porcentaje').valor).toBeCloseTo(pct, 6);
      expect(con('cotizados').mesesCotizados).toBe(32 * 12);
      expect(con('cotizados').baseReguladora).toBe(r.baseReguladora);
      expect(r.pensionMensual).toBeLessThan(con('cotizados').pensionMensual);
    });
    it('el periodo mínimo de quince años no se completa con meses exentos', () => {
      const r = calc([continua('2010-01', '2025-12', 1500)], '1957-07-01', HC, 'ordinaria', RETA);
      expect(r.mesesCotizados).toBeLessThan(180);
      expect(requisito(r, 'carencia').cumple).toBe(false);
      expect(r.estado).toBe('no-causa-derecho');
    });
    it('la base no baja de la mínima del tramo 1 de la tabla general', () => {
      const r = calc([continua('1984-01', '2025-12', 800)], '1959-01-01', HC, 'demorada', RETA);
      const base = (mes: string) =>
        r.basesPeriodo.meses.find((m) => m.mes === mes)?.baseNominal ?? NaN;
      expect(base('2023-12')).toBe(800);
      expect(base('2024-01')).toBe(950.98);
      expect(base('2025-01')).toBeCloseTo(950.98 * 1.028, 6);
    });
  });

  describe('dos años dentro de los quince anteriores al fin de la obligación (art. 205.1.b, párrafo 2.º)', () => {
    // Nacido el 1-1-1955: con más de 37 años y medio cotizados, edad ordinaria el 1-1-2020 (65 años).
    // Cotiza hasta 2008 y todo 2018 y 2019; después sigue en alta y exento.
    const previos = continua('1974-01', '2008-12', 1500);
    const ultimos = continua('2018-01', '2035-12', 1500);
    const opciones = { ...RETA, escenario: { ipc: 0.02 } };
    it('la ventana acaba en el primer mes exento, no en la jubilación', () => {
      // Jubilación en 2034: los quince años anteriores solo tienen 2019 cotizado (12 meses).
      const r = calc([previos, ultimos], '1955-01-01', '2034-01-01', 'demorada', opciones);
      const q = requisito(r, 'periodo-previo');
      expect(paso(r, 'autonomos-meses-exentos').valor).toBeGreaterThan(12 * 11);
      expect(q.valor).toBeGreaterThanOrEqual(24);
      expect(q.cumple).toBe(true);
      expect(q.articulo).toContain('párrafo 2.º');
      expect(q.parametros).toContain(
        'parametros/reta-jubilacion-reglas.json#periodo-previo-desde-fin-obligacion',
      );
      expect(r.cumpleRequisitos).toBe(true);
    });
    it('sin dos años cotizados antes de la exención no se cumple, por muchos meses exentos que haya', () => {
      const r = calc(
        [previos, continua('2024-01', '2035-12', 1500)],
        '1955-01-01',
        '2034-01-01',
        'ordinaria',
        opciones,
      );
      expect(requisito(r, 'periodo-previo').cumple).toBe(false);
    });
    it('quien no se jubila en alta y exento conserva la ventana anterior a la jubilación', () => {
      const r = calc(
        [previos, continua('2018-01', '2030-12', 1500)],
        '1955-01-01',
        '2034-01-01',
        'ordinaria',
        opciones,
      );
      expect(requisito(r, 'periodo-previo').articulo).toBe('art. 205.1.b) TRLGSS');
    });
    it('el Régimen General no cambia: sus meses exentos cuentan como cotizados (art. 152.4)', () => {
      const r = calc([previos, ultimos], '1955-01-01', '2034-01-01', 'demorada', {
        escenario: { ipc: 0.02 },
      });
      expect(requisito(r, 'periodo-previo').articulo).toBe('art. 205.1.b) TRLGSS');
      expect(requisito(r, 'periodo-previo').valor).toBe(180);
    });
  });

  describe('22 · seis meses rellenos tras un cese de actividad (art. 322, párrafo 2.º)', () => {
    const conHueco = (anio: number) => [
      continua('1987-01', `${anio}-03`, 1500),
      continua(`${anio + 1}-01`, '2025-12', 1500),
    ];
    it('prestación acabada en marzo de 2024 y nueve meses sin cotizar: seis al 100 % de 950,98 €', () => {
      const r = calc(conHueco(2024), '1961-01-01', HC, 'ordinaria', {
        ...RETA,
        finesCeseActividad: ['2024-03'],
      });
      expect(r.mesesCotizados).toBe(459);
      expect(r.baseReguladora).toBeCloseTo((295 * 1500 + 6 * 950.98) / 352.33, 6);
      expect(r.pensionMensual).toBeCloseTo(1272.12, 2);
      const sin = calc(conHueco(2024), '1961-01-01', HC, 'ordinaria', RETA);
      expect(sin.pensionMensual).toBeCloseTo((295 * 1500) / 352.33, 6);
    });
    it('antes de 2023 no había tabla general: mínima del régimen, o cero con la alternativa', () => {
      const opciones = { ...RETA, finesCeseActividad: ['2014-03'] };
      const r = calc(conHueco(2014), '1961-01-01', HC, 'ordinaria', opciones);
      expect(r.pensionMensual).toBeCloseTo((295 * 1500 + 6 * 875.7) / 352.33, 6);
      const alt = calc(conHueco(2014), '1961-01-01', HC, 'ordinaria', {
        ...opciones,
        lecturas: { lagunasCeseSinTablaGeneral: 'sin-integrar' },
      });
      expect(alt.pensionMensual).toBeCloseTo((295 * 1500) / 352.33, 6);
    });
  });

  it('fuera de alcance: parcial, activa, flexible y jubilaciones anteriores a 2022', () => {
    const carrera = [continua('1984-01', '2025-12', 2000)];
    for (const m of ['parcial', 'activa', 'flexible'] as const)
      expect(() => calc(carrera, '1959-01-01', HC, m, RETA)).toThrow(NoImplementada);
    expect(() => calc(carrera, '1955-01-01', '2021-06-01', 'ordinaria', RETA)).toThrow(
      NoImplementada,
    );
  });
});

describe('caso de oro 23 · involuntaria por encima de la máxima con los cuadros de la DT 34.ª.2 (criterio de gestión 4/2024 del INSS)', () => {
  // Hecho causante el 1-7-2026 con 440 meses cotizados (100 %; menos de 38 años y 6 meses): edad ordinaria de
  // 66 años y 10 meses. La base constante, sin tope, da la pensión que se indica: 302 bases ÷ 352,33.
  const HC = '2026-07-01';
  const MAXIMA_2026 = 3359.6;
  /** Fechas de nacimiento que dejan 6, 12, 22, 24 y 25 meses de anticipación. */
  const NACIMIENTO = {
    6: '1960-03-01',
    12: '1960-09-01',
    22: '1961-07-01',
    24: '1961-09-01',
    25: '1961-10-01',
  } as const;
  const involuntaria = (
    meses: keyof typeof NACIMIENTO,
    pension: number,
    extra: Parameters<typeof calc>[4] = {},
    modalidad: 'anticipada-involuntaria' | 'anticipada-voluntaria' = 'anticipada-involuntaria',
    desde = '1989-11',
  ) =>
    calc([continua(desde, '2026-06', (pension * 352.33) / 302)], NACIMIENTO[meses], HC, modalidad, {
      ...BASE,
      topeBases: false,
      ...extra,
    });
  const aplicados = (r: ReturnType<typeof calc>) =>
    r.pasos.some((p) => p.id === 'cuadros-voluntaria-en-involuntaria');

  // La pensión supera la máxima en una centésima de céntimo: es el límite inferior de la regla.
  it.each([
    [6, 3.75, 1.9, 3233.61, 3295.77],
    [12, 5.5, 3.05, 3174.82, 3257.13],
    [22, 13.75, 7.2, 2897.66, 3117.71],
    [24, 15, 9.1, 2855.66, 3053.88],
  ] as const)(
    '%i meses: %d %% (art. 207.2) frente a %d %% sobre la máxima: de %d € a %d €',
    (meses, coefLey, coefCuadro, antes, ahora) => {
      const r = involuntaria(meses, MAXIMA_2026 + 0.0001);
      expect(r.mesesCotizados).toBe(440);
      expect(r.porcentaje).toBe(100);
      expect(r.cumpleRequisitos).toBe(true);
      expect(requisito(r, 'anticipacion').valor).toBe(meses);
      expect(paso(r, 'coeficiente-reductor').valor).toBe(coefLey);
      expect(paso(r, 'coeficiente-sobre-limite').valor).toBe(coefCuadro);
      expect(r.pensionMensual).toBeCloseTo(MAXIMA_2026 * (1 - coefCuadro / 100), 6);
      expect(Math.abs(r.pensionMensual - ahora)).toBeLessThan(0.0051);
      expect(r.estado).toBe('maxima');
      const ley = involuntaria(meses, MAXIMA_2026 + 0.0001, {
        lecturas: { cuadrosVoluntariaEnInvoluntaria: 'solo-art-207' },
      });
      expect(ley.pensionMensual).toBeCloseTo((MAXIMA_2026 + 0.0001) * (1 - coefLey / 100), 6);
      expect(Math.abs(ley.pensionMensual - antes)).toBeLessThan(0.0052);
      expect(paso(r, 'involuntaria-regla-ley').valor).toBeCloseTo(ley.pensionMensual, 6);
      expect(aplicados(ley)).toBe(false);
    },
  );

  it('si la regla de la ley da más, no cambia nada: 4.000 € con 24 meses quedan en el tope del art. 210.4', () => {
    // 4.000 × (1 − 15 %) = 3.400,00 > 3.359,60 × (1 − 0,50 % × 8) = 3.225,22 > 3.053,88.
    const r = involuntaria(24, 4000);
    expect(r.pensionMensual).toBeCloseTo(MAXIMA_2026 * 0.96, 6);
    expect(r.pensionMensual).toBeCloseTo(3225.22, 2);
    expect(aplicados(r)).toBe(false);
    // 3.550 × 0,85 = 3.017,50 < 3.053,88: ganan los cuadros. 3.600 × 0,85 = 3.060,00: gana la ley.
    expect(involuntaria(24, 3550).pensionMensual).toBeCloseTo(3053.88, 2);
    expect(involuntaria(24, 3600).pensionMensual).toBeCloseTo(3060, 6);
  });

  it('no se aplica sin superar la máxima, con más de 24 meses o con menos de 35 años cotizados', () => {
    const bajo = involuntaria(24, MAXIMA_2026 - 0.01);
    expect(bajo.pensionMensual).toBeCloseTo((MAXIMA_2026 - 0.01) * 0.85, 6);
    expect(aplicados(bajo)).toBe(false);
    expect(aplicados(involuntaria(25, MAXIMA_2026 + 0.0001))).toBe(false);
    // 420 meses (desde 7-1991) sí; 419 no. La base sube para que la pensión siga por encima de la máxima.
    const conMeses = (desde: string) =>
      involuntaria(24, 3500, {}, 'anticipada-involuntaria', desde);
    expect(conMeses('1991-07').mesesCotizados).toBe(420);
    expect(aplicados(conMeses('1991-07'))).toBe(true);
    expect(conMeses('1991-08').mesesCotizados).toBe(419);
    expect(conMeses('1991-08').pensionMensual).toBeGreaterThan(MAXIMA_2026 * 0.85);
    expect(aplicados(conMeses('1991-08'))).toBe(false);
    // Sin el límite de la pensión máxima tampoco hay cuadros.
    expect(aplicados(involuntaria(24, 3500, { aplicarPensionMaxima: false }))).toBe(false);
  });

  it('no se aplica a la voluntaria con subsidio por desempleo (art. 208.3) ni a los autónomos', () => {
    const subsidio = involuntaria(
      24,
      MAXIMA_2026 + 0.0001,
      { mesesSubsidioDesempleo: 3 },
      'anticipada-voluntaria',
    );
    expect(subsidio.pensionMensual).toBeCloseTo(2855.66, 2);
    expect(aplicados(subsidio)).toBe(false);
    const autonomo = involuntaria(24, MAXIMA_2026 + 0.0001, {
      regimen: 'autonomos',
      calcularAunqueNoCumpla: true,
    });
    expect(aplicados(autonomo)).toBe(false);
  });

  it.each([
    [2023, false],
    [2024, true],
    [2032, true],
    // En 2033 los cuadros son los del art. 208.2: ninguno mejora el del art. 207.2.
    [2033, false],
    [2034, false],
  ] as const)('hecho causante de %i con 12 meses: ganan los cuadros = %s', (anio, esperado) => {
    // Edad ordinaria de 65 años (504 meses cotizados y 12 por delante).
    const maxima = contexto({ escenario: { ipc: 0.02 } }).pensionMaxima(anio).valor;
    const conBase = (b: number) =>
      calc(
        [continua(`${anio - 42}-01`, `${anio - 1}-12`, b)],
        `${anio - 64}-01-01`,
        `${anio}-01-01`,
        'anticipada-involuntaria',
        { ...BASE, topeBases: false },
      );
    const u = conBase(1000);
    const r = conBase((1000 * (maxima + 0.01)) / ((u.baseReguladora * u.porcentaje) / 100));
    expect(requisito(r, 'anticipacion').valor).toBe(12);
    expect(aplicados(r)).toBe(esperado);
  });

  it('los cuadros mejoran la regla de la ley en 730 de los 960 coeficientes y en ninguno de 2033', () => {
    const gana = [...PARAMS.coeficientesVoluntariaLimite].filter(([id, pct]) => {
      const ley = PARAMS.coeficientesInvoluntaria.coeficientes.get(id.slice(5));
      return ley !== undefined && pct < ley;
    });
    expect(gana).toHaveLength(730);
    expect(gana.some(([id]) => id.startsWith('2033'))).toBe(false);
  });
});
