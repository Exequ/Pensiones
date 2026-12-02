/**
 * Cálculos de la fase R14 («Cotizantes»): cociente de afiliados por pensión de serie larga, cociente
 * de la pensión media de las altas entre la de las bajas, aportación de cada nacionalidad al cambio de
 * los afiliados y descomposición «población × tasa». Lógica pura, sin React ni DOM.
 */
import type { PuntoAnual } from './series-historicas';

/** Valor de un año o `undefined`. */
function en(puntos: readonly PuntoAnual[], anio: number): number | undefined {
  return puntos.find((p) => p.anio === anio)?.valor;
}

/**
 * Afiliados a último día de diciembre del año t entre las pensiones en vigor el día 1 de enero del
 * año t+1. Solo los años con los dos datos y denominador positivo.
 */
export function afiliadosPorPensionDiciembreEnero(
  afiliadosDiciembre: readonly PuntoAnual[],
  pensionesEnero: readonly PuntoAnual[],
): PuntoAnual[] {
  return afiliadosDiciembre.flatMap(({ anio, valor }) => {
    const pensiones = en(pensionesEnero, anio + 1);
    return pensiones === undefined || pensiones <= 0 ? [] : [{ anio, valor: valor / pensiones }];
  });
}

/** Cociente año a año de dos series (numerador ÷ denominador), solo con los dos datos. */
export function cocienteAnual(
  numerador: readonly PuntoAnual[],
  denominador: readonly PuntoAnual[],
): PuntoAnual[] {
  return numerador.flatMap(({ anio, valor }) => {
    const d = en(denominador, anio);
    return d === undefined || d === 0 ? [] : [{ anio, valor: valor / d }];
  });
}

export interface FilaNacionalidad {
  readonly anio: number;
  readonly total: number;
  readonly espanola: number;
  /** Total menos nacionalidad española (otras nacionalidades, apátridas y no consta). */
  readonly resto: number;
  /** Variación respecto del año anterior (null el primer año). */
  readonly variacionTotal: number | null;
  readonly variacionEspanola: number | null;
  readonly variacionResto: number | null;
}

/**
 * Afiliados por nacionalidad y aportación de cada grupo a la variación anual del total. Las dos
 * aportaciones suman exactamente la variación del total, porque el resto se define como total menos
 * nacionalidad española.
 */
export function afiliadosPorNacionalidad(
  total: readonly PuntoAnual[],
  espanola: readonly PuntoAnual[],
): FilaNacionalidad[] {
  const filas = total.flatMap(({ anio, valor }) => {
    const e = en(espanola, anio);
    return e === undefined ? [] : [{ anio, total: valor, espanola: e, resto: valor - e }];
  });
  return filas.map((f, i) => {
    const previa = filas[i - 1];
    const consecutivo = previa !== undefined && previa.anio === f.anio - 1;
    return {
      ...f,
      variacionTotal: consecutivo ? f.total - previa.total : null,
      variacionEspanola: consecutivo ? f.espanola - previa.espanola : null,
      variacionResto: consecutivo ? f.resto - previa.resto : null,
    };
  });
}

export interface FilaPoblacionTasa {
  readonly anio: number;
  readonly afiliados: number;
  readonly poblacion: number;
  /** Afiliados ÷ población. */
  readonly tasa: number;
  /** Variación de los afiliados respecto del año anterior (null el primer año). */
  readonly variacion: number | null;
  /** Parte de la variación atribuida al cambio de la población (tasa media de los dos años). */
  readonly efectoPoblacion: number | null;
  /** Parte de la variación atribuida al cambio de la tasa (población media de los dos años). */
  readonly efectoTasa: number | null;
}

/**
 * Descomposición «población × tasa» de la variación anual de los afiliados de un grupo:
 * A = P · T, con T = A / P. La variación ΔA = ΔP · (T₀ + T₁)/2 + ΔT · (P₀ + P₁)/2 es exacta (los dos
 * efectos suman la variación) y simétrica entre los dos años.
 */
export function descomponerPoblacionTasa(
  afiliados: readonly PuntoAnual[],
  poblacion: readonly PuntoAnual[],
): FilaPoblacionTasa[] {
  const base = afiliados.flatMap(({ anio, valor }) => {
    const p = en(poblacion, anio);
    return p === undefined || p <= 0
      ? []
      : [{ anio, afiliados: valor, poblacion: p, tasa: valor / p }];
  });
  return base.map((f, i) => {
    const previa = base[i - 1];
    if (previa === undefined || previa.anio !== f.anio - 1) {
      return { ...f, variacion: null, efectoPoblacion: null, efectoTasa: null };
    }
    const efectoPoblacion = (f.poblacion - previa.poblacion) * ((f.tasa + previa.tasa) / 2);
    const efectoTasa = (f.tasa - previa.tasa) * ((f.poblacion + previa.poblacion) / 2);
    return { ...f, variacion: f.afiliados - previa.afiliados, efectoPoblacion, efectoTasa };
  });
}
