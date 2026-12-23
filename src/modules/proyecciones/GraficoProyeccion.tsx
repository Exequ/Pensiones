import * as Plot from '@observablehq/plot';
import { useMemo, type ReactNode } from 'react';
import { Chart, type ContextoGrafico } from '../../components/Chart';
import { colorTrazo } from '../../components/coloresConcepto';
import type { Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import type { LecturaGrafico } from '../../components/lecturaGrafico';
import { ETIQUETA_TIPO, type TipoDato } from '../../components/tiposDato';
import type { Dato } from '../../engine/esquema-datos';
import { formatearNumero } from '../../engine/formato';
import { partirIlustrativo } from '../../engine/proyecciones';
import { ticksAnuales } from '../historico/grafico-series';
import {
  enUnidadDelEje,
  lineaEnPx,
  MARGEN_INFERIOR,
  MARGEN_SUPERIOR,
  puntoFinal,
  rotularSeries,
} from '../historico/marcas-grafico';
import { colocarRotulos } from '../historico/rotulos-reglas';
import {
  anioFinDe,
  anioInicioDe,
  anioPrimeroDe,
  filasDeTabla,
  TRAZOS_PROYECCION,
  type FilaProyeccion,
  type SerieProyectada,
} from './grafico-proyeccion';
import { TRAZO_ILUSTRATIVO, TRAZO_OBSERVADO, TRAZO_REGLA } from './grafico-trazos';

/** Alto (px) del rótulo del periodo. */
const ALTO_ROTULO = 18;
/** Ancho (px) que necesita el rótulo de lo anterior a la proyección para caber en su tramo. */
const ANCHO_ROTULO_PASADO: Readonly<Record<TipoDato, number>> = {
  observado: 104,
  ley: 104,
  calculo: 122,
  proyeccion: 104,
};
/** Ancho medio (px) de una letra de los rótulos del periodo. */
const ANCHO_LETRA = 8;
const CLAVE_EXTRA = 'definicion';
const CLAVE_REFERENCIA = 'referencia';

interface Referencia {
  readonly etiqueta: string;
  readonly valor: number;
}

interface GraficoProyeccionProps {
  titulo: string;
  /** Resultado del gráfico en pocas palabras, calculado con sus datos (`undefined` si no lo hay). */
  titular?: string | undefined;
  /** Lo anterior a la proyección es un cálculo de la web con datos observados, no un dato publicado. */
  pasadoCalculado?: boolean;
  /** Qué mide y en qué unidad. */
  descripcion: string;
  series: readonly SerieProyectada[];
  unidadEje: string;
  /** Divisor de los valores en el eje (p. ej., 1.000.000 para «millones»). */
  divisorEje?: number;
  decimales?: number;
  decimalesEje?: number;
  fuentes: Dato | readonly Dato[];
  /** Nota bajo el gráfico; la de «proyección» se añade siempre. */
  nota?: ReactNode;
  comoLeerlo: ReactNode;
  /** Último año presentado como resultado: lo posterior se dibuja y se rotula «ilustrativo». */
  horizonte?: number | undefined;
  /** Dibuja un punto en cada dato de la proyección (útil con pocos años). */
  puntos?: boolean;
  incluirCero?: boolean;
  alto?: number;
  /** Rótulo de la regla vertical del año de inicio (por defecto, «Proyección →»). */
  rotuloInicio?: string;
  /**
   * Columna adicional de la tabla alternativa con el texto que corresponde a lo observado y a lo
   * proyectado (p. ej., la definición de una magnitud que cambia entre los dos tramos).
   */
  columnaExtra?: { titulo: string; observado: string; proyeccion: string };
  /** Ancho en la página: el de la columna de texto o el de todo el contenedor. */
  ancho?: 'columna' | 'completo';
  /** Dibujo de apoyo sobre el gráfico (la fila de personas). */
  apoyo?: ReactNode;
  /** Valor con el que se comparan las series: una línea horizontal con su nombre, y en la tabla. */
  referencia?: Referencia;
}

/**
 * Gráfico de series anuales con lo observado y la proyección en la misma figura, claramente
 * diferenciados: línea continua para lo observado; trazo discontinuo, regla vertical y rótulo
 * «Proyección» desde el año de inicio; trazo punteado y rótulo «ilustrativo» después del horizonte.
 * Cada serie lleva su nombre y su último valor al lado; la tabla dice qué es la cifra de cada año.
 */
export function GraficoProyeccion({
  titulo,
  titular,
  pasadoCalculado = false,
  descripcion,
  series,
  unidadEje,
  divisorEje = 1,
  decimales = 0,
  decimalesEje = 0,
  fuentes,
  nota,
  comoLeerlo,
  horizonte,
  puntos = false,
  incluirCero = false,
  alto = 400,
  rotuloInicio = 'Proyección →',
  columnaExtra,
  ancho: anchoBloque = 'columna',
  apoyo,
  referencia,
}: GraficoProyeccionProps) {
  const anioInicio = anioInicioDe(series);
  const anioFin = anioFinDe(series);
  const anioPrimero = anioPrimeroDe(series);
  const hayIlustrativo = horizonte !== undefined && anioFin > horizonte;
  const hayPasado = series.some((s) => (s.observado?.length ?? 0) > 0);
  const tipoPasado: TipoDato = pasadoCalculado ? 'calculo' : 'observado';

  const filas = useMemo(() => {
    const base = filasDeTabla(series, anioInicio, horizonte, ETIQUETA_TIPO[tipoPasado]);
    if (columnaExtra === undefined && referencia === undefined) return base;
    return base.map((f) => ({
      ...f,
      ...(columnaExtra === undefined
        ? {}
        : {
            [CLAVE_EXTRA]:
              f['tipo'] === ETIQUETA_TIPO[tipoPasado]
                ? columnaExtra.observado
                : columnaExtra.proyeccion,
          }),
      ...(referencia === undefined ? {} : { [CLAVE_REFERENCIA]: referencia.valor }),
    }));
  }, [series, anioInicio, horizonte, columnaExtra, referencia, tipoPasado]);
  const tituloExtra = columnaExtra?.titulo;
  const columnas = useMemo<Columna<FilaProyeccion>[]>(
    () => [
      { clave: 'anio', titulo: 'Año' },
      { clave: 'tipo', titulo: 'Tipo de dato' },
      ...(tituloExtra === undefined ? [] : [{ clave: CLAVE_EXTRA, titulo: tituloExtra }]),
      ...series.map((s) => ({
        clave: s.clave,
        titulo: s.etiqueta,
        tipo: 'numero' as const,
        decimales,
      })),
      ...(referencia === undefined
        ? []
        : [
            {
              clave: CLAVE_REFERENCIA,
              titulo: referencia.etiqueta,
              tipo: 'numero' as const,
              decimales,
            },
          ]),
    ],
    [series, decimales, referencia, tituloExtra],
  );

  const lectura = useMemo<LecturaGrafico>(() => {
    const anios = [
      ...new Set(
        series.flatMap((s) => [...(s.observado ?? []), ...s.proyeccion].map((p) => p.anio)),
      ),
    ].sort((a, b) => a - b);
    return {
      unidad: unidadEje,
      posiciones: anios.map((anio) => {
        const proyectado = anioInicio !== undefined && anio >= anioInicio;
        return {
          rotulo: `${String(anio)} · ${ETIQUETA_TIPO[proyectado ? 'proyeccion' : tipoPasado]}`,
          desde: anio,
          valores: series.flatMap((s) => {
            const punto = [...(s.observado ?? []), ...s.proyeccion].find((p) => p.anio === anio);
            return punto === undefined
              ? []
              : [
                  {
                    etiqueta: s.etiqueta,
                    texto: enUnidadDelEje(punto.valor, divisorEje, decimales),
                    color: colorTrazo(s.color),
                    valor: punto.valor,
                  },
                ];
          }),
        };
      }),
    };
  }, [series, unidadEje, divisorEje, decimales, anioInicio, tipoPasado]);

  const opciones = useMemo(() => {
    const puntosDe = (s: SerieProyectada) => [...(s.observado ?? []), ...s.proyeccion];
    const valores = [
      ...series.map((s) => puntosDe(s).map((p) => p.valor)),
      ...(referencia === undefined ? [] : [[referencia.valor]]),
    ];
    const rotulos = series.map((s) => {
      const ultimo = puntosDe(s).at(-1);
      return {
        nombre: s.etiqueta,
        ultimo:
          ultimo === undefined
            ? ''
            : `${enUnidadDelEje(ultimo.valor, divisorEje, decimales)}${ultimo.anio === anioFin ? '' : ` (${String(ultimo.anio)})`}`,
        altura: ultimo?.valor ?? 0,
        color: s.color,
        glifo: '■',
      };
    });
    return ({ ancho, alto: altoGrafico }: ContextoGrafico): Plot.PlotOptions => {
      const estrecho = ancho < 520;
      const margenIzquierdo = estrecho ? 56 : 68;
      const rotular = (reservaArriba: number) =>
        rotularSeries({
          rotulos,
          valores,
          incluirCero,
          ancho,
          alto: altoGrafico,
          margenIzquierdo,
          reservaArriba,
        });
      const sinReserva = rotular(0);
      const margenDer = sinReserva.margenDerecho ?? 24;
      const anchoTrazado = ancho - margenIzquierdo - margenDer;
      const altoTrazado = altoGrafico - MARGEN_SUPERIOR - MARGEN_INFERIOR;
      const xInicio =
        (((anioInicio ?? anioPrimero) - anioPrimero) / Math.max(1, anioFin - anioPrimero)) *
        anchoTrazado;
      // Los dos rótulos del periodo van a la misma altura, donde no tapen ninguna línea.
      const hayRotuloPasado = hayPasado && xInicio > ANCHO_ROTULO_PASADO[tipoPasado];
      const { reserva, arriba } = colocarRotulos({
        cajas:
          anioInicio === undefined
            ? []
            : [
                {
                  x0: hayRotuloPasado ? xInicio - ANCHO_ROTULO_PASADO[tipoPasado] : xInicio,
                  x1: xInicio + rotuloInicio.length * ANCHO_LETRA,
                  alto: ALTO_ROTULO,
                },
              ],
        lineasCon: (r) => {
          const trazado = {
            ancho: anchoTrazado,
            alto: altoTrazado,
            dominioX: [anioPrimero, anioFin] as const,
            dominioY: rotular(r).dominio,
          };
          return [
            ...series.flatMap((s) => [
              ...lineaEnPx(s.observado ?? [], trazado),
              ...lineaEnPx(s.proyeccion, trazado),
            ]),
            ...(referencia === undefined
              ? []
              : lineaEnPx(
                  [anioPrimero, anioFin].map((anio) => ({ anio, valor: referencia.valor })),
                  trazado,
                )),
          ];
        },
        altoTrazado,
        techo: sinReserva.techo,
      });
      const { dominio: dominioY, marcas: etiquetasSerie } = rotular(reserva);
      const lineas = series.flatMap((s) => {
        const color = colorTrazo(s.color);
        const tramos = partirIlustrativo(s.proyeccion, horizonte);
        const observado = s.observado ?? [];
        return [
          ...(observado.length > 1
            ? [
                Plot.line(observado, {
                  x: 'anio',
                  y: 'valor',
                  stroke: color,
                  strokeWidth: 2.5,
                  strokeDasharray: TRAZO_OBSERVADO,
                }),
              ]
            : observado.length === 1
              ? [Plot.dot(observado, { x: 'anio', y: 'valor', stroke: color, r: 3 })]
              : []),
          ...(tramos.presentada.length > 1
            ? [
                Plot.line(tramos.presentada, {
                  x: 'anio',
                  y: 'valor',
                  stroke: color,
                  strokeWidth: 2.5,
                  strokeDasharray: TRAZOS_PROYECCION[s.origen],
                }),
              ]
            : []),
          ...(tramos.ilustrativa.length > 1
            ? [
                Plot.line(tramos.ilustrativa, {
                  x: 'anio',
                  y: 'valor',
                  stroke: color,
                  strokeWidth: 2.5,
                  strokeOpacity: 0.75,
                  strokeDasharray: TRAZO_ILUSTRATIVO,
                }),
              ]
            : []),
          ...(puntos && s.proyeccion.length > 0
            ? [
                Plot.dot(s.proyeccion, {
                  x: 'anio',
                  y: 'valor',
                  stroke: color,
                  fill: token('papel'),
                  r: 3.5,
                }),
              ]
            : []),
        ];
      });
      const rotuloPeriodo = (texto: string, lado: 'start' | 'end') =>
        Plot.text([texto], {
          x: anioInicio ?? 0,
          frameAnchor: 'top',
          lineAnchor: 'top',
          textAnchor: lado,
          dx: lado === 'start' ? 5 : -6,
          dy: (arriba[0] ?? 0) + 2,
          fill: token('tinta'),
          fontWeight: 600,
          stroke: token('papel'),
          strokeWidth: 3,
          paintOrder: 'stroke',
        });
      const marcaInicio =
        anioInicio === undefined
          ? []
          : [
              Plot.ruleX([anioInicio], {
                stroke: token('apagado'),
                strokeDasharray: TRAZO_REGLA,
                insetTop: sinReserva.techo,
              }),
            ];
      const rotulosPeriodo =
        anioInicio === undefined
          ? []
          : [
              rotuloPeriodo(rotuloInicio, 'start'),
              ...(hayRotuloPasado ? [rotuloPeriodo(ETIQUETA_TIPO[tipoPasado], 'end')] : []),
            ];
      const marcaIlustrativo = hayIlustrativo
        ? [
            Plot.rectX([{ desde: horizonte, hasta: anioFin }], {
              x1: 'desde',
              x2: 'hasta',
              fill: token('filete'),
              fillOpacity: 0.35,
            }),
            Plot.ruleX([horizonte], {
              stroke: token('apagado'),
              strokeDasharray: TRAZO_REGLA,
              insetTop: sinReserva.techo,
            }),
            Plot.text(['ilustrativo'], {
              x: anioFin,
              frameAnchor: 'bottom',
              textAnchor: 'end',
              dx: -5,
              dy: -6,
              fill: token('tinta'),
              fontWeight: 600,
              stroke: token('papel'),
              strokeWidth: 3,
              paintOrder: 'stroke',
            }),
          ]
        : [];
      return {
        marginLeft: margenIzquierdo,
        marginRight: margenDer,
        y: {
          label: unidadEje,
          domain: dominioY,
          grid: true,
          ticks: 5,
          tickFormat: (d: number) =>
            formatearNumero(d / divisorEje, { maxDecimales: decimalesEje }),
        },
        x: {
          type: 'linear',
          label: null,
          domain: [anioPrimero, anioFin],
          ticks: ticksAnuales(anioPrimero, anioFin, estrecho ? 4 : 8, anchoTrazado),
          tickFormat: (d: number) => String(d),
          line: true,
        },
        color: { type: 'identity' },
        marks: [
          ...marcaIlustrativo,
          ...(incluirCero ? [Plot.ruleY([0], { stroke: token('tinta') })] : []),
          ...(referencia === undefined
            ? []
            : [
                Plot.ruleY([referencia.valor], { stroke: token('tinta'), strokeWidth: 1.5 }),
                Plot.text([referencia.etiqueta], {
                  x: anioFin,
                  y: referencia.valor,
                  textAnchor: 'end',
                  lineAnchor: 'top',
                  dy: 6,
                  fill: token('tinta'),
                  fontWeight: 600,
                }),
              ]),
          ...marcaInicio,
          ...lineas,
          ...rotulosPeriodo,
          ...(horizonte === undefined || !hayIlustrativo
            ? series.map((s) => puntoFinal(puntosDe(s), s.color))
            : []),
          ...etiquetasSerie,
        ],
      };
    };
  }, [
    series,
    horizonte,
    hayIlustrativo,
    anioInicio,
    anioFin,
    anioPrimero,
    incluirCero,
    unidadEje,
    divisorEje,
    decimales,
    decimalesEje,
    puntos,
    referencia,
    rotuloInicio,
    hayPasado,
    tipoPasado,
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
        tipos={hayPasado ? [tipoPasado, 'proyeccion'] : ['proyeccion']}
        lectura={lectura}
        apoyo={apoyo}
        descripcion={descripcion}
        alto={alto}
        opciones={opciones}
        tabla={{ titulo, columnas, filas }}
        fuentes={fuentes}
        nota={
          <>
            Proyección de modelo propio o proyección publicada por una institución: no es un dato
            observado ni una previsión. {nota}
          </>
        }
        frasesVisiblesNota={2}
        comoLeerlo={comoLeerlo}
      />
    </div>
  );
}
