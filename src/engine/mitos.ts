/**
 * Cálculos derivados de la página «Mitos y realidades» (fase `feat/fase-mitos`).
 *
 * Lógica pura, sin React ni DOM. Cada función es pequeña y reproducible desde los ficheros de
 * /data: la página no calcula nada por su cuenta. Ninguna función emite un veredicto; devuelven
 * magnitudes (medias, diferencias, años sin dato) con las que la interfaz contrasta cada
 * afirmación con su definición.
 */
import { cociente, diferencia, indiceBase100, type PuntoAnual } from './series-historicas.ts';

/** Años del intervalo [desde, hasta] que la serie no tiene (p. ej., los huecos de la revalorización). */
export function aniosSinDato(
  puntos: readonly PuntoAnual[],
  desde: number,
  hasta: number,
): number[] {
  const presentes = new Set(puntos.map((p) => p.anio));
  const faltan: number[] = [];
  for (let anio = desde; anio <= hasta; anio++) {
    if (!presentes.has(anio)) faltan.push(anio);
  }
  return faltan;
}

/** Agrupa años consecutivos en tramos: [2011, 2012, 2015] → [[2011, 2012], [2015, 2015]]. */
export function tramosDeAnios(anios: readonly number[]): [number, number][] {
  const tramos: [number, number][] = [];
  for (const anio of [...anios].sort((a, b) => a - b)) {
    const ultimo = tramos.at(-1);
    if (ultimo !== undefined && ultimo[1] === anio - 1) ultimo[1] = anio;
    else tramos.push([anio, anio]);
  }
  return tramos;
}

/**
 * Media aritmética simple de los valores anuales de [desde, hasta]. Exige que estén todos los
 * años del intervalo: con huecos no se promedia (falla), para no presentar como media del periodo
 * la de un subconjunto.
 */
export function mediaPeriodo(puntos: readonly PuntoAnual[], desde: number, hasta: number): number {
  const faltan = aniosSinDato(puntos, desde, hasta);
  if (faltan.length > 0) {
    throw new RangeError(`Faltan años para la media de ${desde} a ${hasta}: ${faltan.join(', ')}`);
  }
  const valores = puntos.filter((p) => p.anio >= desde && p.anio <= hasta);
  return valores.reduce((s, p) => s + p.valor, 0) / valores.length;
}

/** Fila de la comparación año a año entre la revalorización y una medida del IPC. */
export interface FilaRevalorizacion {
  readonly anio: number;
  /** Porcentaje de revalorización aplicado (`null` si /data no lo tiene). */
  readonly revalorizacion: number | null;
  readonly ipcMedia: number | null;
  readonly ipcDiciembre: number | null;
  /** Revalorización − IPC medio anual, en puntos porcentuales, solo si están las dos cifras. */
  readonly diferenciaMedia: number | null;
  /** Revalorización − IPC de diciembre, en puntos porcentuales, solo si están las dos cifras. */
  readonly diferenciaDiciembre: number | null;
}

/**
 * Una fila por año del intervalo, con las cifras que haya. Las diferencias solo se calculan donde
 * existen las dos cifras; no se rellena ningún hueco.
 */
export function filasRevalorizacion(
  revalorizacion: readonly PuntoAnual[],
  ipcMedia: readonly PuntoAnual[],
  ipcDiciembre: readonly PuntoAnual[],
  desde: number,
  hasta: number,
): FilaRevalorizacion[] {
  const valor = (s: readonly PuntoAnual[], a: number): number | null =>
    s.find((p) => p.anio === a)?.valor ?? null;
  const filas: FilaRevalorizacion[] = [];
  for (let anio = desde; anio <= hasta; anio++) {
    const r = valor(revalorizacion, anio);
    const m = valor(ipcMedia, anio);
    const d = valor(ipcDiciembre, anio);
    filas.push({
      anio,
      revalorizacion: r,
      ipcMedia: m,
      ipcDiciembre: d,
      diferenciaMedia: r !== null && m !== null ? r - m : null,
      diferenciaDiciembre: r !== null && d !== null ? r - d : null,
    });
  }
  return filas;
}

