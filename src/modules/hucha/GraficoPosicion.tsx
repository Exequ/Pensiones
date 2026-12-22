import * as Plot from '@observablehq/plot';
import { useMemo, type ReactNode } from 'react';
import { Chart, type ContextoGrafico } from '../../components/Chart';
import { colorTrazo, type ColorSerie } from '../../components/coloresConcepto';
import type { Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import type { LecturaGrafico } from '../../components/lecturaGrafico';
import type { Dato } from '../../engine/esquema-datos';
import { formatearNumero } from '../../engine/formato';
import { ANCHO_MARCA_ANIO, TRAZO_ANOTACION } from '../historico/grafico-series';
import { enUnidadDelEje, rotularSeries } from '../historico/marcas-grafico';

/** Importes en millones de euros y eje en miles de millones. */
const DIVISOR = 1000;
const UNIDAD = 'Miles de millones de euros';
const SIN_RUPTURAS: readonly RupturaPosicion[] = [];
/** Anchura del grupo de barras de un año, en años (el resto es hueco entre grupos). */
const ANCHO_GRUPO = 0.84;

type FilaTabla = Record<string, string | number | null>;

/** Componente que se dibuja como barra en cada año. */
export interface ComponenteGrafico {
  readonly clave: string;
  /** Rótulo de la etiqueta directa del gráfico. */
  readonly etiqueta: string;
  /** Cabecera de la columna de la tabla de datos. */
  readonly columnaTabla: string;
  /** Color del concepto. */
  readonly color: ColorSerie;
}

export interface FilaGrafico {
  readonly anio: number;
  /** Valor de cada componente (todos, aunque no se dibuje alguno). */
  readonly valores: Readonly<Record<string, number>>;
  /** Valor de la línea (resultado de la lectura); `null` si no hay ninguno. */
  readonly resultado: number | null;
}

interface GraficoPosicionProps {
  readonly titulo: string;
  readonly titular?: string | undefined;
  readonly descripcion: string;
  readonly componentes: readonly ComponenteGrafico[];
  /** Claves de los componentes que se dibujan (los demás solo figuran en la tabla). */
  readonly activos: readonly string[];
  readonly filas: readonly FilaGrafico[];
  /** Rótulo de la línea y cabecera de su columna de la tabla. */
  readonly etiquetaResultado: string;
  readonly columnaResultado: string;
  /** Texto de la etiqueta cuando no hay ningún componente activo. */
  readonly etiquetaSinResultado?: string;
  readonly fuentes: readonly Dato[];
  readonly nota: ReactNode;
  /** «Cómo leerlo» del gráfico (se pinta después de la figura y en el gráfico ampliado). */
  readonly comoLeerlo: ReactNode;
  readonly alto?: number;
  /**
   * Rupturas de serie por cambio de documento de origen de uno de los componentes: años desde los
   * que cambia la fuente. Se dibuja una regla vertical con su rótulo.
   */
  readonly rupturas?: readonly RupturaPosicion[];
  /** Columna extra de la tabla con el documento de origen de las transferencias de cada año. */
  readonly columnaOrigen?: {
    readonly titulo: string;
    readonly porAnio: ReadonlyMap<number, string>;
  };
}

export interface RupturaPosicion {
  readonly anio: number;
  readonly etiqueta: string;
}

/**
 * Barras de los componentes activos (posiciones fijas por año, para que no se muevan al marcar o
 * desmarcar) y línea con el resultado de la lectura. Eje de valores en miles de millones de euros;
 * admite valores negativos. La tabla de datos lleva todos los componentes y el resultado.
 */
export function GraficoPosicion({
  titulo,
  titular,
  descripcion,
  componentes,
  activos,
  filas,
  etiquetaResultado,
  columnaResultado,
  etiquetaSinResultado = 'Ningún componente seleccionado',
  fuentes,
  nota,
  comoLeerlo,
  alto = 380,
  rupturas = SIN_RUPTURAS,
  columnaOrigen,
}: GraficoPosicionProps) {
  const tabla = useMemo(() => {
    const columnas: Columna<FilaTabla>[] = [
      { clave: 'anio', titulo: 'Año' },
      ...componentes.map((c) => ({
        clave: c.clave,
        titulo: c.columnaTabla,
        tipo: 'numero' as const,
        decimales: 0,
      })),
      { clave: 'resultado', titulo: columnaResultado, tipo: 'numero' as const, decimales: 0 },
      ...(columnaOrigen === undefined ? [] : [{ clave: 'origen', titulo: columnaOrigen.titulo }]),
    ];
    const datos: FilaTabla[] = filas.map((f) => ({
      anio: String(f.anio),
      ...Object.fromEntries(componentes.map((c) => [c.clave, f.valores[c.clave] ?? null])),
      resultado: f.resultado,
      ...(columnaOrigen === undefined ? {} : { origen: columnaOrigen.porAnio.get(f.anio) ?? null }),
    }));
    return { columnas, filas: datos };
  }, [filas, componentes, columnaResultado, columnaOrigen]);

  const lectura = useMemo<LecturaGrafico>(
    () => ({
      unidad: UNIDAD,
      posiciones: filas.map((f) => ({
        rotulo: String(f.anio),
        desde: f.anio - ANCHO_GRUPO / 2,
        hasta: f.anio + ANCHO_GRUPO / 2,
        valores: [
          ...componentes
            .filter((c) => activos.includes(c.clave))
            .map((c) => ({
              etiqueta: c.etiqueta,
              texto: enUnidadDelEje(f.valores[c.clave] ?? 0, DIVISOR, 1),
              color: colorTrazo(c.color),
            })),
          ...(f.resultado === null
            ? []
            : [
                {
                  etiqueta: etiquetaResultado,
                  texto: enUnidadDelEje(f.resultado, DIVISOR, 1),
                  color: token('tinta'),
                  valor: f.resultado,
                },
              ]),
        ],
      })),
    }),
    [filas, componentes, activos, etiquetaResultado],
  );

  const opciones = useMemo(
    () =>
      ({ ancho, alto: altoGrafico }: ContextoGrafico): Plot.PlotOptions => {
        const estrecho = ancho < 520;
        const mostrados = componentes.filter((c) => activos.includes(c.clave));
        const barras = filas.flatMap((f) =>
          componentes.flatMap((c, i) => {
            if (!activos.includes(c.clave)) return [];
            const desde = f.anio - ANCHO_GRUPO / 2 + (i * ANCHO_GRUPO) / componentes.length;
            return [
              {
                desde,
                hasta: desde + ANCHO_GRUPO / componentes.length,
                valor: f.valores[c.clave] ?? 0,
                fill: colorTrazo(c.color),
              },
            ];
          }),
        );
        const resultados = filas.flatMap((f) =>
          f.resultado === null ? [] : [{ anio: f.anio, valor: f.resultado }],
        );
        const valores = [...barras.map((b) => b.valor), ...resultados.map((s) => s.valor)];
        const margenIzquierdo = estrecho ? 56 : 68;
        // Los componentes se mueven con el selector: su nombre y su último valor van siempre arriba.
        const ultima = filas.at(-1);
        const enTexto = (v: number) => enUnidadDelEje(v, DIVISOR, 1);
        const {
          dominio: dominioY,
          marcas: etiquetas,
          techo,
        } = rotularSeries({
          rotulos: [
            ...mostrados.map((c) => ({
              nombre: c.etiqueta,
              ultimo: ultima === undefined ? '' : enTexto(ultima.valores[c.clave] ?? 0),
              altura: 0,
              color: c.color,
              glifo: '■',
            })),
            {
              nombre: mostrados.length === 0 ? etiquetaSinResultado : etiquetaResultado,
              ultimo:
                mostrados.length === 0 || ultima === undefined || ultima.resultado === null
                  ? ''
                  : enTexto(ultima.resultado),
              altura: 0,
              color: 'tinta' as const,
              glifo: mostrados.length === 0 ? '' : '━',
            },
          ],
          valores: [valores.length === 0 ? [0] : valores],
          incluirCero: true,
          ancho,
          alto: altoGrafico,
          margenIzquierdo,
          alLado: false,
        });
        const anios = filas.map((f) => f.anio);
        const primero = Math.min(...anios);
        const ultimo = Math.max(...anios);
        // Un año de cada varios, los que caben sin pisarse.
        const hueco = (ancho - margenIzquierdo - 24) / Math.max(1, anios.length);
        const paso = Math.max(1, Math.ceil(ANCHO_MARCA_ANIO / hueco));
        return {
          marginLeft: margenIzquierdo,
          marginRight: 24,
          y: {
            label: UNIDAD,
            domain: dominioY,
            grid: true,
            ticks: 5,
            tickFormat: (v: number) => formatearNumero(v / DIVISOR, { maxDecimales: 0 }),
          },
          x: {
            type: 'linear',
            label: null,
            domain: [primero - 0.6, ultimo + 0.6],
            ticks: anios.filter((_, i) => i % paso === 0),
            tickFormat: (a: number) => String(a),
            line: true,
          },
          color: { type: 'identity' },
          marks: [
            Plot.ruleY([0], { stroke: token('tinta') }),
            Plot.rectY(barras, { x1: 'desde', x2: 'hasta', y: 'valor', fill: 'fill' }),
            ...(resultados.length > 1
              ? [
                  Plot.line(resultados, {
                    x: 'anio',
                    y: 'valor',
                    stroke: token('tinta'),
                    strokeWidth: 2,
                  }),
                ]
              : []),
            Plot.dot(resultados, {
              x: 'anio',
              y: 'valor',
              stroke: token('tinta'),
              fill: token('papel'),
              r: 4,
            }),
            ...(rupturas.length === 0
              ? []
              : [
                  Plot.ruleX(
                    rupturas.map((r) => r.anio - 0.5),
                    {
                      stroke: token('acento'),
                      strokeDasharray: TRAZO_ANOTACION,
                      insetTop: techo,
                    },
                  ),
                  Plot.text(
                    rupturas.map((r) => ({ x: r.anio - 0.5, texto: r.etiqueta })),
                    {
                      x: 'x',
                      text: 'texto',
                      frameAnchor: 'middle',
                      dy: -24,
                      dx: -6,
                      textAnchor: 'end',
                      fill: token('acento'),
                      fontWeight: 600,
                      stroke: token('papel'),
                      strokeWidth: 3,
                      paintOrder: 'stroke',
                    },
                  ),
                ]),
            ...etiquetas,
          ],
        };
      },
    [filas, componentes, activos, etiquetaResultado, etiquetaSinResultado, rupturas],
  );

  return (
    <Chart
      titulo={titulo}
      titular={titular}
      tipos={['observado', 'calculo']}
      lectura={lectura}
      descripcion={descripcion}
      alto={alto}
      opciones={opciones}
      tabla={{ titulo, columnas: tabla.columnas, filas: tabla.filas }}
      fuentes={fuentes}
      nota={nota}
      comoLeerlo={comoLeerlo}
    />
  );
}
