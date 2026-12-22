import { formatearEuros } from '../../engine/formato';
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import {
  interpretacionesQueCambian,
  type InterpretacionAplicada,
} from './interpretaciones-aplicadas';
import type { LecturaVista } from './supuestos';

const euros = (v: number): string => formatearEuros(v, { decimales: 2 });

/** Lo que se cobraría por la demora aparte de la pensión, si cambia. */
function demora(o: InterpretacionAplicada['otras'][number]): string {
  const parte = (nombre: string, articulo: string, v: number | undefined): string =>
    v === undefined
      ? ''
      : v === 0
        ? `, sin ${nombre}`
        : `, con ${articulo} ${nombre} de ${euros(v)}`;
  return parte('pago único', 'un', o.pagoUnico) + parte('cantidad anual', 'una', o.cantidadAnual);
}

/**
 * Líneas junto al resultado (fase RV3): para cada interpretación de la norma que lleva aviso y que
 * cambia el importe de la persona, cuál se aplica y cuánto sería con la otra. Si ninguna cambia el
 * resultado, no se pinta nada. Si la opción que se aplica tiene su propia línea (`aviso`), se muestra
 * esa. El selector de lecturas y los estados ya no se muestran.
 */
export function InterpretacionesAplicadas({
  lecturas,
  modalidad,
}: {
  lecturas: readonly LecturaVista[];
  modalidad?: ModalidadSimulada;
}) {
  const filas = interpretacionesQueCambian(lecturas, modalidad);
  if (filas.length === 0) return null;
  return (
    <div className="tp-intervienen tp-interpretaciones">
      {filas.map((f) =>
        f.aviso === undefined ? (
          <p key={f.id}>
            <strong>{f.titulo}.</strong> Se aplica «{f.aplicada}».{' '}
            {f.otras.map((o, i) => (
              <span key={o.etiqueta}>
                {i > 0 ? ' ' : ''}
                {f.siNoSeAplica ?? `Con «${o.etiqueta}», ${f.importeNombre} sería`}{' '}
                {euros(o.importe)}
                {f.siNoSeAplica === undefined ? '' : ' al mes'}
                {demora(o)}.
              </span>
            ))}
          </p>
        ) : (
          <p key={f.id}>{f.aviso}</p>
        ),
      )}
    </div>
  );
}
