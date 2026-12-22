/**
 * Efecto de cada lectura abierta del motor de jubilación sobre un caso típico.
 * Uso: npx tsx scripts/lecturas-abiertas.ts   (la salida se copia a docs/INFORME_VERIFICACION.md)
 */
import { calcularJubilacionConParametros } from '../src/engine/jubilacion/calculo.ts';
import { calcularJubilacionCompatible } from '../src/engine/jubilacion/compatibilidad.ts';
import type {
  LecturasAbiertas,
  OpcionesJubilacion,
  PeriodoCarrera,
  ResultadoJubilacion,
} from '../src/engine/jubilacion/tipos.ts';
import { parametrosDesdeDisco } from './lib/motor-jubilacion.ts';

const params = parametrosDesdeDisco();
const ESC = { ipc: 0.02 } as const;
const f = (n: number, d = 0) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

function por(
  carrera: PeriodoCarrera[],
  nacimiento: string,
  fecha: string,
  modalidad:
    | 'ordinaria'
    | 'demorada'
    | 'anticipada-voluntaria'
    | 'anticipada-involuntaria'
    | 'parcial'
    | 'activa',
  lecturas: Partial<LecturasAbiertas>,
  extra: OpcionesJubilacion = {},
): ResultadoJubilacion {
  const opciones: OpcionesJubilacion = {
    escenario: ESC,
    usarOpcion25Anos: false,
    calcularAunqueNoCumpla: true,
    lecturas,
    ...extra,
  };
  return modalidad === 'activa'
    ? calcularJubilacionCompatible(params, carrera, nacimiento, fecha, modalidad, opciones)
    : calcularJubilacionConParametros(params, carrera, nacimiento, fecha, modalidad, opciones);
}

const filas: string[] = [];
function fila(
  titulo: string,
  caso: string,
  lectura: string,
  defecto: ResultadoJubilacion,
  alternativa: ResultadoJubilacion,
  campo: 'baseReguladora' | 'pensionMensual',
) {
  const a = defecto[campo];
  const b = alternativa[campo];
  filas.push(
    `| ${titulo} | ${caso} | ${lectura} | ${f(a, 2)} | ${f(b, 2)} | ${f((b / a - 1) * 100, 2)} % |`,
  );
}

// (a) «acumulativos»: salario muy alto (topado), jubilación el 1-1-2040
const topado = [{ desde: '2000-01', hasta: '2039-12', baseMensual: 20000 }];
const ta = (l: Partial<LecturasAbiertas>) =>
  por(topado, '1975-01-01', '2040-01-01', 'ordinaria', l);
fila(
  '(a) DT 38.ª, base máxima',
  'topado por la base máxima, 2040',
  '«sobre la cifra inicial»',
  ta({}),
  ta({ baseMaxima: 'sobre-cifra-inicial' }),
  'baseReguladora',
);
fila(
  '(a) DT 39.ª, pensión máxima',
  'topado, 2040',
  '«incremento creciente»',
  ta({}),
  ta({ pensionMaxima: 'incremento-creciente' }),
  'pensionMensual',
);

// (b) base mínima de las lagunas: 40 meses sin cotizar al final, 2040
const lag = [{ desde: '2000-01', hasta: '2036-07', baseMensual: 2000 }];
const tb = (l: Partial<LecturasAbiertas>) => por(lag, '1975-01-01', '2040-01-01', 'ordinaria', l);
fila(
  '(b) lagunas, base mínima',
  '40 meses de laguna finales, 2040',
  'base mínima del hecho causante',
  tb({}),
  tb({ referenciaBaseMinimaLagunas: 'hecho-causante' }),
  'baseReguladora',
);

// (c) 31/12/2040: salarios con crecimiento real del 2 %
const crec: PeriodoCarrera = {
  desde: '2005-01',
  hasta: '2040-12',
  basesPorAnio: Object.fromEntries(
    Array.from({ length: 36 }, (_, i) => [String(2005 + i), Math.round(1500 * Math.pow(1.04, i))]),
  ),
};
const tc = (l: Partial<LecturasAbiertas>) =>
  por([crec], '1975-12-31', '2040-12-31', 'ordinaria', l, { usarOpcion25Anos: true });
fila(
  '(c) opción de 25 años el 31/12/2040',
  'salarios con +2 % real, 31/12/2040',
  'excluida',
  tc({}),
  tc({ opcion25EnUltimoDia2040: 'excluida' }),
  'baseReguladora',
);

