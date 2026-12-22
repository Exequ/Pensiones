/**
 * Cálculos de maquetación de `GraficoProyeccion` (sin React): qué trazo y qué rótulo lleva cada tipo
 * de dato, y las filas de la tabla alternativa. Lo observado va siempre con línea continua; lo que
 * sale de un modelo, con trazo discontinuo y el rótulo «Proyección»; lo posterior al horizonte de
 * presentación, con trazo punteado y el rótulo «ilustrativo».
 */
import type { ColorSerie } from '../../components/coloresConcepto';
import { ETIQUETA_TIPO } from '../../components/tiposDato';
import { esIlustrativo } from '../../engine/proyecciones';
import type { PuntoAnual } from '../../engine/series-historicas';
import { TRAZO_MODELO, TRAZO_PUBLICADA } from './grafico-trazos';

/** Qué es la parte proyectada de una serie: salida de un modelo propio o proyección de una institución. */
export type OrigenProyeccion = 'modelo' | 'publicada';

export interface SerieProyectada {
  /** Clave estable (columna de la tabla de datos). */
  readonly clave: string;
  /** Etiqueta directa del gráfico y cabecera de la tabla. */
  readonly etiqueta: string;
  /** Histórico observado (puede faltar: p. ej., una serie solo proyectada). */
  readonly observado?: readonly PuntoAnual[];
  readonly proyeccion: readonly PuntoAnual[];
  readonly origen: OrigenProyeccion;
  /** Color del concepto, el mismo en toda la web (`coloresConcepto.ts`). */
  readonly color: ColorSerie;
}

export const TRAZOS_PROYECCION: Readonly<Record<OrigenProyeccion, string>> = {
  modelo: TRAZO_MODELO,
  publicada: TRAZO_PUBLICADA,
};

/** Primer año de la proyección de las series (el de inicio del tramo proyectado). */
export function anioInicioDe(series: readonly SerieProyectada[]): number | undefined {
  const inicios = series.flatMap((s) => (s.proyeccion[0] ? [s.proyeccion[0].anio] : []));
  return inicios.length === 0 ? undefined : Math.min(...inicios);
}

/** Primer año con dato en cualquiera de las series. */
export function anioPrimeroDe(series: readonly SerieProyectada[]): number {
  return Math.min(
    ...series.flatMap((s) => [...(s.observado ?? []), ...s.proyeccion].map((p) => p.anio)),
  );
}

/** Último año con dato en cualquiera de las series. */
export function anioFinDe(series: readonly SerieProyectada[]): number {
  return Math.max(
    ...series.flatMap((s) => [...(s.observado ?? []), ...s.proyeccion].map((p) => p.anio)),
  );
}

export const TIPO_OBSERVADO = ETIQUETA_TIPO.observado;
export const TIPO_PROYECCION = ETIQUETA_TIPO.proyeccion;
export const TIPO_ILUSTRATIVO = `${ETIQUETA_TIPO.proyeccion} (ilustrativa)`;

export type FilaProyeccion = Record<string, string | number | null>;

/**
 * Filas de la tabla alternativa: una por año, con la naturaleza del dato de ese año y un valor por
 * serie. Nunca hay en un mismo año un valor observado y uno proyectado de la misma serie.
 */
export function filasDeTabla(
  series: readonly SerieProyectada[],
  anioInicio: number | undefined,
  horizonte: number | undefined,
  /** Qué es lo anterior a la proyección: un dato observado o un cálculo de la web. */
  tipoPasado: string = TIPO_OBSERVADO,
): FilaProyeccion[] {
  const anios = [
    ...new Set(series.flatMap((s) => [...(s.observado ?? []), ...s.proyeccion].map((p) => p.anio))),
  ].sort((a, b) => a - b);
  const mapas = series.map(
    (s) => new Map([...(s.observado ?? []), ...s.proyeccion].map((p) => [p.anio, p.valor])),
  );
  return anios.map((anio) => {
    const proyectado = anioInicio !== undefined && anio >= anioInicio;
    const fila: FilaProyeccion = {
      anio: String(anio),
      tipo: !proyectado
        ? tipoPasado
        : esIlustrativo(anio, horizonte)
          ? TIPO_ILUSTRATIVO
          : TIPO_PROYECCION,
    };
    series.forEach((s, i) => {
      fila[s.clave] = mapas[i]?.get(anio) ?? null;
    });
    return fila;
  });
}
