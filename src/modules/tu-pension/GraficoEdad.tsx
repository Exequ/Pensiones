import type { LecturaGrafico } from '../../components/lecturaGrafico';
import { formatearDuracion, formatearEuros } from '../../engine/formato';
import * as Plot from '@observablehq/plot';
import { useMemo } from 'react';
import { Chart } from '../../components/Chart';
import { token } from '../../components/estiloGrafico';
import type { FilaCurva, PuntoGrafico } from './modalidad-presentador';
import { TEXTOS_MODALIDAD } from './textos-modalidad';

/** Pasos del eje de edades (años) y ancho (px) de su marca más larga: «64 años y 6 meses», «64 años». */
const PASOS_EDAD = [
  { paso: 0.5, anchoMarca: 128 },
  { paso: 1, anchoMarca: 64 },
  { paso: 2, anchoMarca: 64 },
  { paso: 5, anchoMarca: 64 },
];

/** Edades del eje, a medios años, años o más, sin pasar de las que caben. */
function marcasDeEdad(desde: number, hasta: number, anchoPx: number): number[] {
  for (const { paso, anchoMarca } of PASOS_EDAD) {
    const primera = Math.ceil(desde / paso) * paso;
    const cuantas = Math.floor((hasta - primera) / paso) + 1;
    if (
      cuantas > 0 &&
      (cuantas === 1 || (paso * anchoPx) / Math.max(paso, hasta - desde) >= anchoMarca)
    )
      return Array.from({ length: cuantas }, (_, i) => primera + i * paso);
  }
  return [desde];
}

interface GraficoEdadProps {
  puntos: readonly PuntoGrafico[];
  filas: readonly FilaCurva[];
}

/**
 * Gráfico «pensión según la edad de jubilación»: un punto por cada jubilación que calcula el motor
 * (la ordinaria a su edad y las de la modalidad elegida), unidos por una línea. El punto elegido va en
 * el color de resalte, con etiqueta directa; la ordinaria, con la suya. Tabla equivalente en `Chart`.
 */
export function GraficoEdad({ puntos, filas }: GraficoEdadProps) {
  const opciones = useMemo(() => {
    const minimo = Math.min(...puntos.map((p) => p.pension));
    const maximo = Math.max(...puntos.map((p) => p.pension));
    const holgura = Math.max((maximo - minimo) * 0.25, maximo * 0.02);
    const dominio: [number, number] = [Math.max(0, minimo - holgura), maximo + holgura];
    const elegido = puntos.filter((p) => p.elegido);
    const ordinaria = puntos.filter((p) => p.ordinaria && !p.elegido);
    const edades = puntos.map((p) => p.anios);
    const [desde, hasta] = [Math.min(...edades), Math.max(...edades)];
    return ({ ancho }: { ancho: number }): Plot.PlotOptions => ({
      marginLeft: ancho < 480 ? 56 : 68,
      marginRight: 40,
      x: {
        label: TEXTOS_MODALIDAD.graficoEjeX,
        // «64 años» o «64 años y 6 meses»: una marca por medio año si caben; si no, por años enteros.
        tickFormat: (d: number) => formatearDuracion(Math.round(d * 12)),
        ticks: marcasDeEdad(desde, hasta, ancho - 108),
        line: true,
      },
      y: { label: TEXTOS_MODALIDAD.graficoEjeY, domain: dominio, grid: true, ticks: 5, nice: true },
      marks: [
        Plot.line(puntos, { x: 'anios', y: 'pension', stroke: token('resto'), strokeWidth: 1.5 }),
        Plot.dot(puntos, {
          x: 'anios',
          y: 'pension',
          stroke: token('tinta'),
          fill: token('papel'),
          strokeWidth: 1.5,
          r: ancho < 480 ? 3 : 3.5,
        }),
        Plot.dot(elegido, {
          x: 'anios',
          y: 'pension',
          stroke: token('resaltado'),
          fill: token('resaltado'),
          r: ancho < 480 ? 5 : 6,
        }),
        Plot.text(elegido, {
          x: 'anios',
          y: 'pension',
          text: () => TEXTOS_MODALIDAD.graficoEtiquetaElegida,
          dy: -14,
          fill: token('resaltado'),
          fontWeight: 600,
          textAnchor: 'middle',
        }),
        Plot.text(ordinaria, {
          x: 'anios',
          y: 'pension',
          text: () => TEXTOS_MODALIDAD.graficoEtiquetaOrdinaria,
          dy: -14,
          fill: token('tinta-2'),
          fontWeight: 600,
          textAnchor: 'middle',
        }),
      ],
    });
  }, [puntos]);

  const lectura = useMemo<LecturaGrafico>(
    () => ({
      unidad: 'Pensión mensual, por paga',
      posiciones: puntos.map((p, i) => ({
        rotulo: filas[i]?.edad ?? '',
        desde: p.anios,
        valores: [
          {
            etiqueta: filas[i]?.modalidad ?? '',
            texto: formatearEuros(p.pension, { decimales: 2 }),
            color: p.elegido ? token('resaltado') : token('tinta'),
            valor: p.pension,
          },
        ],
      })),
    }),
    [puntos, filas],
  );
  const pensiones = puntos.map((p) => formatearEuros(p.pension, { decimales: 0 }));
  const orden = [...puntos.keys()].sort(
    (a, b) => (puntos[a]?.pension ?? 0) - (puntos[b]?.pension ?? 0),
  );
  const menor = pensiones[orden[0] ?? 0];
  const mayor = pensiones[orden.at(-1) ?? 0];
  const titular =
    menor === undefined || mayor === undefined || menor === mayor
      ? undefined
      : `Según la edad de jubilación, la pensión inicial va de ${menor} a ${mayor} por paga, en euros corrientes`;

  const elegida = filas.findIndex((_, i) => puntos[i]?.elegido === true);
  return (
    <Chart
      titulo={TEXTOS_MODALIDAD.graficoTitulo}
      titular={titular}
      tipos={['calculo']}
      lectura={lectura}
      descripcion={TEXTOS_MODALIDAD.graficoDescripcion}
      alto={320}
      opciones={opciones}
      tabla={{
        titulo: TEXTOS_MODALIDAD.graficoTitulo,
        columnas: [
          { clave: 'edad', titulo: 'Edad de jubilación' },
          { clave: 'fecha', titulo: 'Fecha de jubilación' },
          { clave: 'modalidad', titulo: 'Modalidad' },
          { clave: 'pension', titulo: 'Pensión mensual (por paga)', tipo: 'euros', decimales: 2 },
          {
            clave: 'cambioRelativo',
            titulo: 'Cambio frente a la ordinaria',
            tipo: 'porcentaje',
            decimales: 2,
            conSigno: true,
          },
        ],
        filas: filas.map((f) => ({ ...f })),
        ...(elegida < 0 ? {} : { filaDestacada: elegida }),
      }}
      nota={TEXTOS_MODALIDAD.graficoNota}
    />
  );
}
