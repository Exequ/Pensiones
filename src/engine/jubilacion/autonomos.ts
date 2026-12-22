/**
 * Reglas propias de los autónomos (RETA) en la jubilación (Fase RS4). El art. 318.d) TRLGSS remite a los
 * artículos del Régimen General sobre edad, cuantía, anticipada voluntaria y demora, con estas diferencias:
 *
 * - **Bases**: cada base mensual queda entre la mínima y la máxima del régimen en ese mes (art. 308; desde
 *   las tablas por rendimientos, la mínima es la más baja de ellas). El tope máximo es el de todos los
 *   regímenes (art. 19.2).
 * - **Meses sin cotizar**: no se integran con la base mínima (el art. 318.d excluye el art. 209.1.b); entran
 *   con base cero. La excepción son los seis meses siguientes a la extinción de una prestación por cese
 *   de actividad (art. 322, párrafo 2.º, para jubilaciones desde su entrada en vigor).
 * - **Desde la edad ordinaria**: los autónomos en alta quedan exentos de cotizar (art. 311). La base de esos
 *   meses es el promedio de las del año natural anterior más la variación media del IPC de ese año, sin
 *   bajar de la mínima del tramo 1 de la tabla general (art. 320.2). No cuentan para el porcentaje ni para
 *   el periodo mínimo (art. 322) y sí para la demora (lecturas `mesesExentosPorcentaje` y
 *   `mesesExentosDemora`). Los dos años dentro de los últimos quince se miran hacia atrás desde el primer
 *   mes exento (art. 205.1.b, párrafo 2.º).
 *
 * Todas las cifras salen de data/parametros/reta-*. El Régimen General no pasa por este módulo.
 */
import { procesarCarrera, type CarreraProcesada } from './carrera.ts';
import type { LagunasPropias } from './base-reguladora.ts';
import type { Contexto, ImporteConReferencia } from './contexto.ts';
import {
  escalonEn,
  parametro,
  ref,
  valorExacto,
  type ParametrosReta,
  type SerieEscalonada,
} from './parametros.ts';
import {
  anioDeMes,
  mesAbsDe,
  mesesCumplidos,
  parsearMes,
  type Fecha,
  type MesAbs,
} from './tiempo.ts';
import type { Carrera, OpcionesJubilacion } from './tipos.ts';

export const FICHERO_REGLAS_RETA = 'reta-jubilacion-reglas';

export interface CarreraAutonomos extends CarreraProcesada {
  /** Meses cuya base se elevó a la mínima del régimen. */
  readonly mesesElevados: number;
  /** Meses en alta exentos de cotizar, con la base del art. 320.2. */
  readonly mesesExentos: ReadonlySet<MesAbs>;
}

export const regla = (reta: ParametrosReta, id: string): number =>
  parametro(reta.reglas, id, FICHERO_REGLAS_RETA);

export const refRegla = (id: string): string => ref(FICHERO_REGLAS_RETA, id);

/** Último año con bases publicadas. */
function ultimoAnio(serie: SerieEscalonada): number {
  return anioDeMes(serie.escalones[serie.escalones.length - 1]?.desde ?? 0);
}

/**
 * Valor de una serie en un mes; después del último año publicado, la base mínima crece con el IPC del
 * escenario (misma regla que la base mínima del Régimen General en `contexto.ts`).
 */
function minimaEn(
  ctx: Contexto,
  serie: SerieEscalonada,
  mes: MesAbs,
): ImporteConReferencia | undefined {
  const e = escalonEn(serie, mes);
  if (e === undefined) return undefined;
  const refs = [ref(serie.fichero, e.id)];
  const ultimo = ultimoAnio(serie);
  const anio = anioDeMes(mes);
  if (anio <= ultimo) return { valor: e.valor, refs };
  ctx.avisos.add(
    `Base mínima de autónomos posterior a ${ultimo}: crece con el IPC del escenario (las tablas de esos años no están publicadas).`,
  );
  return { valor: e.valor * (ctx.indiceAnual(anio - 1) / ctx.indiceAnual(ultimo - 1)), refs };
}

/** Base mínima del régimen en un mes; `undefined` antes del primer dato. */
export function baseMinimaAutonomos(ctx: Contexto, mes: MesAbs): ImporteConReferencia | undefined {
  return minimaEn(ctx, ctx.params.reta.baseMinima, mes);
}

/** Base máxima del régimen en un mes; después del último dato, la del Régimen General (mismo tope). */
export function baseMaximaAutonomos(ctx: Contexto, mes: MesAbs): ImporteConReferencia | undefined {
  const serie = ctx.params.reta.baseMaxima;
  const anio = anioDeMes(mes);
  if (anio > ultimoAnio(serie)) return ctx.baseMaxima(anio);
  const e = escalonEn(serie, mes);
  return e === undefined ? undefined : { valor: e.valor, refs: [ref(serie.fichero, e.id)] };
}

/** Mínima del tramo 1 de la tabla general; antes de las tablas, la mínima del régimen. */
function minimaGeneral(ctx: Contexto, mes: MesAbs): ImporteConReferencia | undefined {
  return minimaEn(ctx, ctx.params.reta.baseMinimaGeneral, mes) ?? baseMinimaAutonomos(ctx, mes);
}

/** Variación media del IPC de un año, en tanto por uno (publicada o, si no la hay, la del índice). */
function variacionMedia(ctx: Contexto, anio: number): number {
  const publicada =
    ctx.escenario?.sustituirHistoricoIPC === true
      ? undefined
      : valorExacto(ctx.params.reta.ipcVariacionMedia, anio);
  return publicada !== undefined
    ? publicada / 100
    : ctx.indiceAnual(anio) / ctx.indiceAnual(anio - 1) - 1;
}

