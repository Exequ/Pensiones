import { DataTable, type Columna } from '../../../components/DataTable';
import { RowComparison } from '../../../components/RowComparison';
import { SourceLine } from '../../../components/SourceLine';
import { cargarSerie } from '../../historico/cargar';
import { datosPerimetro } from './datos-perimetro';
import { formatearNumero } from '../../../engine/formato';
import { NO_SE_INDICA, unir } from './texto';

const ASPECTOS = [
  ['vejez', 'Pensiones de jubilación o vejez'],
  ['anticipada', 'Jubilación anticipada y prejubilación'],
  ['invalidez', 'Pensiones de invalidez o incapacidad'],
  ['supervivencia', 'Pensiones de supervivencia'],
  ['funcionarios', 'Regímenes de funcionarios y Clases Pasivas'],
  ['no-contributivas', 'Prestaciones no contributivas y de mínimos'],
  ['privadas', 'Pensiones privadas y de empresa'],
  ['complementos', 'Complementos por personas a cargo y prestaciones no monetarias'],
] as const;

const MEDIDAS = [
  ['essp', 'ESSPROS (Eurostat)'],
  ['awg', 'Ageing Report (Comisión Europea)'],
  ['ocde', 'OCDE'],
] as const;

type Fila = {
  aspecto: string;
  essp: string;
  awg: string;
  ocde: string;
};

const COLUMNAS: readonly Columna<Fila>[] = [
  { clave: 'aspecto', titulo: 'Qué se mira' },
  ...MEDIDAS.map(([clave, titulo]): Columna<Fila> => ({ clave, titulo })),
];

const SERIES_TABLA_9 = [
  ['tabla9-eurostat-total', 'total', 'Eurostat, gasto total'],
  ['tabla9-eurostat-publico', 'publico', 'Eurostat, gasto público'],
  ['tabla9-awg-publico', 'awg', 'Grupo de Trabajo sobre Envejecimiento, gasto público'],
  ['tabla9-diferencia', 'diferencia', 'Diferencia publicada'],
] as const;

type FilaAnio = { anio: string; total: string; publico: string; awg: string; diferencia: string };
const COLUMNAS_TABLA_9: readonly Columna<FilaAnio>[] = [
  { clave: 'anio', titulo: 'Año' },
  ...SERIES_TABLA_9.map(([, clave, titulo]): Columna<FilaAnio> => ({ clave, titulo })),
];

/** Perímetro del gasto: qué dice cada documento que incluye cada medida, y la Tabla 9 de la ficha de España. */
export default function CuerpoPerimetro() {
  const { items, archivo } = datosPerimetro();
  const filas: Fila[] = ASPECTOS.map(([aspecto, etiqueta]) => {
    const celda = (medida: string) => {
      const elegidos = items.filter((i) => i.id.startsWith(`perimetro-${medida}-${aspecto}-`));
      return elegidos.length === 0 ? NO_SE_INDICA : unir(elegidos);
    };
    return { aspecto: etiqueta, essp: celda('essp'), awg: celda('awg'), ocde: celda('ocde') };
  });

  const series = SERIES_TABLA_9.map(([id]) => cargarSerie(archivo, id));
  const anios = [...new Set(series.flatMap((s) => s.puntos.map((p) => String(p.anio))))].sort();
  const filasAnio: FilaAnio[] = anios.map((anio) => {
    const valor = (i: number) => {
      const p = series[i]?.puntos.find((x) => String(x.anio) === anio);
      return p === undefined ? '—' : formatearNumero(p.valor, { decimales: 1 });
    };
    return { anio, total: valor(0), publico: valor(1), awg: valor(2), diferencia: valor(3) };
  });

  return (
    <>
      <RowComparison
        titulo="Qué incluye cada medida del gasto en pensiones, según el documento de cada fuente"
        columnas={COLUMNAS}
        filas={filas}
        pie={
          <p>
            La celda recoge lo que dice el documento; cuando no lo dice expresamente, lo indica. Las
            prestaciones de ESSPROS se clasifican por función (vejez, invalidez, supervivientes…),
            no por régimen.
          </p>
        }
      />
      <p>Fuentes de cada columna, en este orden: ESSPROS, Ageing Report y OCDE.</p>
      {MEDIDAS.map(([clave, titulo]) => (
        <SourceLine
          key={clave}
          datos={items.filter((i) => i.id.startsWith(`perimetro-${clave}-`)).map((i) => i.dato)}
          titulo={`Perímetro según ${titulo}`}
        />
      ))}
      <h3>Definición de Eurostat y del Grupo de Trabajo sobre Envejecimiento en España</h3>
      <p>
        La ficha de España del Ageing Report compara el gasto público en pensiones que observa
        Eurostat con el que define el Grupo de Trabajo sobre Envejecimiento (AWG) y publica su
        diferencia. Es la comparación que hace la propia fuente, con un solo documento como origen.
      </p>
      <DataTable
        titulo="Gasto en pensiones de España según Eurostat y según el Grupo de Trabajo sobre Envejecimiento (% del PIB)"
        columnas={COLUMNAS_TABLA_9}
        filas={filasAnio}
        pie={<p>Un guion indica que la tabla de la ficha no da el dato de ese año.</p>}
      />
      <SourceLine
        datos={series.map((s) => s.dato)}
        titulo="Gasto en pensiones de España según Eurostat y según el Grupo de Trabajo sobre Envejecimiento"
      />
    </>
  );
}
