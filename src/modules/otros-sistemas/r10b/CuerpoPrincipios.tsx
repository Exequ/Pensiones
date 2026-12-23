import type { Columna } from '../../../components/DataTable';
import { RowComparison } from '../../../components/RowComparison';
import { SourceLine } from '../../../components/SourceLine';
import { datosPrincipios } from './datos-principios';
import { NO_SE_INDICA, unir } from './texto';

const PREGUNTAS = [
  ['q1', '¿Cuenta todas las cotizaciones de la carrera?'],
  ['q2', '¿Tiene en cuenta la esperanza de vida al jubilarse?'],
  ['q3', '¿Con qué índice se revalorizan las bases de cotización?'],
  ['q4', '¿El tipo de cotización especifica qué contingencias cubre?'],
  ['q5', '¿Cómo se revalorizan las pensiones ya causadas?'],
] as const;

const PAISES = [
  ['swe', 'Suecia'],
  ['usa', 'Estados Unidos'],
  ['esp', 'España'],
] as const;

type Fila = { pregunta: string; swe: string; usa: string; esp: string };
const COLUMNAS: readonly Columna<Fila>[] = [
  { clave: 'pregunta', titulo: 'Pregunta' },
  ...PAISES.map(([clave, titulo]): Columna<Fila> => ({ clave, titulo })),
];

/** Cinco preguntas de diseño aplicadas a Suecia, Estados Unidos y España: solo lo que dice la fuente de cada sistema. */
export default function CuerpoPrincipios() {
  const { items } = datosPrincipios();
  const filas: Fila[] = PREGUNTAS.map(([q, texto]) => {
    const celda = (pais: string) => {
      const elegidos = items.filter((i) => i.id.startsWith(`principio-${pais}-${q}-`));
      return elegidos.length === 0 ? NO_SE_INDICA : unir(elegidos);
    };
    return { pregunta: texto, swe: celda('swe'), usa: celda('usa'), esp: celda('esp') };
  });
  return (
    <>
      <RowComparison
        titulo="Cinco preguntas de diseño aplicadas a Suecia, Estados Unidos y España"
        columnas={COLUMNAS}
        filas={filas}
        pie={
          <p>
            Cada celda describe una característica del sistema según su fuente. Las respuestas de
            España proceden de los datos de legislación vigente de esta web (parámetros y
            normativa). Las cinco preguntas son un criterio propio de esta web.
          </p>
        }
      />
      {PAISES.map(([clave, titulo]) => (
        <SourceLine
          key={clave}
          datos={items.filter((i) => i.id.startsWith(`principio-${clave}-`)).map((i) => i.dato)}
          titulo={`Respuestas de ${titulo}`}
        />
      ))}
    </>
  );
}