/** Proporción (fracción) de cada año: `parte ÷ total`, solo en los años comunes. */
export function proporcion(
  parte: readonly PuntoAnual[],
  total: readonly PuntoAnual[],
): PuntoAnual[] {
  const deTotal = new Map(total.map((p) => [p.anio, p.valor]));
  const salida: PuntoAnual[] = [];
  for (const p of parte) {
    const t = deTotal.get(p.anio);
    if (t === undefined) continue;
    if (t === 0) throw new RangeError(`Total nulo en ${p.anio}`);
    salida.push({ anio: p.anio, valor: p.valor / t });
  }
  return salida;
}

/** Diferencias por pares entre varias medidas de un mismo concepto (p. ej., las tres del saldo). */
export interface DiferenciaEntreMedidas {
  readonly etiqueta: string;
  readonly puntos: readonly PuntoAnual[];
}

export function diferenciasEntreMedidas(
  medidas: readonly { readonly etiqueta: string; readonly puntos: readonly PuntoAnual[] }[],
): DiferenciaEntreMedidas[] {
  const salida: DiferenciaEntreMedidas[] = [];
  for (let i = 0; i < medidas.length; i++) {
    for (let j = i + 1; j < medidas.length; j++) {
      const a = medidas[i];
      const b = medidas[j];
      if (a === undefined || b === undefined) continue;
      salida.push({
        etiqueta: `${a.etiqueta} − ${b.etiqueta}`,
        puntos: diferencia(a.puntos, b.puntos),
      });
    }
  }
  return salida;
}

/** Meses → años (con decimales), para mostrar edades legales en un eje de años. */
export function mesesAAnios(puntos: readonly PuntoAnual[]): PuntoAnual[] {
  return puntos.map((p) => ({ anio: p.anio, valor: p.valor / 12 }));
}

/** Razón (fracción) → porcentaje, para comparar cocientes empíricos con tasas de la OCDE. */
export function razonAPorcentaje(puntos: readonly PuntoAnual[]): PuntoAnual[] {
  return puntos.map((p) => ({ anio: p.anio, valor: p.valor * 100 }));
}

/** Valor del año con extremo (máximo por valor absoluto del mínimo, útil para «el menor saldo»). */
export function minimoPorValor(puntos: readonly PuntoAnual[]): PuntoAnual {
  const primero = puntos[0];
  if (primero === undefined) throw new RangeError('La serie no tiene puntos');
  return puntos.reduce((m, p) => (p.valor < m.valor ? p : m), primero);
}

/**
 * Índice en términos reales, con base 100 en `anioBase`: importe corriente ÷ índice de precios, rebasado.
 * Solo los años con las dos cifras. Mide cuánto crece por encima de los precios, no el nivel.
 */
export function indiceReal(
  importes: readonly PuntoAnual[],
  precios: readonly PuntoAnual[],
  anioBase: number,
): PuntoAnual[] {
  return indiceBase100(cociente(importes, precios), anioBase);
}

/**
 * Encadena tasas anuales (en %) desde `desde` hasta `hasta`: 100 en el año anterior a `desde` y, cada
 * año, el índice del anterior × (1 + tasa ÷ 100). Exige que no falte ningún año.
 */
export function indiceEncadenado(
  tasas: readonly PuntoAnual[],
  desde: number,
  hasta: number,
): PuntoAnual[] {
  const faltan = aniosSinDato(tasas, desde, hasta);
  if (faltan.length > 0) {
    throw new RangeError(`Faltan años para el índice de ${desde} a ${hasta}: ${faltan.join(', ')}`);
  }
  const salida: PuntoAnual[] = [{ anio: desde - 1, valor: 100 }];
  let indice = 100;
  for (let anio = desde; anio <= hasta; anio++) {
    indice *= 1 + (tasas.find((p) => p.anio === anio)?.valor ?? Number.NaN) / 100;
    salida.push({ anio, valor: indice });
  }
  return salida;
}

