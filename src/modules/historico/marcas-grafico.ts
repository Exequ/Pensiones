/**
 * Marcas comunes de los gráficos de series (`GraficoSeries` y `GraficoProyeccion`): etiquetas directas
 * con el último valor, momentos señalados y valores en la unidad del eje (fase UX5).
 */
import * as Plot from '@observablehq/plot';
import { colorTexto, colorTrazo, type ColorSerie } from '../../components/coloresConcepto';
import { token } from '../../components/estiloGrafico';
import {
  ALTO_LINEA_ETIQUETA,
  etiquetasAlLado,
  partirEnLineas,
  SEPARACION_ETIQUETA,
} from '../../engine/etiquetas-lineas';
import { formatearNumero } from '../../engine/formato';
import type { PuntoAnual } from '../../engine/series-historicas';
import { ANCHO_CARACTER_ETIQUETA, tramoDelEje } from './grafico-series';
import { estaLibre, recorrerLinea, type PuntoPx } from './rotulos-reglas';

/** Márgenes verticales de los gráficos de series. */
export const MARGEN_SUPERIOR = 24;
export const MARGEN_INFERIOR = 36;
/** Alto (px) de cada línea de la lista de series que va sobre el gráfico en pantallas estrechas. */
const ALTO_LISTA = 18;
const TAMANO_ETIQUETA = 13;
const MARGEN_ETIQUETA = 6;

/** Decimales con los que se lee un valor en la unidad del eje. */
const decimalesDeLectura = (divisor: number, decimales: number): number =>
  divisor >= 1_000_000 ? 2 : divisor > 1 ? 1 : decimales;

/** Valor en la unidad del eje («66,8» si el eje va en miles de millones). */
export const enUnidadDelEje = (valor: number, divisor: number, decimales: number): string =>
  formatearNumero(valor / divisor, { decimales: decimalesDeLectura(divisor, decimales) });

/** Tamaño del trazado y tramo de cada eje, para pasar valores a píxeles. */
interface Trazado {
  readonly ancho: number;
  readonly alto: number;
  readonly dominioX: readonly [number, number];
  readonly dominioY: readonly [number, number];
}

/** Píxeles por los que pasa la línea de una serie. */
export const lineaEnPx = (
  puntos: readonly PuntoAnual[],
  { ancho, alto, dominioX, dominioY }: Trazado,
  escalones = false,
): PuntoPx[] =>
  recorrerLinea(
    puntos.map((p) => ({
      x: ((p.anio - dominioX[0]) / Math.max(1, dominioX[1] - dominioX[0])) * ancho,
      y: ((dominioY[1] - p.valor) / (dominioY[1] - dominioY[0])) * alto,
    })),
    escalones,
  );

export interface SerieRotulada {
  readonly nombre: string;
  /** Último valor ya formateado (vacío si el eje no es de años). */
  readonly ultimo: string;
  /** Valor a cuya altura va la etiqueta. */
  readonly altura: number;
  readonly color: ColorSerie;
  /** Dibujo del trazo o de la barra en la lista de pantallas estrechas. */
  readonly glifo: string;
}

interface OpcionesRotulos {
  readonly rotulos: readonly SerieRotulada[];
  /** Valores de cada serie, para el tramo del eje. */
  readonly valores: readonly (readonly number[])[];
  readonly apilado?: boolean;
  readonly incluirCero: boolean;
  readonly ancho: number;
  readonly alto: number;
  readonly margenIzquierdo: number;
  /** Espacio (px) que se deja libre arriba, además de la lista de series. */
  readonly reservaArriba?: number;
  /** `false` obliga a la lista de arriba (barras agrupadas: no hay un final de línea). */
  readonly alLado?: boolean;
}

export interface RotulosColocados {
  readonly dominio: [number, number];
  /** Margen derecho que ocupan las etiquetas, o `null` si van en la lista de arriba. */
  readonly margenDerecho: number | null;
  /** Alto (px) de la lista de arriba; cero si las etiquetas van al lado. */
  readonly techo: number;
  readonly marcas: Plot.Markish[];
}

/**
 * Nombre y último valor de cada serie junto al final de su línea; si el gráfico es estrecho o no
 * caben, en una lista sobre el trazado, para la que el eje deja sitio.
 */
