/**
 * Escala del gasto en pensiones (fase RC): expresa un gasto anual como el tiempo de gasto en
 * pensiones del mismo año que tiene la misma cuantía. Lógica pura, sin React ni DOM.
 *
 * Definición. Con G el gasto del concepto en el año t, P el gasto anual en pensiones del mismo año t
 * (en la misma unidad que G) y D la duración de ese año en días del calendario (365 o 366):
 *
 *     tiempo equivalente (en días) = G ÷ (P ÷ D)
 *
 * Reglas:
 * - Solo se convierten flujos anuales entre sí y del mismo año: si el año del concepto y el del
 *   denominador no coinciden, el resultado es «no convertible». No se interpola ni se convierte
 *   entre años distintos.
 * - Sin dato del concepto o del gasto en pensiones, o con un gasto en pensiones nulo o negativo
 *   (el cociente no está definido), también es «no convertible».
 * - Un gasto cero es convertible y da cero días, cero horas y cero minutos.
 * - Redondeo: el tiempo se pasa a minutos y se redondea una sola vez al minuto entero más próximo
 *   (las mitades hacia arriba). Después se descompone sin más redondeos: un día son 1.440 minutos y
 *   una hora, 60. Los días no se pasan a años: un gasto mayor que el de pensiones del año da más
 *   días que los del año.
 * - Las unidades del concepto y de las pensiones han de ser las mismas: la función no las convierte.
 */

/** Minutos de una hora y de un día. */
export const MINUTOS_POR_HORA = 60;
export const MINUTOS_POR_DIA = 24 * MINUTOS_POR_HORA;

/** Año bisiesto del calendario gregoriano. */
export function esBisiesto(anio: number): boolean {
  return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
}

/** Duración del año del calendario en días: 365, o 366 si es bisiesto. */
export function diasDelAnio(anio: number): 365 | 366 {
  if (!Number.isInteger(anio)) throw new RangeError(`Año no válido: ${anio}`);
  return esBisiesto(anio) ? 366 : 365;
}

export interface TiempoDescompuesto {
  readonly dias: number;
  readonly horas: number;
  readonly minutos: number;
}

/** Descompone un número entero de minutos en días, horas (0 a 23) y minutos (0 a 59). */
export function descomponerMinutos(minutosTotales: number): TiempoDescompuesto {
  if (!Number.isInteger(minutosTotales) || minutosTotales < 0) {
    throw new RangeError(`Los minutos han de ser un entero no negativo: ${minutosTotales}`);
  }
  const dias = Math.floor(minutosTotales / MINUTOS_POR_DIA);
  const resto = minutosTotales - dias * MINUTOS_POR_DIA;
  const horas = Math.floor(resto / MINUTOS_POR_HORA);
  return { dias, horas, minutos: resto - horas * MINUTOS_POR_HORA };
}

export interface EntradaEscala {
  /** Gasto anual del concepto (misma unidad que `gastoPensiones`); `undefined` si no hay dato. */
  readonly gasto: number | null | undefined;
  /** Año al que se refiere el gasto del concepto. */
  readonly anioGasto: number;
  /** Gasto anual en pensiones del denominador; `undefined` si no hay dato. */
  readonly gastoPensiones: number | null | undefined;
  /** Año al que se refiere el gasto en pensiones. */
  readonly anioPensiones: number;
}

export type MotivoNoConvertible =
  | 'anio-no-valido'
  | 'anios-distintos'
  | 'sin-dato-del-concepto'
  | 'sin-dato-de-pensiones'
  | 'gasto-no-valido'
  | 'pensiones-no-positivas';

export interface EscalaConvertible {
  readonly convertible: true;
  readonly anio: number;
  /** 365 o 366, según el calendario del año. */
  readonly diasDelAnio: 365 | 366;
  /** Tiempo equivalente en días, sin redondear (puede tener decimales y superar la duración del año). */
  readonly diasExactos: number;
  /** Minutos del tiempo equivalente, redondeados al minuto entero más próximo. */
  readonly minutosTotales: number;
  readonly tiempo: TiempoDescompuesto;
}

export interface EscalaNoConvertible {
  readonly convertible: false;
  readonly motivo: MotivoNoConvertible;
}

export type ResultadoEscala = EscalaConvertible | EscalaNoConvertible;

const noConvertible = (motivo: MotivoNoConvertible): EscalaNoConvertible => ({
  convertible: false,
  motivo,
});

