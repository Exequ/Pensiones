/**
 * Pensión inicial de las personas tipo de M7 con el motor de jubilación de la web (S13 de
 * `modelos/m7/M7_especificacion.md`). No forma parte de la web: lo llama `modelos/m7/m7_cobrado_cotizado.py`.
 *
 * Uso: npx tsx scripts/m7-pension-inicial-motor.ts entrada.json salida.csv
 *
 * La entrada es una lista de casos { id, nacimiento, fechaJubilacion, desde, hasta, basesPorAnio,
 * situacionFamiliar, sexo }; las bases son mensuales y nominales (una por año). Se usan las lecturas
 * por defecto del motor, sin hijos (S12) y sin rentas. Cada caso se calcula sin y con complemento a
 * mínimos. La salida tiene una fila por caso.
 *
 * Fase M7b (cohorte de 2001, jubilación en 2066): el caso puede llevar `escenarioIpc` (fracción anual del
 * IPC de los años sin dato: 0,02 = 2 %) y, en lugar de `basesPorAnio`, `basesPorMes` (clave «AAAA-MM»). Sin
 * `escenarioIpc` el cálculo es el de siempre (las carreras de la cohorte de 1961 y del tema 9 no cambian).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { calcularJubilacionConParametros } from '../src/engine/jubilacion/index.ts';
import { parametrosDesdeDisco } from './lib/motor-jubilacion.ts';

interface CasoM7 {
  readonly id: string;
  readonly nacimiento: string;
  readonly fechaJubilacion: string;
  readonly desde: string;
  readonly hasta: string;
  readonly basesPorAnio?: Readonly<Record<string, number>>;
  readonly basesPorMes?: Readonly<Record<string, number>>;
  readonly escenarioIpc?: number;
  readonly situacionFamiliar: 'unipersonal' | 'conyuge-a-cargo' | 'conyuge-no-a-cargo';
  readonly sexo: 'hombre' | 'mujer';
}

const [entrada, salida] = process.argv.slice(2);
if (entrada === undefined || salida === undefined) {
  console.error('Uso: npx tsx scripts/m7-pension-inicial-motor.ts entrada.json salida.csv');
  process.exit(2);
}
const casos = JSON.parse(readFileSync(entrada, 'utf8')) as CasoM7[];
const params = parametrosDesdeDisco();
const columnas = [
  'id',
  'estado',
  'cumple_requisitos',
  'meses_cotizados',
  'porcentaje',
  'regla_base_reguladora',
  'base_reguladora_mensual',
  'pension_mensual_sin_minimos',
  'pension_mensual_con_minimos',
  'pagas',
];
const filas = [columnas.join(',')];
for (const c of casos) {
  const carrera =
    c.basesPorMes !== undefined
      ? [{ desde: c.desde, hasta: c.hasta, basesPorMes: c.basesPorMes }]
      : [{ desde: c.desde, hasta: c.hasta, basesPorAnio: c.basesPorAnio ?? {} }];
  const comun = {
    sexo: c.sexo,
    hijos: 0,
    rentasAnuales: 0,
    situacionFamiliar: c.situacionFamiliar,
    ...(c.escenarioIpc === undefined ? {} : { escenario: { ipc: c.escenarioIpc } }),
  } as const;
  const sin = calcularJubilacionConParametros(
    params,
    carrera,
    c.nacimiento,
    c.fechaJubilacion,
    'ordinaria',
    { ...comun, aplicarMinimos: false },
  );
  const con = calcularJubilacionConParametros(
    params,
    carrera,
    c.nacimiento,
    c.fechaJubilacion,
    'ordinaria',
    { ...comun, aplicarMinimos: true },
  );
  filas.push(
    [
      c.id,
      con.estado,
      String(con.cumpleRequisitos),
      con.mesesCotizados,
      con.porcentaje,
      con.basesPeriodo.regla,
      con.baseReguladora,
      sin.pensionMensual,
      con.pensionMensual,
      con.pagas,
    ].join(','),
  );
}
writeFileSync(salida, filas.join('\n') + '\n');
console.log(`${casos.length} casos escritos en ${salida}`);
