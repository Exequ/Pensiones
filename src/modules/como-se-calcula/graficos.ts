/**
 * Series de los gráficos de la sección de jubilación: escala de porcentajes frente a los meses
 * cotizados, coeficientes reductores por meses de anticipación y porcentaje adicional por demora.
 * Los valores los dan las funciones puras del motor (`porcentajes.ts`, `demora.ts`) sobre los
 * parámetros de /data; este módulo solo elige los puntos y las etiquetas.
 */
import type { ColorSerie } from '../../components/coloresConcepto';
import type { Dato } from '../../engine/esquema-datos';
import { formatearDuracion, formatearPorcentaje } from '../../engine/formato';
import { tiempoDemora, porcentajeAdicional } from '../../engine/jubilacion/demora';
import { parametrosDelRepositorio } from '../../engine/jubilacion/parametros-datos';
import { mesesPara100, porcentajeEscala } from '../../engine/jubilacion/porcentajes';
import { elementosDe } from './datos-como';
import { fraccionDemoraPorDefecto } from './datos-efecto';
import type { SerieGrafico } from '../historico/GraficoSeries';

/** Cuatro series de lo mismo (la pensión): tonos de su color y un gris. */
const TONOS: readonly ColorSerie[] = [
  'neutro-medio',
  'pensiones-medio',
  'pensiones',
  'pensiones-oscuro',
];

export interface DatosGrafico {
  readonly series: readonly SerieGrafico[];
  /** Etiqueta de cada posición del eje horizontal. */
  readonly etiquetasX: readonly string[];
  /** Resultado del gráfico en una frase; `undefined` si los datos no la cumplen. */
  readonly titular: string | undefined;
  readonly fuentes: readonly Dato[];
  /** Qué significa cada serie, si la etiqueta directa es demasiado corta para decirlo (móvil). */
  readonly descripcionSeries?: readonly string[];
}

const porcentaje = (v: number): string => formatearPorcentaje(v / 100, { maxDecimales: 2 });

function titularAnticipo(sujeto: string, valores: readonly number[]): string | undefined {
  const [menor, mayor] = [Math.min(...valores), Math.max(...valores)];
  return valores.length < 2 || menor === mayor
    ? undefined
    : `${sujeto} reduce la pensión entre un ${porcentaje(menor)} y un ${porcentaje(mayor)}, según lo cotizado`;
}

const unDato = (fichero: string): Dato[] => {
  const d = elementosDe(fichero)[0];
  return d === undefined ? [] : [d];
};

/** Porcentaje de la base reguladora por meses cotizados, una serie por versión de la escala. */
export function datosEscala(paso = 12): DatosGrafico {
  const versiones = parametrosDelRepositorio().escala.toSorted((a, b) => a.desde - b.desde);
  const inicio = Math.min(...versiones.map((v) => v.baseMeses));
  const fin = Math.max(...versiones.map((v) => mesesPara100(v)));
  const posiciones = Math.ceil((fin - inicio) / paso) + 1;
  const meses = Array.from({ length: posiciones }, (_, i) => inicio + i * paso);
  const ultima = versiones.at(-1);
  return {
    titular:
      ultima === undefined
        ? undefined
        : `Con ${formatearDuracion(ultima.baseMeses)} cotizados se aplica el ${porcentaje(porcentajeEscala(ultima, ultima.baseMeses))} de la base reguladora y, desde ${String(ultima.desde)}, con ${formatearDuracion(mesesPara100(ultima))}, el ${porcentaje(porcentajeEscala(ultima, mesesPara100(ultima)))}`,
    series: versiones.map((v, k) => ({
      clave: `escala-${String(v.desde)}`,
      etiqueta: `Desde ${String(v.desde)}`,
      color: TONOS[k] ?? 'tinta',
      puntos: meses.map((m, i) => ({ anio: i, valor: porcentajeEscala(v, m) })),
    })),
    etiquetasX: meses.map((m) => formatearDuracion(m)),
    fuentes: unDato('escala-jubilacion-tramos'),
  };
}

export type CuadroAnticipo = 'voluntaria' | 'involuntaria';

/** Coeficiente reductor (% de la pensión) por meses de anticipación, una serie por tramo de cotización. */
export function datosAnticipo(cuadro: CuadroAnticipo): DatosGrafico {
  const p = parametrosDelRepositorio();
  const tabla = cuadro === 'voluntaria' ? p.coeficientesVoluntaria : p.coeficientesInvoluntaria;
  const maximo = Math.max(
    ...[...tabla.coeficientes.keys()].map((k) => Number(/^t\d-(\d+)$/.exec(k)?.[1] ?? 0)),
  );
  const meses = Array.from({ length: maximo }, (_, i) => i + 1);
  const [u2, u3, u4] = tabla.umbralesMeses;
  const dur = (m: number) => formatearDuracion(m);
  const descripcionSeries = [
    `menos de ${dur(u2)} cotizados`,
    `de ${dur(u2)} a menos de ${dur(u3)}`,
    `de ${dur(u3)} a menos de ${dur(u4)}`,
    `${dur(u4)} o más`,
  ];
  return {
    titular: titularAnticipo(
      `Adelantar ${dur(maximo)} la jubilación ${cuadro === 'voluntaria' ? 'voluntaria' : 'por causa no imputable'}`,
      descripcionSeries.flatMap(
        (_, i) => tabla.coeficientes.get(`t${String(i + 1)}-${String(maximo)}`) ?? [],
      ),
    ),
    series: descripcionSeries.map((_, i) => ({
      clave: `tramo-${String(i + 1)}`,
      etiqueta: `Tramo ${String(i + 1)}`,
      color: TONOS[i] ?? 'tinta',
      puntos: meses.flatMap((m, j) => {
        const valor = tabla.coeficientes.get(`t${String(i + 1)}-${String(m)}`);
        return valor === undefined ? [] : [{ anio: j, valor }];
      }),
    })),
    etiquetasX: meses.map((m) => dur(m)),
    descripcionSeries,
    fuentes: unDato(
      cuadro === 'voluntaria'
        ? 'jubilacion-coeficientes-voluntaria'
        : 'jubilacion-coeficientes-involuntaria',
    ),
  };
}

/** Porcentaje adicional de la demora por tiempo cotizado después de la edad ordinaria. */
export function datosDemora(maximoMeses = 120, paso = 3): DatosGrafico {
  const reglas = parametrosDelRepositorio().reglasDemora;
  const fraccion = fraccionDemoraPorDefecto();
  const meses = Array.from({ length: maximoMeses / paso + 1 }, (_, i) => i * paso);
  const alAnio = (m: number) => porcentajeAdicional(reglas, tiempoDemora(reglas, m, fraccion));
  const porAnio = alAnio(12);
  const constante = Array.from(
    { length: Math.floor(maximoMeses / 12) },
    (_, i) => alAnio((i + 1) * 12) - alAnio(i * 12),
  ).every((x) => Math.abs(x - porAnio) < 1e-9);
  return {
    titular: constante
      ? `Cada año completo de demora añade un ${porcentaje(porAnio)} a la pensión`
      : undefined,
    series: [
      {
        clave: 'demora',
        etiqueta: 'Porcentaje adicional',
        color: 'pensiones',
        puntos: meses.map((m, i) => ({
          anio: i,
          valor: porcentajeAdicional(reglas, tiempoDemora(reglas, m, fraccion)),
        })),
      },
    ],
    etiquetasX: meses.map((m) => formatearDuracion(m)),
    fuentes: unDato('jubilacion-demora-reglas'),
  };
}