const esNumero = (v: number | null | undefined): v is number =>
  typeof v === 'number' && Number.isFinite(v);

/** Convierte un gasto anual en su tiempo equivalente de gasto en pensiones del mismo año. */
export function equivalenteEnTiempo(entrada: EntradaEscala): ResultadoEscala {
  const { gasto, anioGasto, gastoPensiones, anioPensiones } = entrada;
  if (!Number.isInteger(anioGasto) || !Number.isInteger(anioPensiones)) {
    return noConvertible('anio-no-valido');
  }
  if (anioGasto !== anioPensiones) return noConvertible('anios-distintos');
  if (gasto === null || gasto === undefined) return noConvertible('sin-dato-del-concepto');
  if (gastoPensiones === null || gastoPensiones === undefined) {
    return noConvertible('sin-dato-de-pensiones');
  }
  if (!esNumero(gasto) || gasto < 0) return noConvertible('gasto-no-valido');
  if (!esNumero(gastoPensiones) || gastoPensiones <= 0) {
    return noConvertible('pensiones-no-positivas');
  }
  const dias = diasDelAnio(anioGasto);
  // Se multiplica antes de dividir para no acumular el error de un cociente intermedio.
  const minutosExactos = (gasto * dias * MINUTOS_POR_DIA) / gastoPensiones;
  const minutosTotales = Math.round(minutosExactos);
  return {
    convertible: true,
    anio: anioGasto,
    diasDelAnio: dias,
    diasExactos: (gasto * dias) / gastoPensiones,
    minutosTotales,
    tiempo: descomponerMinutos(minutosTotales),
  };
}

// ---------------------------------------------------------------------------
// Saldo como porcentaje de los ingresos por un impuesto (pestaña de recaudación)
// ---------------------------------------------------------------------------

/**
 * Criterio de registro de una cifra. Solo se dividen cifras del mismo criterio: `sec` es el sistema
 * europeo de cuentas, `presupuestario` los derechos y obligaciones reconocidos de un presupuesto y
 * `caja` los cobros y pagos efectivos.
 */
export type CriterioRegistro = 'sec' | 'presupuestario' | 'caja';

export interface EntradaSaldoSobreIngresos {
  /** Saldo (capacidad positiva, necesidad negativa); misma unidad que `ingresos`. */
  readonly saldo: number | null | undefined;
  readonly anioSaldo: number;
  readonly criterioSaldo: CriterioRegistro;
  /** Ingresos por el impuesto; `undefined` si no hay dato con ese criterio. */
  readonly ingresos: number | null | undefined;
  readonly anioIngresos: number;
  readonly criterioIngresos: CriterioRegistro;
}

export type MotivoSaldoNoConvertible =
  | 'anios-distintos'
  | 'criterios-distintos'
  | 'sin-dato-del-saldo'
  | 'sin-dato-de-ingresos'
  | 'ingresos-no-positivos'
  | 'saldo-no-valido';

export type ResultadoSaldoSobreIngresos =
  | {
      readonly convertible: true;
      /** Saldo ÷ ingresos, como fracción (se muestra como porcentaje). Negativa si hay necesidad. */
      readonly fraccion: number;
    }
  | { readonly convertible: false; readonly motivo: MotivoSaldoNoConvertible };

/**
 * Saldo ÷ ingresos por un impuesto del mismo año y del mismo criterio de registro. Si el año o el
 * criterio no coinciden, o falta algún dato, el resultado es «no convertible»: no se interpola ni
 * se convierte entre criterios.
 */
export function saldoSobreIngresos(e: EntradaSaldoSobreIngresos): ResultadoSaldoSobreIngresos {
  if (e.anioSaldo !== e.anioIngresos) return { convertible: false, motivo: 'anios-distintos' };
  if (e.criterioSaldo !== e.criterioIngresos) {
    return { convertible: false, motivo: 'criterios-distintos' };
  }
  if (e.saldo === null || e.saldo === undefined) {
    return { convertible: false, motivo: 'sin-dato-del-saldo' };
  }
  if (e.ingresos === null || e.ingresos === undefined) {
    return { convertible: false, motivo: 'sin-dato-de-ingresos' };
  }
  if (!esNumero(e.saldo)) return { convertible: false, motivo: 'saldo-no-valido' };
  if (!esNumero(e.ingresos) || e.ingresos <= 0) {
    return { convertible: false, motivo: 'ingresos-no-positivos' };
  }
  return { convertible: true, fraccion: e.saldo / e.ingresos };
}
