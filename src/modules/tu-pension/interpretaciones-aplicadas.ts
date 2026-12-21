/**
 * Interpretaciones de la norma que se muestran junto al resultado (fase RV3). Lógica pura: de las
 * lecturas del registro solo cuentan las que están «pendientes» y cuyo cambio modifica el importe de la
 * persona. La salvaguarda de la disposición transitoria trigésima cuarta queda fuera porque la
 * jubilación anticipada ya muestra sus dos resultados en su propio bloque.
 */
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import type { LecturaVista } from './supuestos';

/** Lecturas que solo se aplican a la jubilación parcial: no se muestran en las demás. */
const SOLO_PARCIAL: readonly string[] = ['jubilacion.maximaEnParcial', 'jubilacion.minimaParcial'];

/** Lecturas que solo se aplican a la jubilación activa: no se muestran en las demás. */
const SOLO_ACTIVA: readonly string[] = ['jubilacion.baseActiva'];

/** Lectura con su propio bloque en el resultado (rango o tabla de la anticipada voluntaria). */
export const LECTURA_CON_BLOQUE_PROPIO = 'jubilacion.salvaguardaDT34';

export interface InterpretacionAplicada {
  readonly id: string;
  readonly titulo: string;
  /** Etiqueta de la interpretación que aplica el cálculo. */
  readonly aplicada: string;
  /** Lo que mide el importe («la pensión mensual»). */
  readonly importeNombre: string;
  /** Las otras interpretaciones que cambian el importe, con el importe que darían. */
  readonly otras: readonly { readonly etiqueta: string; readonly importe: number }[];
}

export function interpretacionesQueCambian(
  lecturas: readonly LecturaVista[],
  modalidad?: ModalidadSimulada,
): readonly InterpretacionAplicada[] {
  return lecturas
    .filter((l) => l.estado === 'pendiente' && l.id !== LECTURA_CON_BLOQUE_PROPIO)
    .filter((l) => modalidad === 'parcial' || !SOLO_PARCIAL.includes(l.id))
    .filter((l) => modalidad === 'activa' || !SOLO_ACTIVA.includes(l.id))
    .filter((l) => l.alternativas.length > 0)
    .map((l) => ({
      id: l.id,
      titulo: l.titulo,
      aplicada: l.opciones.find((o) => o.valor === l.valorActual)?.etiqueta ?? l.valorActual,
      importeNombre: l.importeNombre,
      otras: l.alternativas.map((a) => ({ etiqueta: a.etiqueta, importe: a.importe })),
    }));
}
