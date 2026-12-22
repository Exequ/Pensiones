import type { MotorOfrecido } from '../../engine/comparar-lecturas';
import { filasDelPanel, type LecturaVista } from '../tu-pension/supuestos';

/**
 * Interpretaciones de la norma que se enseñan en «Cómo se calcula» (fase RV3): solo las que
 * llevan aviso en el registro (fase RA5). No se muestran ni el estado ni las demás.
 */
export function interpretacionesDe(motor: MotorOfrecido): readonly LecturaVista[] {
  return filasDelPanel(undefined, undefined, motor).filter((l) => l.aviso);
}
