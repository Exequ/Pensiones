import type { LecturaGrafico } from '../../components/lecturaGrafico';
import * as Plot from '@observablehq/plot';
import { useMemo } from 'react';
import { Chart } from '../../components/Chart';
import type { Columna } from '../../components/DataTable';
import { TINTA_SECUNDARIA, token } from '../../components/estiloGrafico';
import {
  anioEnMadrid,
  enMilesDeMillones,
  gastoAcumuladoEnAnio,
  instantesDelAnio,
  inicioDeAnio,
  ZONA_HORARIA,
  type GastoDePartida,
} from '../../engine/contador-gasto';
import { formatearNumero } from '../../engine/formato';
import type { Partida } from './datos-contador';
import { enumerar } from './enumerar';
import { NotaFuentes } from './NotaFuentes';

/**
 * Gráfico anual del contador (fase RCG3): gasto acumulado, lineal al ritmo del contador, de Pensiones y
 * del resto de partidas (suma de las demás), de enero a diciembre del año en curso. No depende del
 * periodo elegido en el contador. Marca el punto de «hoy» y rotula los valores a final de año. Todos
 * los valores salen del mismo cálculo que el contador (`gastoAcumuladoEnAnio`). Va plegado bajo las barras
 * (fase UX4).
 */

type Fila = Record<string, string | number>;

/** El punto de «hoy» se redondea al minuto: el gráfico no se vuelve a dibujar con cada actualización. */
const MS_POR_MINUTO = 60_000;
const COLOR_PENSIONES = token('pensiones');
const COLOR_RESTO = token('neutro-medio');
const TEXTO_PENSIONES = token('pensiones');
const TEXTO_RESTO = token('apagado');

const formatoDia = new Intl.DateTimeFormat('es-ES', {
  timeZone: ZONA_HORARIA,
  day: 'numeric',
  month: 'long',
});
const formatoMes = new Intl.DateTimeFormat('es-ES', { timeZone: ZONA_HORARIA, month: 'short' });

/** «ene», «feb»…: nombre corto del mes de un instante, en minúsculas y sin el punto final. */
function mesCorto(instante: Date): string {
  return formatoMes.format(instante).replace('.', '');
}

function aGasto(p: Partida): GastoDePartida {
  return { gastoAnualMillones: p.gastoAnualMillones, anioDato: p.anio };
}