export function rotularSeries({
  rotulos,
  valores,
  apilado = false,
  incluirCero,
  ancho,
  alto,
  margenIzquierdo,
  reservaArriba = 0,
  alLado = true,
}: OpcionesRotulos): RotulosColocados {
  const altoTrazado = alto - MARGEN_SUPERIOR - MARGEN_INFERIOR;
  const tramo = (reserva: number) =>
    tramoDelEje({
      series: valores,
      apilado,
      incluirCero,
      alturaReservadaPx: reserva,
      alturaTotalPx: altoTrazado,
    });
  const dominio = tramo(6 + reservaArriba);
  const colocadas = alLado
    ? etiquetasAlLado(
        rotulos.map((r) => ({
          nombre: r.nombre,
          valor: r.ultimo,
          y: ((dominio[1] - r.altura) / (dominio[1] - dominio[0])) * altoTrazado,
        })),
        ancho,
        altoTrazado,
      )
    : null;
  if (colocadas !== null) {
    const texto = {
      frameAnchor: 'top-right',
      textAnchor: 'start',
      lineAnchor: 'top',
      dx: SEPARACION_ETIQUETA,
      lineHeight: ALTO_LINEA_ETIQUETA / TAMANO_ETIQUETA,
    } as const;
    return {
      dominio,
      margenDerecho: colocadas.margen,
      techo: 0,
      marcas: colocadas.etiquetas.flatMap((e, i) => {
        const color = colorTexto(rotulos[i]?.color ?? 'tinta');
        return [
          Plot.text([e.lineas.join('\n')], {
            ...texto,
            dy: e.arriba,
            fill: color,
            fontWeight: 600,
          }),
          ...(e.valor === ''
            ? []
            : [
                Plot.text([e.valor], {
                  ...texto,
                  dy: e.arriba + e.lineas.length * ALTO_LINEA_ETIQUETA,
                  fill: color,
                  fontWeight: 800,
                }),
              ]),
        ];
      }),
    };
  }
  // Fase R17b: cada etiqueta cabe en el ancho del gráfico; si no, ocupa varias líneas.
  const maxCaracteres = Math.floor(
    (ancho - margenIzquierdo - MARGEN_ETIQUETA - 4) / ANCHO_CARACTER_ETIQUETA,
  );
  const lineas = rotulos.map((r) =>
    partirEnLineas(
      r.ultimo === '' ? `${r.glifo} ${r.nombre}` : `${r.glifo} ${r.nombre}: ${r.ultimo}`,
      maxCaracteres,
    ),
  );
  let antes = 0;
  const marcas = rotulos.map((r, i) => {
    const propias = lineas[i] ?? [r.nombre];
    const marca = Plot.text([propias.join('\n')], {
      frameAnchor: 'top-left',
      dx: MARGEN_ETIQUETA,
      dy: 2 + antes * ALTO_LISTA,
      fill: colorTexto(r.color),
      fontWeight: 600,
      textAnchor: 'start',
      lineAnchor: 'top',
      lineHeight: ALTO_LISTA / TAMANO_ETIQUETA,
    });
    antes += propias.length;
    return marca;
  });
  const techo = 2 + antes * ALTO_LISTA;
  return { dominio: tramo(6 + techo + reservaArriba), margenDerecho: null, techo, marcas };
}

/** Momento que el texto de la página explica y el gráfico señala. */
export interface HitoGrafico {
  readonly anio: number;
  readonly texto: string;
  /** Clave de la serie a la que apunta. */
  readonly serie: string;
  /** Un punto con su texto encima (máximos) o una línea que baja hasta la serie (desde cuándo). */
  readonly forma: 'punto' | 'linea';
}

/** Fracciones del eje que puede subir la línea de un hito sobre la serie: la primera que no tape nada. */
const ALTURAS_HITO = [0.3, 0.2, 0.4, 0.5, 0.12, 0.6, 0.7] as const;

export function marcasDeHitos(
  hitos: readonly HitoGrafico[],
  valorEn: (serie: string, anio: number) => number | undefined,
  dominioY: readonly [number, number],
  dominioX: readonly [number, number],
  ancho: number,
  trazado: {
    readonly ancho: number;
    readonly alto: number;
    readonly techo: number;
    readonly lineas: readonly PuntoPx[];
  },
): Plot.Markish[] {
  return hitos.flatMap((h) => {
    const valor = valorEn(h.serie, h.anio);
    if (valor === undefined) return [];
    const fraccion = (h.anio - dominioX[0]) / Math.max(1, dominioX[1] - dominioX[0]);
    const ancla = fraccion > 0.8 ? 'end' : fraccion < 0.15 ? 'start' : 'middle';
    const lineas = partirEnLineas(h.texto, ancho < 520 ? 16 : 26);
    const anchoTexto = Math.max(...lineas.map((l) => l.length)) * ANCHO_CARACTER_ETIQUETA;
    const altoTexto = lineas.length * ALTO_LINEA_ETIQUETA;
    const x = fraccion * trazado.ancho;
    const x0 = ancla === 'end' ? x - anchoTexto : ancla === 'start' ? x : x - anchoTexto / 2;
    const tramoY = dominioY[1] - dominioY[0];
    const cabe = (subida: number) => {
      const y = (1 - (valor - dominioY[0]) / tramoY - subida) * trazado.alto - 4 - altoTexto;
      const caja = { x0, x1: x0 + anchoTexto, alto: altoTexto };
      return y >= trazado.techo && estaLibre(caja, y, trazado.lineas);
    };
    const subida = h.forma === 'linea' ? (ALTURAS_HITO.find(cabe) ?? ALTURAS_HITO[0]) : 0;
    const arriba = Math.min(valor + tramoY * subida, dominioY[1]);
    const punto = [{ anio: h.anio, valor, arriba }];
    return [
      ...(h.forma === 'linea'
        ? [Plot.ruleX(punto, { x: 'anio', y1: 'valor', y2: 'arriba', stroke: token('tinta') })]
        : []),
      Plot.dot(punto, { x: 'anio', y: 'valor', r: 4, fill: token('tinta') }),
      Plot.text(punto, {
        x: 'anio',
        y: 'arriba',
        text: () => lineas.join('\n'),
        textAnchor: ancla,
        lineAnchor: 'bottom',
        dy: h.forma === 'linea' ? -4 : -9,
        dx: ancla === 'end' ? 4 : ancla === 'start' ? -4 : 0,
        lineHeight: ALTO_LINEA_ETIQUETA / TAMANO_ETIQUETA,
        fill: token('tinta'),
        stroke: token('papel'),
        strokeWidth: 4,
        paintOrder: 'stroke',
        fontWeight: 600,
      }),
    ];
  });
}

/** Punto al final de una línea, donde empieza su etiqueta. */
export const puntoFinal = (puntos: readonly PuntoAnual[], color: ColorSerie): Plot.Markish =>
  Plot.dot(puntos.slice(-1), { x: 'anio', y: 'valor', r: 3.5, fill: colorTrazo(color) });
