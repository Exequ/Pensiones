import * as Plot from '@observablehq/plot';
import { useMemo, type ReactNode } from 'react';
import { Chart, type ContextoGrafico } from '../../components/Chart';
import { colorArea, colorTrazo, type ColorSerie } from '../../components/coloresConcepto';
import type { Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import type { LecturaGrafico } from '../../components/lecturaGrafico';
import type { TipoDato } from '../../components/tiposDato';
import type { Dato } from '../../engine/esquema-datos';
import { formatearNumero } from '../../engine/formato';
import type { PuntoAnual } from '../../engine/series-historicas';
import {
  GLIFOS_LINEA,
  colocarEtiquetaRegla,
  TRAZO_ANOTACION,
  TRAZO_PROYECTADO,
  TRAZOS,
  ANCHO_CARACTER_ETIQUETA,
  marcasDeTextos,
  ticksAnuales,
} from './grafico-series';
import {
  enUnidadDelEje,
  lineaEnPx,
  marcasDeHitos,
  MARGEN_INFERIOR,
  MARGEN_SUPERIOR,
  puntoFinal,
  rotularSeries,
  type HitoGrafico,
} from './marcas-grafico';
import { colocarRotulos, repartirEnFilas } from './rotulos-reglas';

export interface SerieGrafico {
  /** Clave estable (columna de la tabla de datos). */
  readonly clave: string;
  /** Etiqueta directa del gráfico y cabecera de la tabla. */
  readonly etiqueta: string;
  readonly puntos: readonly PuntoAnual[];
  /** Color del concepto, el mismo en toda la web (`coloresConcepto.ts`). */
  readonly color: ColorSerie;
  /** Rellena el área entre la línea y el cero con el tono claro del color. */
  readonly area?: boolean;
  /** La serie es una proyección: trazo discontinuo. */
  readonly proyectada?: boolean;
}

/** Hecho que se señala sobre una serie anual de líneas: una letra en el eje y una regla vertical. */
export interface AnotacionGrafico {
  readonly anio: number;
  /** Letra que remite a la tabla de anotaciones («a», «b»…). */
  readonly letra: string;
}

/**
 * Ruptura de serie: año desde el que cambia el documento de origen. Se dibuja una regla vertical
 * entre el año anterior y este, con su rótulo (solo en gráficos de líneas con eje de años).
 */
export interface RupturaGrafico {
  readonly anio: number;
  readonly etiqueta: string;
}

export type TipoGrafico = 'lineas' | 'barras-apiladas' | 'barras-agrupadas';

const ALTO_ETIQUETA = 18;
/** Tamaño (px) del texto de los gráficos (`estiloGrafico`) y separación de la etiqueta del eje. */
const TAMANO_ETIQUETA = 13;
const DESPLAZAMIENTO_ETIQUETA = 6;
/** Posición de una barra agrupada en el eje: su año y el puesto de su serie en el grupo. */
const posicionDeBarra = (anio: number, puesto: number): string =>
  `${String(anio)}|${String(puesto)}`;
/** Ancho (px) que necesita un año abreviado («’33») para no pisar al siguiente. */
const ANCHO_ANIO_CORTO = 24;
/** Espacio (px) que necesita encima el rótulo de un hito que marca un máximo. */
const RESERVA_HITO = 26;

export interface GraficoSeriesProps {
  titulo: string;
  /** Resultado del gráfico en pocas palabras, calculado con sus datos (`undefined` si no lo hay). */
  titular?: string | undefined;
  /** Qué son las cifras: dato observado, cálculo de la web o proyección. */
  tipos: readonly TipoDato[];
  /** Qué mide y en qué unidad. */
  descripcion: string;
  series: readonly SerieGrafico[];
  tipo?: TipoGrafico;
  /** Etiqueta del eje vertical (unidad). */
  unidadEje: string;
  /** Divisor de los valores en el eje (p. ej. 1.000.000 para «millones»). */
  divisorEje?: number;
  /** Decimales de la tabla de datos. */
  decimales?: number;
  /** Decimales de las marcas del eje. */
  decimalesEje?: number;
  fuentes: Dato | readonly Dato[];
  /** Nota de definición o de confianza bajo el gráfico. */
  nota?: ReactNode;
  /** «Cómo leerlo»: qué mide, qué significa subir o bajar y qué no dice. */
  comoLeerlo: ReactNode;
  alto?: number;
  /** Fuerza el cero en el eje vertical (por defecto, sí para barras). */
  incluirCero?: boolean;
  /**
   * Eje horizontal categórico (p. ej., grupos de edad): los puntos usan como `anio` la posición en
   * esta lista. Para líneas y barras apiladas.
   */
  etiquetasX?: readonly string[];
  /** Cabecera de la primera columna de la tabla (por defecto, «Año»). */
  tituloX?: string;
  /** Anotaciones sobre el eje de años; solo para líneas con eje de años. */
  anotaciones?: readonly AnotacionGrafico[];
  /** Rupturas de serie por cambio de fuente; solo para líneas con eje de años. */
  rupturas?: readonly RupturaGrafico[];
  /** Momentos que explica el texto de la página; solo para líneas con eje de años. */
  hitos?: readonly HitoGrafico[];
  /** Líneas en escalones: el valor cambia de golpe cada año (edades y periodos legales). */
  escalones?: boolean;
  /** Claves de dos series: sombrea la diferencia entre ellas. */
  diferenciaEntre?: readonly [string, string];
  /** Texto de un valor del eje, si no es un número con su unidad (p. ej., «65 años»). */
  formatoValor?: ((valor: number) => string) | undefined;
  /** Marcas del eje vertical, si no bastan las automáticas. */
  ticksY?: readonly number[] | undefined;
  /** Ancho en la página: el de la columna de texto o el de todo el contenedor. */
  ancho?: 'columna' | 'completo';
  /** Dibujo de apoyo sobre el gráfico (la fila de personas). */
  apoyo?: ReactNode;
}

type FilaTabla = Record<string, string | number | null>;

/**
 * Gráfico de series anuales con el estilo de la casa: líneas o barras, cada serie con su nombre y su
 * último valor al lado (en una lista, con trazo distinto, en pantallas estrechas), lectura punto a
 * punto, tabla de datos equivalente, fuente y «Cómo leerlo».
 */
export function GraficoSeries({
  titulo,
  titular,
  tipos,
  descripcion,
  series,
  tipo = 'lineas',
  unidadEje,
  divisorEje = 1,
  decimales = 0,
  decimalesEje = 0,
  fuentes,
  nota,
  comoLeerlo,
  alto = 340,
  incluirCero,
  etiquetasX,
  tituloX = 'Año',
  anotaciones,
  rupturas,
  hitos,
  escalones = false,
  diferenciaEntre,
  formatoValor,
  ticksY,
  ancho: anchoBloque = 'columna',
  apoyo,
}: GraficoSeriesProps) {
  const cero = incluirCero ?? tipo !== 'lineas';

  const anios = useMemo(
    () => [...new Set(series.flatMap((s) => s.puntos.map((p) => p.anio)))].sort((a, b) => a - b),
    [series],
  );
  const filas = useMemo(() => {
    const porSerie = series.map((s) => new Map(s.puntos.map((p) => [p.anio, p.valor])));
    return anios.map((anio): FilaTabla => {
      const fila: FilaTabla = { anio: etiquetasX?.[anio] ?? String(anio) };
      series.forEach((s, i) => {
        const valor = porSerie[i]?.get(anio);
        fila[s.clave] =
          valor === undefined ? null : formatoValor === undefined ? valor : formatoValor(valor);
      });
      return fila;
    });
  }, [series, etiquetasX, anios, formatoValor]);

  const columnas = useMemo<Columna<FilaTabla>[]>(
    () => [
      { clave: 'anio', titulo: tituloX },
      ...series.map((s) => ({
        clave: s.clave,
        titulo: s.etiqueta,
        ...(formatoValor === undefined ? { tipo: 'numero' as const, decimales } : {}),
      })),
    ],
    [series, decimales, tituloX, formatoValor],
  );

  const lectura = useMemo<LecturaGrafico>(() => {
    const leer = formatoValor ?? ((v: number) => enUnidadDelEje(v, divisorEje, decimales));
    return {
      unidad: unidadEje,
      posiciones: anios.map((anio) => ({
        rotulo: etiquetasX?.[anio] ?? String(anio),
        desde: tipo === 'barras-agrupadas' ? posicionDeBarra(anio, 0) : anio,
        ...(tipo === 'barras-agrupadas' ? { hasta: posicionDeBarra(anio, series.length - 1) } : {}),
        valores: series.flatMap((s) => {
          const punto = s.puntos.find((p) => p.anio === anio);
          return punto === undefined
            ? []
            : [
                {
                  etiqueta: s.etiqueta,
                  texto: leer(punto.valor),
                  color: colorTrazo(s.color),
                  ...(tipo === 'lineas' ? { valor: punto.valor } : {}),
                },
              ];
        }),
      })),
    };
  }, [anios, series, tipo, etiquetasX, unidadEje, divisorEje, decimales, formatoValor]);

  const opciones = useMemo(() => {
    const leer = formatoValor ?? ((v: number) => enUnidadDelEje(v, divisorEje, decimales));
    const ultimoAnio = anios.at(-1) ?? 0;
    const conArea = series.some((s) => s.area === true);
    // Último valor junto al nombre: solo con eje de años. Si la serie acaba antes, con su año.
    const rotulos = series.map((s, i) => {
      const ultimo = s.puntos.at(-1);
      const sinValor = ultimo === undefined || (etiquetasX !== undefined && tipo === 'lineas');
      const posicion = etiquetasX?.[ultimo?.anio ?? 0] ?? String(ultimo?.anio);
      const acumulado =
        tipo === 'barras-apiladas'
          ? series
              .slice(0, i)
              .reduce((n, o) => n + (o.puntos.find((p) => p.anio === ultimoAnio)?.valor ?? 0), 0)
          : 0;
      return {
        nombre: s.etiqueta,
        ultimo: sinValor
          ? ''
          : `${leer(ultimo.valor)}${ultimo.anio === ultimoAnio && tipo !== 'barras-agrupadas' && etiquetasX === undefined ? '' : ` (${posicion})`}`,
        altura: acumulado + (ultimo?.valor ?? 0) / (tipo === 'barras-apiladas' ? 2 : 1),
        color: s.color,
        glifo: tipo === 'lineas' ? (GLIFOS_LINEA[i] ?? '━') : '■',
      };
    });
    return ({ ancho, alto: altoGrafico }: ContextoGrafico): Plot.PlotOptions => {
      const estrecho = ancho < 520;
      const margenIzquierdo = estrecho && formatoValor === undefined ? 56 : 68;
      const reservaHitos = (hitos ?? []).some((h) => h.forma === 'punto') ? RESERVA_HITO : 0;
      const rotular = (reservaArriba: number) =>
        rotularSeries({
          rotulos,
          valores: series.map((s) => s.puntos.map((p) => p.valor)),
          apilado: tipo === 'barras-apiladas',
          incluirCero: cero || conArea,
          ancho,
          alto: altoGrafico,
          margenIzquierdo,
          reservaArriba: reservaArriba + reservaHitos,
          alLado: tipo !== 'barras-agrupadas',
        });
      const { margenDerecho: margenEtiquetas, techo } = rotular(0);
      const margenDerecho = margenEtiquetas ?? (etiquetasX ? 40 : 24);
      const minimo = Math.min(...anios);
      const maximo = Math.max(...anios);
      const anchoTrazado = ancho - margenIzquierdo - margenDerecho;
      const altoTrazado = altoGrafico - MARGEN_SUPERIOR - MARGEN_INFERIOR;
      const xDe = (anio: number) => ((anio - minimo) / Math.max(1, maximo - minimo)) * anchoTrazado;
      const lineasCon = (reserva: number) => {
        const trazado = {
          ancho: anchoTrazado,
          alto: altoTrazado,
          dominioX: [minimo, maximo] as const,
          dominioY: rotular(reserva).dominio,
        };
        return series.flatMap((s) => lineaEnPx(s.puntos, trazado, escalones));
      };
      // Rótulos de las rupturas: no salen del gráfico (fase R17b) ni tapan líneas (fase UX7).
      // Cada uno se queda entre las reglas vecinas.
      const conRuptura = tipo === 'lineas' ? (rupturas ?? []) : [];
      const reglas = conRuptura.map((r) => xDe(r.anio - 0.5));
      const rotulosRuptura = conRuptura.map((r) => {
        const x = xDe(r.anio - 0.5);
        const final = anchoTrazado + (margenEtiquetas === null ? margenDerecho : 0);
        const { lado, lineas } = colocarEtiquetaRegla(
          r.etiqueta,
          x - Math.max(0, ...reglas.filter((o) => o < x)) - DESPLAZAMIENTO_ETIQUETA - 2,
          Math.min(final, ...reglas.filter((o) => o > x)) - x - DESPLAZAMIENTO_ETIQUETA - 2,
        );
        const largo =
          Math.max(...lineas.map((l) => l.length)) * ANCHO_CARACTER_ETIQUETA +
          DESPLAZAMIENTO_ETIQUETA;
        return {
          anio: r.anio - 0.5,
          texto: lineas.join('\n'),
          lado,
          caja: {
            x0: lado === 'izquierda' ? x - largo : x,
            x1: lado === 'izquierda' ? x : x + largo,
            alto: lineas.length * ALTO_ETIQUETA,
          },
        };
      });
      const { reserva, arriba: alturasRuptura } = colocarRotulos({
        cajas: rotulosRuptura.map((r) => r.caja),
        lineasCon,
        altoTrazado,
        techo,
      });
      const { dominio: dominioY, marcas: etiquetas } = rotular(reserva);
      const base: Plot.PlotOptions = {
        marginLeft: margenIzquierdo,
        marginRight: margenDerecho,
        y: {
          label: unidadEje,
          domain: dominioY,
          grid: true,
          ticks: ticksY === undefined ? 5 : [...ticksY],
          tickFormat:
            formatoValor ??
            ((d: number) => formatearNumero(d / divisorEje, { maxDecimales: decimalesEje })),
        },
        color: { type: 'identity' },
      };
      if (tipo === 'lineas') {
        const curva = escalones ? 'step-after' : 'linear';
        // Con las etiquetas al lado basta el color; en la lista de arriba, cada serie lleva su trazo.
        const trazo = (s: SerieGrafico, i: number) =>
          s.proyectada === true
            ? TRAZO_PROYECTADO
            : margenEtiquetas === null
              ? (TRAZOS[i] ?? 'none')
              : 'none';
        const filasDeLetras = repartirEnFilas(
          (anotaciones ?? []).map((a) => ({
            x0: xDe(a.anio) + 6,
            x1: xDe(a.anio) + 6 + a.letra.length * ANCHO_CARACTER_ETIQUETA,
            alto: ALTO_ETIQUETA,
          })),
        );
        const valorDe = (clave: string, anio: number) =>
          series.find((s) => s.clave === clave)?.puntos.find((p) => p.anio === anio)?.valor;
        const diferencia =
          diferenciaEntre === undefined
            ? []
            : anios.flatMap((anio) => {
                const a = valorDe(diferenciaEntre[0], anio);
                const b = valorDe(diferenciaEntre[1], anio);
                return a === undefined || b === undefined ? [] : [{ anio, a, b }];
              });
        return {
          ...base,
          x: {
            type: 'linear',
            label: null,
            domain: [minimo, maximo],
            ticks: etiquetasX
              ? // Solo las posiciones con datos: el eje empieza en la primera.
                marcasDeTextos(
                  etiquetasX.slice(minimo, maximo + 1),
                  anchoTrazado,
                  estrecho ? 4 : 8,
                ).map((i) => i + minimo)
              : ticksAnuales(minimo, maximo, estrecho ? 4 : 8, anchoTrazado),
            tickFormat: (d: number) => etiquetasX?.[d] ?? String(d),
            line: true,
          },
          marks: [
            ...series
              .filter((s) => s.area === true)
              .map((s) =>
                Plot.areaY(s.puntos, {
                  x: 'anio',
                  y1: 0,
                  y2: 'valor',
                  fill: colorArea(s.color),
                  curve: curva,
                }),
              ),
            ...(diferencia.length > 1
              ? [
                  Plot.areaY(diferencia, {
                    x: 'anio',
                    y1: 'a',
                    y2: 'b',
                    fill: token('filete'),
                    fillOpacity: 0.6,
                  }),
                ]
              : []),
            ...(cero || (dominioY[0] < 0 && dominioY[1] > 0)
              ? [Plot.ruleY([0], { stroke: token('tinta') })]
              : []),
            ...series.map((s, i) =>
              s.puntos.length > 1
                ? Plot.line(s.puntos, {
                    x: 'anio',
                    y: 'valor',
                    stroke: colorTrazo(s.color),
                    strokeWidth: 2.5,
                    strokeDasharray: trazo(s, i),
                    curve: curva,
                  })
                : Plot.dot(s.puntos, {
                    x: 'anio',
                    y: 'valor',
                    stroke: colorTrazo(s.color),
                    r: 4,
                  }),
            ),
            ...(etiquetasX === undefined ? series.map((s) => puntoFinal(s.puntos, s.color)) : []),
            ...(anotaciones === undefined || anotaciones.length === 0
              ? []
              : [
                  Plot.ruleX(
                    anotaciones.map((a) => a.anio),
                    {
                      stroke: token('apagado'),
                      strokeDasharray: TRAZO_ANOTACION,
                      insetTop: techo,
                    },
                  ),
                  // Las letras de años seguidos van en filas distintas si se pisarían.
                  ...anotaciones.map((a, i) =>
                    Plot.text([a], {
                      x: 'anio',
                      text: 'letra',
                      frameAnchor: 'bottom',
                      dy: -6 - (filasDeLetras[i] ?? 0) * ALTO_ETIQUETA,
                      dx: 6,
                      textAnchor: 'start',
                      fill: token('tinta'),
                      fontWeight: 600,
                    }),
                  ),
                ]),
            ...(rotulosRuptura.length === 0
              ? []
              : [
                  Plot.ruleX(
                    rotulosRuptura.map((r) => r.anio),
                    {
                      stroke: token('acento'),
                      strokeDasharray: TRAZO_ANOTACION,
                      insetTop: techo,
                    },
                  ),
                  ...rotulosRuptura.map((r, i) =>
                    Plot.text([r], {
                      x: 'anio',
                      text: 'texto',
                      frameAnchor: 'top',
                      dy: (alturasRuptura[i] ?? 0) + 2,
                      dx:
                        r.lado === 'izquierda' ? -DESPLAZAMIENTO_ETIQUETA : DESPLAZAMIENTO_ETIQUETA,
                      textAnchor: r.lado === 'izquierda' ? 'end' : 'start',
                      lineAnchor: 'top',
                      lineHeight: ALTO_ETIQUETA / TAMANO_ETIQUETA,
                      fill: token('acento'),
                      fontWeight: 600,
                      stroke: token('papel'),
                      strokeWidth: 3,
                      paintOrder: 'stroke',
                    }),
                  ),
                ]),
            ...marcasDeHitos(hitos ?? [], valorDe, dominioY, [minimo, maximo], ancho, {
              ancho: anchoTrazado,
              alto: altoTrazado,
              techo,
              lineas: lineasCon(reserva),
            }),
            ...etiquetas,
          ],
        };
      }
      // Barras: x ordinal por año; apiladas (una barra por año) o agrupadas (una por serie).
      const largos = series.flatMap((s) =>
        s.puntos.map((p) => ({
          anio: p.anio,
          valor: p.valor,
          clave: s.etiqueta,
          color: colorTrazo(s.color),
        })),
      );
      // Con muchas barras, el año se abrevia («’33») para que las etiquetas no se pisen.
      const hueco = anchoTrazado / Math.max(1, anios.length);
      const formatoAnio = (a: number) =>
        etiquetasX?.[a] ?? (hueco < 40 ? `’${String(a).slice(2)}` : String(a));
      if (tipo === 'barras-apiladas') {
        const paso = etiquetasX
          ? Math.ceil(76 / hueco)
          : Math.max(1, Math.ceil(ANCHO_ANIO_CORTO / hueco));
        return {
          ...base,
          x: {
            type: 'band',
            label: null,
            ticks: anios.filter((_, i) => i % paso === 0),
            tickFormat: formatoAnio,
            line: true,
          },
          marks: [
            Plot.barY(largos, { x: 'anio', y: 'valor', fill: 'color' }),
            Plot.ruleY([0], { stroke: token('tinta') }),
            ...etiquetas,
          ],
        };
      }
      // Barras agrupadas: una posición por (año, serie) más un hueco entre años; la etiqueta del año
      // va en la barra central de cada grupo. No se usan facetas: así las etiquetas directas no se
      // repiten en cada grupo.
      const n = series.length;
      const central = Math.floor(n / 2);
      const posiciones = anios.flatMap((anio, i) => [
        ...series.map((_, j) => posicionDeBarra(anio, j)),
        ...(i < anios.length - 1 ? [`${String(anio)}|hueco`] : []),
      ]);
      // Si los grupos quedan muy juntos, solo se etiqueta un año de cada varios.
      const salto = Math.max(1, Math.ceil(ANCHO_ANIO_CORTO / hueco));
      const centrales = anios
        .filter((_, i) => i % salto === 0)
        .map((anio) => posicionDeBarra(anio, central));
      const indiceSerie = new Map(series.map((s, j) => [s.etiqueta, j]));
      const barras = largos.map((l) => ({
        ...l,
        posicion: posicionDeBarra(l.anio, indiceSerie.get(l.clave) ?? 0),
      }));
      return {
        ...base,
        x: {
          type: 'band',
          label: null,
          domain: posiciones,
          ticks: centrales,
          tickSize: 0,
          tickFormat: (k: string) => formatoAnio(Number(k.split('|')[0])),
          padding: 0.08,
          line: true,
        },
        marks: [
          Plot.barY(barras, { x: 'posicion', y: 'valor', fill: 'color' }),
          Plot.ruleY([0], { stroke: token('tinta') }),
          ...etiquetas,
        ],
      };
    };
  }, [
    series,
    anios,
    tipo,
    cero,
    unidadEje,
    divisorEje,
    decimales,
    decimalesEje,
    etiquetasX,
    anotaciones,
    rupturas,
    hitos,
    escalones,
    diferenciaEntre,
    formatoValor,
    ticksY,
  ]);

  return (
    <div
      className={
        anchoBloque === 'completo' ? 'bloque-grafico bloque-grafico--completo' : 'bloque-grafico'
      }
    >
      <Chart
        titulo={titulo}
        titular={titular}
        tipos={tipos}
        descripcion={descripcion}
        alto={alto}
        opciones={opciones}
        lectura={lectura}
        tabla={{ titulo, columnas, filas }}
        fuentes={fuentes}
        {...(nota === undefined ? {} : { nota })}
        comoLeerlo={comoLeerlo}
        apoyo={apoyo}
      />
    </div>
  );
}
