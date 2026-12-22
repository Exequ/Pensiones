/**
 * Cálculos del bloque «Lo esencial» de la portada (fase RM). Lógica pura, sin React ni DOM: recibe
 * datos ya validados y devuelve cifras. Los textos y los formatos están en el componente.
 */
import type { ArchivoCronologia, PARAMETROS_NORMATIVOS } from './esquema-datos';

type ParametroNormativo = (typeof PARAMETROS_NORMATIVOS)[number];

type Norma = ArchivoCronologia['normas'][number];

/**
 * Parámetros de la fórmula de la pensión inicial de jubilación: la base reguladora (periodo de
 * cálculo), el porcentaje por años cotizados (escala) y el factor de sostenibilidad, que la ajustaba
 * a la esperanza de vida.
 */
export const PARAMETROS_FORMULA: readonly ParametroNormativo[] = [
  'periodo-calculo',
  'escala-porcentajes',
  'factor-sostenibilidad',
];

/** Rangos de norma que pueden cambiar la fórmula o la regla de revalorización (normas con rango de ley). */
export const RANGOS_CON_RANGO_DE_LEY: readonly string[] = ['Ley', 'Real Decreto-ley'];

/**
 * ¿Cambia la norma la fórmula de la pensión de jubilación o la revalorización? Cuenta un cambio de
 * revalorización salvo que la norma se limite a aplicar la regla legal en vigor
 * (`aplicaReglaVigente`). Solo normas con rango de ley.
 */
export function cambiaFormulaORevalorizacion(norma: Norma): boolean {
  if (!RANGOS_CON_RANGO_DE_LEY.includes(norma.rango)) return false;
  return norma.cambios.some(
    (c) =>
      PARAMETROS_FORMULA.includes(c.parametro) ||
      (c.parametro === 'revalorizacion' && c.aplicaReglaVigente !== true),
  );
}

export interface RecuentoReformas {
  /** Año de la primera norma del recuento. */
  readonly desde: number;
  /** Normas que cuentan, en orden de fecha. */
  readonly normas: readonly Norma[];
}

/**
 * Normas con rango de ley que, desde la norma `idInicio` (incluida), han cambiado la fórmula de la
 * pensión de jubilación o la revalorización de las pensiones.
 */
export function reformasDesde(normas: readonly Norma[], idInicio: string): RecuentoReformas {
  const inicio = normas.find((n) => n.id === idInicio);
  if (inicio === undefined) throw new Error(`La cronología no tiene la norma «${idInicio}»`);
  if (!cambiaFormulaORevalorizacion(inicio)) {
    throw new Error(`«${idInicio}» no cambia la fórmula ni la revalorización`);
  }
  const elegidas = normas
    .filter((n) => n.fecha >= inicio.fecha && cambiaFormulaORevalorizacion(n))
    .slice()
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  return { desde: Number(inicio.fecha.slice(0, 4)), normas: elegidas };
}

/**
 * Aumento, entre dos años de la salida de M4, de la diferencia entre las prestaciones contributivas de la
 * Seguridad Social y las cotizaciones que las pagan (fases RM3 y RA5b), en puntos del PIB. Los saldos son
 * el «saldo contributivo» de M4 en fracción del PIB (negativo si las prestaciones superan a las
 * cotizaciones); la diferencia es el saldo cambiado de signo. Positivo si la diferencia crece entre el
 * año observado y el último año de la proyección. Es el perímetro de la brecha contributiva sin Clases
 * Pasivas, que M4 no proyecta: por eso el aumento no se suma a la brecha total.
 */
export function aumentoDeLaDiferencia(saldoObservado: number, saldoFinal: number): number {
  if (!Number.isFinite(saldoObservado) || !Number.isFinite(saldoFinal)) {
    throw new Error('Los saldos de M4 no son numéricos');
  }
  return (saldoObservado - saldoFinal) * 100;
}
