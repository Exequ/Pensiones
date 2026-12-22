import { formatearDuracion } from '../../engine/formato';
import { titularCalendario } from '../../engine/titulares';
import { useMemo } from 'react';
import { GraficoSeries } from '../historico/GraficoSeries';
import { graficosParametros } from './datos-reformas';

const TEXTOS = {
  edad: {
    titulo: 'Edad ordinaria de jubilación por año',
    descripcion: 'Edad ordinaria de jubilación, en años y meses, por año de jubilación.',
    unidad: 'Edad',
    sujeto: 'La edad ordinaria',
    marcas: 12,
  },
  periodo: {
    titulo: 'Periodo de cálculo de la base reguladora por año',
    descripcion:
      'Tiempo de bases de cotización que entra en la ventana de cálculo de la base reguladora, en años y meses, por año del hecho causante.',
    unidad: 'Tiempo de bases de cotización',
    sujeto: 'El periodo de cálculo',
    marcas: 60,
  },
  maximo: {
    titulo: 'Cotización con la que se alcanza el porcentaje máximo de la escala por año',
    descripcion:
      'Tiempo cotizado con el que la escala de porcentajes alcanza su porcentaje máximo, en años y meses, por año del hecho causante.',
    unidad: 'Tiempo cotizado',
    sujeto: 'La cotización para el porcentaje máximo',
    marcas: 12,
  },
} as const;

/** Marcas del eje en años enteros, cada `paso` meses, entre el valor más bajo y el más alto. */
function marcasDelEje(puntos: readonly { readonly valor: number }[], paso: number): number[] {
  const valores = puntos.map((p) => p.valor);
  const desde = Math.ceil(Math.min(...valores) / paso) * paso;
  const cuantas = Math.floor((Math.max(...valores) - desde) / paso) + 1;
  return Array.from({ length: Math.max(0, cuantas) }, (_, i) => desde + i * paso);
}

/**
 * Tres gráficos de parámetros que cambian con el calendario. Los datos son los de /data que
 * muestran las fichas; las líneas verticales marcan el año en que empieza el calendario de cada
 * norma. Ningún gráfico compara normas ni señala una como mejor o peor.
 */
export function GraficosParametros() {
  const graficos = useMemo(() => graficosParametros(), []);
  return (
    <div className="ref-graficos">
      {graficos.map((g) => (
        <GraficoSeries
          key={g.clave}
          titulo={TEXTOS[g.clave].titulo}
          titular={titularCalendario(TEXTOS[g.clave].sujeto, g.series[0]?.puntos ?? [])}
          tipos={['observado']}
          escalones
          formatoValor={formatearDuracion}
          ticksY={marcasDelEje(g.series[0]?.puntos ?? [], TEXTOS[g.clave].marcas)}
          descripcion={TEXTOS[g.clave].descripcion}
          series={g.series}
          unidadEje={TEXTOS[g.clave].unidad}
          rupturas={g.rupturas}
          fuentes={g.fuentes}
          nota={
            <>
              Definición: {g.definicion} Los últimos años de la serie son los que fijan las normas
              para el futuro: todavía no se han aplicado.
            </>
          }
          comoLeerlo={
            <>
              <p>
                En horizontal, el año; en vertical, el valor del parámetro en años y meses. Un tramo
                plano es un periodo en el que el parámetro no cambia y un escalón, un año en que
                cambia. Cada línea vertical marca el año en que empieza el calendario que fija una
                de las normas de las fichas.
              </p>
              <p>El gráfico no dice cómo afecta el parámetro a la pensión de una persona.</p>
            </>
          }
        />
      ))}
    </div>
  );
}
