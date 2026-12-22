import * as Plot from '@observablehq/plot';
import { useMemo, type ReactNode } from 'react';
import { Chart } from '../../components/Chart';
import { colorTexto, colorTrazo, type ColorSerie } from '../../components/coloresConcepto';
import type { Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import type { LecturaGrafico } from '../../components/lecturaGrafico';
import type { TipoDato } from '../../components/tiposDato';
import type { Dato } from '../../engine/esquema-datos';
import { formatearNumero } from '../../engine/formato';
import { enUnidadDelEje } from './marcas-grafico';

/** Valores de un sexo, uno por grupo de edad (`null` si la fuente no lo da). */
export interface LadoPiramide {
  readonly valores: readonly (number | null)[];
  readonly color: ColorSerie;
}

interface GraficoPiramideProps {
  readonly titulo: string;
  readonly titular?: string | undefined;
  readonly tipos: readonly TipoDato[];
  readonly descripcion: string;
  /** Rótulos de los grupos de edad, de menor a mayor. */
  readonly grupos: readonly string[];
  readonly tituloGrupo: string;
  /** Hombres a la izquierda y mujeres a la derecha. */
  readonly hombres: LadoPiramide;
  readonly mujeres: LadoPiramide;
  readonly unidadEje: string;
  readonly divisorEje?: number;
  readonly decimales?: number;
  readonly fuentes: Dato | readonly Dato[];
  readonly nota?: ReactNode;
  readonly comoLeerlo: ReactNode;
}

type FilaTabla = { grupo: string; hombres: number | null; mujeres: number | null };

/** Alto (px) de cada grupo de edad y del eje con los rótulos. */
const ALTO_GRUPO = 22;
const ALTO_EJES = 92;

/**
 * Pirámide de edad y sexo (fase UX5, propuesta E9): hombres a la izquierda, mujeres a la derecha y los
 * grupos de menor edad abajo. Las dos mitades comparten escala.
 */
export function GraficoPiramide({
  titulo,
  titular,
  tipos,
  descripcion,
  grupos,
  tituloGrupo,
  hombres,
  mujeres,
  unidadEje,
  divisorEje = 1,
  decimales = 0,
  fuentes,
  nota,
  comoLeerlo,
}: GraficoPiramideProps) {
  const filas = useMemo<FilaTabla[]>(
    () =>
      grupos.map((grupo, i) => ({
        grupo,
        hombres: hombres.valores[i] ?? null,
        mujeres: mujeres.valores[i] ?? null,
      })),
    [grupos, hombres.valores, mujeres.valores],
  );
  const columnas = useMemo<Columna<FilaTabla>[]>(
    () => [
      { clave: 'grupo', titulo: tituloGrupo },
      { clave: 'hombres', titulo: 'Hombres', tipo: 'numero', decimales },
      { clave: 'mujeres', titulo: 'Mujeres', tipo: 'numero', decimales },
    ],
    [tituloGrupo, decimales],
  );
  const lados = useMemo(
    () =>
      [
        { clave: 'hombres', etiqueta: 'Hombres', signo: -1, color: hombres.color },
        { clave: 'mujeres', etiqueta: 'Mujeres', signo: 1, color: mujeres.color },
      ] as const,
    [hombres.color, mujeres.color],
  );

  const lectura = useMemo<LecturaGrafico>(
    () => ({
      eje: 'y',
      unidad: unidadEje,
      posiciones: filas.map((f) => ({
        rotulo: f.grupo,
        desde: f.grupo,
        valores: lados.flatMap((l) => {
          const v = f[l.clave];
          return v === null
            ? []
            : [
                {
                  etiqueta: l.etiqueta,
                  texto: enUnidadDelEje(v, divisorEje, decimales),
                  color: colorTrazo(l.color),
                },
              ];
        }),
      })),
    }),
    [filas, lados, unidadEje, divisorEje, decimales],
  );

  const opciones = useMemo(() => {
    const maximo = Math.max(1, ...filas.flatMap((f) => [f.hombres ?? 0, f.mujeres ?? 0]));
    const barras = lados.flatMap((l) =>
      filas.map((f) => ({
        grupo: f.grupo,
        valor: l.signo * (f[l.clave] ?? 0),
        color: colorTrazo(l.color),
      })),
    );
    return ({ ancho }: { ancho: number }): Plot.PlotOptions => ({
      marginLeft: 76,
      marginRight: 16,
      marginTop: 34,
      marginBottom: 42,
      x: {
        label: null,
        domain: [-maximo * 1.04, maximo * 1.04],
        grid: true,
        ticks: ancho < 520 ? 4 : 8,
        tickFormat: (d: number) =>
          formatearNumero(Math.abs(d) / divisorEje, {
            maxDecimales: maximo / divisorEje < 5 ? 1 : 0,
          }),
      },
      y: { type: 'band', label: null, domain: [...grupos].reverse(), padding: 0.12, tickSize: 0 },
      color: { type: 'identity' },
      marks: [
        Plot.barX(barras, { x: 'valor', y: 'grupo', fill: 'color' }),
        Plot.ruleX([0], { stroke: token('tinta') }),
        ...lados.map((l) =>
          Plot.text([{ x: l.signo * maximo * 0.5, texto: l.etiqueta }], {
            x: 'x',
            text: 'texto',
            frameAnchor: 'top',
            dy: -24,
            fontWeight: 600,
            fontSize: 14,
            fill: colorTexto(l.color),
          }),
        ),
      ],
    });
  }, [filas, lados, grupos, divisorEje]);

  return (
    <div className="bloque-grafico">
      <Chart
        titulo={titulo}
        titular={titular}
        tipos={tipos}
        descripcion={descripcion}
        alto={grupos.length * ALTO_GRUPO + ALTO_EJES}
        opciones={opciones}
        lectura={lectura}
        tabla={{ titulo, columnas, filas }}
        fuentes={fuentes}
        {...(nota === undefined ? {} : { nota })}
        comoLeerlo={comoLeerlo}
      />
    </div>
  );
}
