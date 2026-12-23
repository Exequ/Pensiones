import type { Columna } from '../../../components/DataTable';
import { RowComparison } from '../../../components/RowComparison';
import { SourceLine } from '../../../components/SourceLine';
import { datosAjuste } from './datos-ajuste';
import { NO_SE_INDICA, unir } from './texto';

const PAISES = [
  ['swe', 'Suecia'],
  ['deu', 'Alemania'],
  ['fin', 'Finlandia'],
  ['jpn', 'Japón'],
  ['can', 'Canadá'],
] as const;

type Fila = { pais: string; mecanismo: string; indicador: string; parte: string };
const COLUMNAS: readonly Columna<Fila>[] = [
  { clave: 'pais', titulo: 'País' },
  { clave: 'mecanismo', titulo: 'Mecanismo' },
  { clave: 'indicador', titulo: 'Indicador que lo activa' },
  { clave: 'parte', titulo: 'Qué parte ajusta' },
];

/** Países con mecanismo de ajuste: qué mecanismo, qué indicador lo activa y qué parte ajusta (cotización, pensión o ambas). */
export default function CuerpoAjuste() {
  const { items } = datosAjuste();
  const filas: Fila[] = PAISES.map(([iso, pais]) => {
    const celda = (campo: string) => {
      const elegidos = items.filter((i) => i.id.startsWith(`mfa-${iso}-${campo}-`));
      return elegidos.length === 0 ? NO_SE_INDICA : unir(elegidos);
    };
    return {
      pais,
      mecanismo: celda('mecanismo'),
      indicador: celda('indicador'),
      parte: celda('parte'),
    };
  });
  return (
    <>
      <RowComparison
        titulo="Mecanismos de ajuste automático: Suecia, Alemania, Finlandia, Japón y Canadá"
        columnas={COLUMNAS}
        filas={filas}
        pie={
          <p>
            La tabla describe cada mecanismo tal como lo recoge la fuente. Donde la fuente no da un
            indicador o no dice qué parte ajusta, la celda lo indica.
          </p>
        }
      />
      {PAISES.map(([iso, pais]) => (
        <SourceLine
          key={iso}
          datos={items.filter((i) => i.id.startsWith(`mfa-${iso}-`)).map((i) => i.dato)}
          titulo={`Mecanismo de ajuste de ${pais}`}
        />
      ))}
    </>
  );
}