export function GraficoAcumulado({
  partidas,
  ahora,
}: {
  readonly partidas: readonly Partida[];
  readonly ahora: number;
}) {
  const hoy = Math.floor(ahora / MS_POR_MINUTO) * MS_POR_MINUTO;
  const anio = anioEnMadrid(hoy);

  const { pensiones, resto } = useMemo(() => {
    const p = partidas.filter((x) => x.id === 'pensiones').map(aGasto);
    const r = partidas.filter((x) => x.id !== 'pensiones').map(aGasto);
    return { pensiones: p, resto: r };
  }, [partidas]);
  const nombresResto = partidas.filter((p) => p.id !== 'pensiones').map((p) => p.nombre);

  const calculo = useMemo(() => {
    const valores = (instante: number) => ({
      pensiones: enMilesDeMillones(gastoAcumuladoEnAnio(pensiones, anio, instante)),
      resto: enMilesDeMillones(gastoAcumuladoEnAnio(resto, anio, instante)),
    });
    const instantes = instantesDelAnio(anio);
    const fin = instantes.at(-1) ?? inicioDeAnio(anio + 1);
    const puntos = instantes.map((i) => ({ fecha: new Date(i), ...valores(i) }));
    return { puntos, hoy: { fecha: new Date(hoy), ...valores(hoy) }, fin: valores(fin) };
  }, [pensiones, resto, anio, hoy]);

  const filas = useMemo<Fila[]>(() => {
    const base = calculo.puntos.map((p, i) => ({
      instante: p.fecha.getTime(),
      fecha: i === calculo.puntos.length - 1 ? 'Fin del año' : formatoDia.format(p.fecha),
      pensiones: p.pensiones,
      resto: p.resto,
    }));
    const filaHoy = {
      instante: calculo.hoy.fecha.getTime(),
      fecha: `Hoy, ${formatoDia.format(calculo.hoy.fecha)}`,
      pensiones: calculo.hoy.pensiones,
      resto: calculo.hoy.resto,
    };
    return [...base, filaHoy]
      .sort((a, b) => a.instante - b.instante)
      .map(({ fecha, pensiones: a, resto: b }) => ({ fecha, pensiones: a, resto: b }));
  }, [calculo]);
  const filaHoy = filas.findIndex((f) => String(f['fecha']).startsWith('Hoy'));

  const columnas = useMemo<Columna<Fila>[]>(
    () => [
      { clave: 'fecha', titulo: 'Fecha' },
      {
        clave: 'pensiones',
        titulo: 'Pensiones (miles de millones de euros)',
        tipo: 'numero',
        decimales: 1,
      },
      {
        clave: 'resto',
        titulo: 'Resto (miles de millones de euros)',
        tipo: 'numero',
        decimales: 1,
      },
    ],
    [],
  );

  const lectura = useMemo<LecturaGrafico>(
    () => ({
      unidad: 'Miles de millones de euros',
      posiciones: calculo.puntos.map((p, i) => ({
        rotulo:
          i === calculo.puntos.length - 1
            ? `Fin de ${String(anio)}`
            : `${formatoDia.format(p.fecha)} de ${String(anio)}`,
        desde: p.fecha.getTime(),
        valores: [
          {
            etiqueta: 'Pensiones',
            texto: formatearNumero(p.pensiones, { decimales: 1 }),
            color: COLOR_PENSIONES,
            valor: p.pensiones,
          },
          {
            etiqueta: 'Resto',
            texto: formatearNumero(p.resto, { decimales: 1 }),
            color: COLOR_RESTO,
            valor: p.resto,
          },
        ],
      })),
    }),
    [calculo, anio],
  );

  const opciones = useMemo(() => {
    const { puntos, fin } = calculo;
    const ultimo = puntos.at(-1);
    // Medio año: el nombre de cada línea va sobre ella, hacia junio.
    const medio = puntos[5];
    if (ultimo === undefined || medio === undefined)
      throw new Error('El gráfico anual no tiene puntos');
    const inicio = new Date(inicioDeAnio(anio));
    const maximo = Math.max(fin.pensiones, fin.resto);
    const hoyCerca =
      calculo.hoy.fecha.getTime() >
      inicio.getTime() + 0.8 * (ultimo.fecha.getTime() - inicio.getTime());
    // La línea que acaba más arriba rotula por encima y la otra por debajo: así no se pisan.
    const pensionesArriba = fin.pensiones >= fin.resto;
    const nombres = [
      {
        fecha: medio.fecha,
        valor: medio.pensiones,
        texto: 'Pensiones',
        color: TEXTO_PENSIONES,
        arriba: pensionesArriba,
        dy: pensionesArriba ? -10 : 18,
      },
      {
        fecha: medio.fecha,
        valor: medio.resto,
        texto: 'Resto',
        color: TEXTO_RESTO,
        arriba: !pensionesArriba,
        dy: pensionesArriba ? 18 : -10,
      },
    ];
    const valoresFin = [
      {
        fecha: ultimo.fecha,
        valor: fin.pensiones,
        texto: formatearNumero(fin.pensiones, { decimales: 1 }),
        color: TEXTO_PENSIONES,
        dy: pensionesArriba ? -6 : 10,
      },
      {
        fecha: ultimo.fecha,
        valor: fin.resto,
        texto: formatearNumero(fin.resto, { decimales: 1 }),
        color: TEXTO_RESTO,
        dy: pensionesArriba ? 10 : -6,
      },
    ];
    return ({ ancho }: { ancho: number }): Plot.PlotOptions => {
      const trimestral = ancho < 560;
      const ticks = puntos
        .slice(0, 12)
        .filter((_, i) => !trimestral || i % 3 === 0)
        .map((p) => p.fecha);
      return {
        marginLeft: 44,
        marginRight: 52,
        marginTop: 28,
        x: {
          type: 'utc',
          label: null,
          domain: [inicio, ultimo.fecha],
          ticks,
          tickFormat: (d: Date) => mesCorto(d),
        },
        y: {
          label: 'Miles de millones de euros',
          domain: [0, maximo * 1.12],
          grid: true,
          ticks: 5,
          tickFormat: (d: number) => formatearNumero(d, { maxDecimales: 0 }),
        },
        marks: [
          Plot.ruleY([0], { stroke: token('tinta') }),
          Plot.line(puntos, {
            x: 'fecha',
            y: 'pensiones',
            stroke: COLOR_PENSIONES,
            strokeWidth: 3,
          }),
          Plot.line(puntos, {
            x: 'fecha',
            y: 'resto',
            stroke: COLOR_RESTO,
            strokeWidth: 2,
          }),
          Plot.ruleX([calculo.hoy.fecha], {
            y1: 0,
            y2: maximo * 1.12,
            stroke: TINTA_SECUNDARIA,
            strokeWidth: 1,
            strokeDasharray: '2 3',
          }),
          Plot.text([calculo.hoy], {
            x: 'fecha',
            y: () => maximo * 1.12,
            text: () => 'Hoy',
            dy: -8,
            dx: hoyCerca ? -4 : 4,
            textAnchor: hoyCerca ? 'end' : 'start',
            fill: token('tinta'),
            fontWeight: 600,
          }),
          Plot.dot([calculo.hoy], {
            x: 'fecha',
            y: 'pensiones',
            symbol: 'circle',
            r: 6,
            fill: COLOR_PENSIONES,
            stroke: token('papel'),
            strokeWidth: 2,
          }),
          Plot.dot([calculo.hoy], {
            x: 'fecha',
            y: 'resto',
            symbol: 'square',
            r: 6,
            fill: COLOR_RESTO,
            stroke: token('papel'),
            strokeWidth: 2,
          }),
          Plot.dot([ultimo], {
            x: 'fecha',
            y: 'pensiones',
            symbol: 'circle',
            r: 4,
            fill: COLOR_PENSIONES,
          }),
          Plot.dot([ultimo], {
            x: 'fecha',
            y: 'resto',
            symbol: 'square',
            r: 4,
            fill: COLOR_RESTO,
          }),
          ...nombres.map((e) =>
            Plot.text([e], {
              x: 'fecha',
              y: 'valor',
              text: 'texto',
              fill: e.color,
              // Encima de una línea ascendente el texto va a su izquierda y debajo, a su derecha:
              // así la línea no lo cruza aunque la pendiente sea fuerte.
              textAnchor: e.arriba ? 'end' : 'start',
              dx: e.arriba ? -4 : 4,
              dy: e.dy,
              fontWeight: 600,
            }),
          ),
          ...valoresFin.map((e) =>
            Plot.text([e], {
              x: 'fecha',
              y: 'valor',
              text: 'texto',
              fill: e.color,
              textAnchor: 'start',
              dx: 8,
              dy: e.dy,
              fontWeight: 600,
            }),
          ),
        ],
      };
    };
  }, [calculo, anio]);

  return (
    <Chart
      titulo={`Gasto acumulado a lo largo de ${String(anio)}: Pensiones y resto`}
      titular={`Estimación al ritmo del último año con dato: a fin de ${String(anio)}, Pensiones suma ${formatearNumero(calculo.fin.pensiones, { decimales: 1 })} miles de millones de euros y el resto de partidas, ${formatearNumero(calculo.fin.resto, { decimales: 1 })}`}
      tipos={['calculo']}
      lectura={lectura}
      descripcion={`Gasto acumulado de enero a diciembre al ritmo del contador, en miles de millones de euros. «Resto» suma ${enumerar(nombresResto)}.`}
      alto={340}
      opciones={opciones}
      tabla={{
        titulo: 'Gasto acumulado de Pensiones y del resto de partidas',
        columnas,
        filas,
        ...(filaHoy >= 0 ? { filaDestacada: filaHoy } : {}),
      }}
      nota={<NotaFuentes partidas={partidas} />}
    />
  );
}
