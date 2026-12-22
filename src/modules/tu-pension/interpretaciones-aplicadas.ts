/**
 * Interpretaciones de la norma que se muestran junto al resultado (fase RV3). Lógica pura: de las
 * lecturas del registro solo cuentan las que llevan aviso (`aviso` en `lecturas-por-defecto.json`, fase
 * RA5) y cuyo cambio modifica el importe de la persona.
 */
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import type { LecturaVista } from './supuestos';

/** Lecturas que solo se aplican a la jubilación parcial: no se muestran en las demás. */
const SOLO_PARCIAL: readonly string[] = ['jubilacion.maximaEnParcial', 'jubilacion.minimaParcial'];

/** Lecturas que solo se aplican a la jubilación activa: no se muestran en las demás. */
const SOLO_ACTIVA: readonly string[] = ['jubilacion.baseActiva'];

export interface InterpretacionAplicada {
  readonly id: string;
  readonly titulo: string;
  /** Etiqueta de la interpretación que aplica el cálculo. */
  readonly aplicada: string;
  /** Línea propia de la opción que se aplica (`aviso` de su texto); sustituye a la general. */
  readonly aviso?: string;
  /** Lo que mide el importe («la pensión mensual»). */
  readonly importeNombre: string;
  /** Las otras interpretaciones que cambian el importe, con el importe que darían. */
  readonly otras: readonly {
    readonly etiqueta: string;
    readonly importe: number;
    /** Pago único y cantidad anual por demora con esa interpretación, solo si cambian. */
    readonly pagoUnico?: number;
    readonly cantidadAnual?: number;
  }[];
  /** Frase propia con la otra interpretación, si la lectura la tiene. */
  readonly siNoSeAplica?: string;
}

export function interpretacionesQueCambian(
  lecturas: readonly LecturaVista[],
  modalidad?: ModalidadSimulada,
): readonly InterpretacionAplicada[] {
  return lecturas
    .filter((l) => l.aviso)
    .filter((l) => modalidad === 'parcial' || !SOLO_PARCIAL.includes(l.id))
    .filter((l) => modalidad === 'activa' || !SOLO_ACTIVA.includes(l.id))
    .filter((l) => l.alternativas.length > 0)
    .map((l) => {
      const opcion = l.opciones.find((o) => o.valor === l.valorActual);
      return {
        id: l.id,
        titulo: l.titulo,
        aplicada: opcion?.etiqueta ?? l.valorActual,
        ...(opcion?.aviso === undefined ? {} : { aviso: opcion.aviso }),
        importeNombre: l.importeNombre,
        otras: l.alternativas.map(({ valor: _valor, ...a }) => a),
        ...(l.siNoSeAplica === undefined ? {} : { siNoSeAplica: l.siNoSeAplica }),
      };
    });
}