/** Sustituye el valor de un año (p. ej., la subida mayor que tuvieron las pensiones bajas en un año). */
export function conValorEn(
  puntos: readonly PuntoAnual[],
  anio: number,
  valor: number,
): PuntoAnual[] {
  return puntos.map((p) => (p.anio === anio ? { anio, valor } : p));
}

/** Comparación de la revalorización con el IPC medio en un periodo: año a año y en el conjunto. */
export interface BalanceRevalorizacion {
  readonly desde: number;
  readonly hasta: number;
  /** Años en los que la revalorización queda por encima, por debajo o igual que el IPC medio. */
  readonly encima: readonly number[];
  readonly debajo: readonly number[];
  readonly iguales: readonly number[];
  /** Índices con base 100 en el año anterior a `desde`. */
  readonly revalorizacion: readonly PuntoAnual[];
  readonly precios: readonly PuntoAnual[];
  /** Revalorización acumulada ÷ precios − 1, al final del periodo (fracción). */
  readonly diferencia: number;
  /**
   * La misma diferencia si cada revalorización se compara con los precios del año anterior, que es el
   * que recoge la regla actual (revalorizaciones de `desde + 1` a `hasta + 1`).
   */
  readonly diferenciaConDesfase: number;
}

/**
 * `precios` es el índice medio anual del IPC. El recuento año a año usa las tasas publicadas, con su
 * redondeo; el conjunto, el índice, para no acumular ese redondeo.
 */
export function balanceRevalorizacion(
  revalorizacion: readonly PuntoAnual[],
  ipcMedio: readonly PuntoAnual[],
  precios: readonly PuntoAnual[],
  desde: number,
  hasta: number,
): BalanceRevalorizacion {
  const diferencias = diferencia(revalorizacion, ipcMedio).filter(
    (p) => p.anio >= desde && p.anio <= hasta,
  );
  if (diferencias.length !== hasta - desde + 1) {
    throw new RangeError(`Faltan años para comparar de ${desde} a ${hasta}`);
  }
  const anios = (cumple: (v: number) => boolean) =>
    diferencias.filter((p) => cumple(p.valor)).map((p) => p.anio);
  const indicePrecios = indiceBase100(precios, desde - 1).filter(
    (p) => p.anio >= desde - 1 && p.anio <= hasta,
  );
  const alFinal = indicePrecios.at(-1);
  if (alFinal?.anio !== hasta) throw new RangeError(`Falta el índice de precios de ${hasta}`);
  const frente = (d: number, h: number) =>
    (indiceEncadenado(revalorizacion, d, h).at(-1)?.valor ?? Number.NaN) / alFinal.valor - 1;
  return {
    desde,
    hasta,
    encima: anios((v) => v > 0),
    debajo: anios((v) => v < 0),
    iguales: anios((v) => v === 0),
    revalorizacion: indiceEncadenado(revalorizacion, desde, hasta),
    precios: indicePrecios,
    diferencia: frente(desde, hasta),
    diferenciaConDesfase: frente(desde + 1, hasta + 1),
  };
}

/** Diferencia con los precios de una pensión según el año en que empieza la comparación. */
export interface VarianteDePartida {
  readonly desde: number;
  readonly diferencia: number;
  readonly diferenciaConDesfase: number;
}

/** El mismo balance con varios años de partida: el resultado del conjunto depende de cuándo se empieza. */
export function variantesDePartida(
  revalorizacion: readonly PuntoAnual[],
  ipcMedio: readonly PuntoAnual[],
  precios: readonly PuntoAnual[],
  partidas: readonly number[],
  hasta: number,
): VarianteDePartida[] {
  return partidas.map((desde) => {
    const b = balanceRevalorizacion(revalorizacion, ipcMedio, precios, desde, hasta);
    return {
      desde,
      diferencia: b.diferencia,
      diferenciaConDesfase: b.diferenciaConDesfase,
    };
  });
}

const PAGAS_AL_ANIO = 14;
const MESES_AL_ANIO = 12;

/** Importe mensual de una pensión, que se cobra en catorce pagas, repartido en doce meses. */
export const enDocePagas = (mensual: number): number => (mensual * PAGAS_AL_ANIO) / MESES_AL_ANIO;