/**
 * Primer mes exento de cotizar: el siguiente al de la edad (o ese mismo si se cumple el día uno). Antes de
 * la redacción vigente, los supuestos de edad y cotización del art. 311 original.
 */
function esMesExento(
  reta: ParametrosReta,
  nac: Fecha,
  fechaEdad: Fecha | undefined,
  cotizadosAntes: (mes: MesAbs) => number,
  mes: MesAbs,
): boolean {
  const anio = anioDeMes(mes);
  if (anio >= regla(reta, 'exencion-edad-ordinaria-desde-anio')) {
    if (fechaEdad === undefined) return false;
    return mes >= mesAbsDe(fechaEdad) + (fechaEdad.dia === 1 ? 0 : 1);
  }
  const edad = mesesCumplidos(nac, { anio, mes: (mes % 12) + 1, dia: 1 });
  return ['a', 'b'].some(
    (s) =>
      edad >= regla(reta, `exencion-2016-edad-${s}-meses`) &&
      cotizadosAntes(mes) >= regla(reta, `exencion-2016-cotizacion-${s}-meses`),
  );
}

/**
 * Carrera de un autónomo: bases dentro de los límites de cada mes y, desde la edad ordinaria, las bases del
 * art. 320.2 en los meses en alta. `fechaEdad` es la fecha en que se cumple la edad ordinaria.
 */
export function procesarCarreraAutonomos(
  carrera: Carrera,
  ctx: Contexto,
  topeBases: boolean,
  nac: Fecha,
  fechaEdad: (bases: ReadonlyMap<MesAbs, number>) => Fecha | undefined,
): CarreraAutonomos {
  const reta = ctx.params.reta;
  const bruta = procesarCarrera(carrera, ctx, false);
  const bases = new Map<MesAbs, number>();
  let mesesTopados = 0;
  let mesesElevados = 0;
  const meses = [...bruta.bases.keys()].sort((a, b) => a - b);
  const fecha = fechaEdad(bruta.bases);
  const exentos = new Set<MesAbs>();
  meses.forEach((m, i) => {
    const maxima = topeBases ? baseMaximaAutonomos(ctx, m)?.valor : undefined;
    if (esMesExento(reta, nac, fecha, () => i, m)) {
      const anterior = anioDeMes(m) - 1;
      const delAnio: number[] = [];
      for (let k = anterior * 12; k < (anterior + 1) * 12; k++) {
        const b = bases.get(k);
        if (b !== undefined) delAnio.push(b);
      }
      const promedio =
        delAnio.length === 0 ? 0 : delAnio.reduce((a, b) => a + b, 0) / delAnio.length;
      const suelo = minimaGeneral(ctx, m)?.valor ?? 0;
      const base = Math.max(suelo, promedio * (1 + variacionMedia(ctx, anterior)));
      bases.set(m, Math.min(base, maxima ?? Number.POSITIVE_INFINITY));
      exentos.add(m);
      return;
    }
    let base = bruta.bases.get(m) as number;
    const minima = topeBases ? baseMinimaAutonomos(ctx, m)?.valor : undefined;
    if (maxima !== undefined && base > maxima) {
      base = maxima;
      mesesTopados++;
    } else if (minima !== undefined && base < minima) {
      base = minima;
      mesesElevados++;
    }
    bases.set(m, base);
  });
  return { bases, primerMes: bruta.primerMes, mesesTopados, mesesElevados, mesesExentos: exentos };
}

/**
 * Mes en que cesó la obligación de cotizar de quien se jubila en alta y exento (art. 205.1.b, párrafo 2.º,
 * TRLGSS): el primer mes exento. `undefined` si el mes anterior al hecho causante no es un mes exento.
 */
export function mesFinObligacion(
  mesesExentos: ReadonlySet<MesAbs>,
  mesHechoCausante: MesAbs,
): MesAbs | undefined {
  return mesesExentos.has(mesHechoCausante - 1) ? Math.min(...mesesExentos) : undefined;
}

/** Lagunas de los autónomos: base cero, salvo los meses siguientes a un cese de actividad (art. 322). */
export function lagunasAutonomos(
  ctx: Contexto,
  anioHechoCausante: number,
  opciones: OpcionesJubilacion,
): LagunasPropias {
  const reta = ctx.params.reta;
  const integrados = new Set<MesAbs>();
  const fines = opciones.finesCeseActividad ?? [];
  const vigente = anioHechoCausante >= regla(reta, 'cese-lagunas-desde-anio');
  if (fines.length > 0 && !vigente) {
    ctx.avisos.add(
      `Los meses sin cotizar tras un cese de actividad solo se rellenan en las jubilaciones desde ${regla(reta, 'cese-lagunas-desde-anio')}.`,
    );
  }
  for (const fin of fines) {
    const m = parsearMes(fin);
    if (vigente) for (let k = 1; k <= regla(reta, 'cese-lagunas-meses'); k++) integrados.add(m + k);
  }
  const pct = regla(reta, 'cese-lagunas-pct');
  const sinIntegrar = { pct: 0, refs: [refRegla('lagunas-sin-integrar')] };
  const integrada = {
    pct,
    refs: [refRegla('cese-lagunas-meses'), refRegla('cese-lagunas-pct')],
  };
  return {
    integrar: (_orden, mes) => {
      if (!integrados.has(mes)) return sinIntegrar;
      const conTabla = escalonEn(reta.baseMinimaGeneral, mes) !== undefined;
      return conTabla || ctx.lecturas.lagunasCeseSinTablaGeneral === 'minima-del-regimen'
        ? integrada
        : sinIntegrar;
    },
    baseMinima: (mes) => minimaGeneral(ctx, mes) ?? { valor: 0, refs: [] },
    refs: [refRegla('lagunas-sin-integrar')],
  };
}
