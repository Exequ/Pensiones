/**
 * Aviso del periodo mínimo de cotización en la incapacidad permanente y en la supervivencia (fase RA5,
 * respuesta actuarial del 22-12-2026, punto 2.1). Los días cotizados por pagas extraordinarias también
 * cuentan para completar ese periodo; en la jubilación no, porque la ley los excluye expresamente
 * (art. 205.1.b TRLGSS). El motor no los suma, porque el número de días por año no consta en una fuente
 * descargada (docs/PENDIENTE_DATOS.md): cuando falta periodo, lo dice.
 */
import type { Requisito } from '../jubilacion/tipos.ts';

export const AVISO_PAGAS_EXTRAORDINARIAS =
  'Los días cotizados por pagas extraordinarias también cuentan para el periodo mínimo y podrían completarlo. Este cálculo no los suma.';

/** Requisitos de los dos motores que miden un periodo mínimo de cotización. */
const PERIODOS_MINIMOS: ReadonlySet<string> = new Set([
  'carencia',
  'carencia-parcial',
  'carencia-reciente',
  'carencia-alta',
  'carencia-sin-alta',
]);

/**
 * `true` si un periodo mínimo no se cumple y hay algo cotizado en él: sin ningún día cotizado no hay
 * pagas extraordinarias que sumar.
 */
export function podrianCompletarloLasPagasExtra(
  requisitos: readonly Pick<Requisito, 'id' | 'cumple' | 'valor'>[],
): boolean {
  return requisitos.some((q) => PERIODOS_MINIMOS.has(q.id) && !q.cumple && q.valor > 0);
}