// (d) otras
const corta = [{ desde: '2015-01', hasta: '2029-12', baseMensual: 2500 }];
const td = (l: Partial<LecturasAbiertas>) => por(corta, '1965-01-01', '2030-01-01', 'ordinaria', l);
fila(
  '(d) lagunas anteriores a la primera alta',
  '15 años cotizados, 2030',
  'ignorar',
  td({}),
  td({ lagunasAnterioresAlPrimerAlta: 'ignorar' }),
  'baseReguladora',
);
const media = [{ desde: '1995-01', hasta: '2025-12', baseMensual: 2000 }];
const te = (l: Partial<LecturasAbiertas>) => por(media, '1961-01-01', '2026-01-01', 'ordinaria', l);
fila(
  '(d) IPC mensual',
  '31 años a 2.000 €, 2026',
  'escalón anual',
  te({}),
  te({ interpolacionIPC: 'escalon-anual' }),
  'baseReguladora',
);
fila(
  '(d) IPC mensual interpolado',
  '31 años a 2.000 €, 2026',
  'medias anuales interpoladas',
  te({}),
  te({ interpolacionIPC: 'interpolada' }),
  'baseReguladora',
);
// Con el índice de referencia (septiembre de 2024) por debajo del de los meses anteriores de 2024.
const sueloCarrera = [{ desde: '1995-01', hasta: '2026-10', baseMensual: 2000 }];
const ts = (l: Partial<LecturasAbiertas>) =>
  por(sueloCarrera, '1961-11-15', '2026-11-15', 'ordinaria', l);
fila(
  '(d) suelo del factor de actualización',
  '31 años a 2.000 €, noviembre de 2026',
  'sin suelo (por defecto: suelo de uno, Fase 2-E)',
  ts({}),
  ts({ actualizacionFactorMinimo: 'sin-suelo' }),
  'baseReguladora',
);
const dem = [{ desde: '1986-01', hasta: '2030-12', baseMensual: 2500 }];
const tf = (l: Partial<LecturasAbiertas>) => por(dem, '1964-01-01', '2030-10-01', 'demorada', l);
fila(
  '(d) fracción de la demora',
  '1 año y 9 meses de demora',
  'desde el primer año',
  tf({}),
  tf({ fraccionDemora: 'desde-primer-anio' }),
  'pensionMensual',
);
const alta2055 = [{ desde: '2020-01', hasta: '2054-12', baseMensual: 40000 }];
const tg = (l: Partial<LecturasAbiertas>) =>
  por(alta2055, '1990-01-01', '2055-01-01', 'ordinaria', l, { escenario: { ipc: 0.02 } });
fila(
  '(d) pensión máxima desde 2051',
  'topado, 2055',
  'incremento anual literal',
  tg({}),
  tg({ maximaDesde2051: 'incremento-anual-literal' }),
  'pensionMensual',
);

// (a) DT 34.ª.1: anticipada voluntaria con la pensión limitada por la máxima, 2030, 12 meses de anticipo
const alta2030 = [{ desde: '1988-01', hasta: '2029-12', baseMensual: 20000 }];
const th = (l: Partial<LecturasAbiertas>) =>
  por(alta2030, '1966-01-01', '2030-01-01', 'anticipada-voluntaria', l);
fila(
  '(a) DT 34.ª, salvaguarda',
  'anticipada voluntaria topada, 12 meses de anticipo, 2030',
  'suelo con la pensión máxima actualizada (A)',
  th({}),
  th({ salvaguardaDT34: 'A' }),
  'pensionMensual',
);

// (a) DT 34.ª.2 en la involuntaria (criterio de gestión 4/2024): 36 años y 8 meses cotizados y una
// pensión algo mayor que la máxima. Con las bases topadas gana la regla de la ley y nada cambia.
const algoMasDeLaMaxima = [{ desde: '1989-11', hasta: '2026-06', baseMensual: 3300 }];
const involuntaria2026 = (l: Partial<LecturasAbiertas>) =>
  por(algoMasDeLaMaxima, '1961-09-01', '2026-07-01', 'anticipada-involuntaria', l);
fila(
  '(a) DT 34.ª, cuadros en la involuntaria',
  'bases de 3.300 €, 24 meses de anticipo, 2026',
  'solo el art. 207.2 y el tope del art. 210.4',
  involuntaria2026({}),
  involuntaria2026({ cuadrosVoluntariaEnInvoluntaria: 'solo-art-207' }),
  'pensionMensual',
);

// (e) jubilación parcial sin relevo, 2030, salario topado y reducción del 50 %: el límite de la pensión máxima
const parcialSinRelevo = (l: Partial<LecturasAbiertas>) =>
  por(alta2030, '1965-01-01', '2030-01-01', 'parcial', l, {
    parcial: { reduccionJornadaPct: 50, conRelevo: false },
  });
fila(
  '(e) jubilación parcial, límite de la pensión máxima',
  'topada, sin relevo, reducción del 50 %, 2030',
  'límite después de reducir',
  parcialSinRelevo({}),
  parcialSinRelevo({ maximaEnParcial: 'despues-de-reducir' }),
  'pensionMensual',
);
// (e) jubilación parcial con relevo, 2030, a los 63 años y con la pensión por debajo de la mínima
const baja2030 = [{ desde: '1988-01', hasta: '2029-12', baseMensual: 450 }];
const parcialRelevo = (l: Partial<LecturasAbiertas>) =>
  por(baja2030, '1967-01-01', '2030-01-01', 'parcial', l, {
    parcial: { reduccionJornadaPct: 50, conRelevo: true, antiguedadEmpresaMeses: 72 },
  });
fila(
  '(e) jubilación parcial, pensión mínima',
  'con relevo, 63 años, bases de 450 €, reducción del 50 %, 2030',
  'mínima de la edad (menores de 65 años)',
  parcialRelevo({}),
  parcialRelevo({ minimaParcial: 'segun-edad' }),
  'pensionMensual',
);

// (f) jubilación activa, 2031, con dos años de demora: la pensión de la que se parte
const demora2031 = [{ desde: '1986-01', hasta: '2030-12', baseMensual: 2500 }];
const activa2031 = (l: Partial<LecturasAbiertas>) =>
  por(demora2031, '1964-01-01', '2031-01-01', 'activa', l);
fila(
  '(f) jubilación activa, base con el complemento por demora',
  'dos años de demora, 2031',
  'sin el complemento por demora',
  activa2031({}),
  activa2031({ baseActiva: 'sin-complemento-demora' }),
  'pensionMensual',
);

// (g) autónomo que sigue en alta dos años después de la edad ordinaria: meses exentos de cotizar
const autonomo: OpcionesJubilacion = { regimen: 'autonomos' };
const exenta: PeriodoCarrera[] = [
  { desde: '1984-01', hasta: '2022-12', baseMensual: 1000 },
  { desde: '2023-01', hasta: '2025-12', baseMensual: 2000 },
];
const exentosAutonomo = (
  carrera: PeriodoCarrera[],
  nacimiento: string,
  l: Partial<LecturasAbiertas>,
) => por(carrera, nacimiento, '2026-01-01', 'demorada', l, autonomo);
fila(
  '(g) autónomos, meses exentos en la demora',
  '40 años cotizados y dos años de demora en alta, 2026',
  'no cuentan para la demora (pensión ordinaria)',
  exentosAutonomo(exenta, '1959-01-01', {}),
  exentosAutonomo(exenta, '1959-01-01', { mesesExentosDemora: 'no-cuentan' }),
  'pensionMensual',
);
const exentaCorta: PeriodoCarrera[] = [{ desde: '1994-01', hasta: '2025-12', baseMensual: 1500 }];
fila(
  '(g) autónomos, meses exentos en el porcentaje',
  '32 años en alta, los dos últimos exentos, demora, 2026',
  'cuentan como cotizados',
  exentosAutonomo(exentaCorta, '1957-07-01', {}),
  exentosAutonomo(exentaCorta, '1957-07-01', { mesesExentosPorcentaje: 'cotizados' }),
  'pensionMensual',
);
// (h) autónomo con un cese de actividad que terminó antes de que existiera la tabla general
const trasCese: PeriodoCarrera[] = [
  { desde: '1987-01', hasta: '2014-03', baseMensual: 1500 },
  { desde: '2015-01', hasta: '2025-12', baseMensual: 1500 },
];
const ceseAutonomo = (l: Partial<LecturasAbiertas>) =>
  por(trasCese, '1961-01-01', '2026-01-01', 'ordinaria', l, {
    ...autonomo,
    finesCeseActividad: ['2014-03'],
  });
fila(
  '(h) autónomos, lagunas tras un cese de actividad',
  'cese terminado en marzo de 2014, nueve meses sin cotizar, 2026',
  'sin integrar',
  ceseAutonomo({}),
  ceseAutonomo({ lagunasCeseSinTablaGeneral: 'sin-integrar' }),
  'pensionMensual',
);

console.log('| Lectura | Caso | Alternativa | Por defecto | Alternativa (€) | Variación |');
console.log('| ------- | ---- | ----------- | ----------: | --------------: | --------: |');
for (const x of filas) console.log(x);
