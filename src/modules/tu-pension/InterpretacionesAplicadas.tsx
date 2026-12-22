import { formatearEuros } from '../../engine/formato';
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import { interpretacionesQueCambian } from './interpretaciones-aplicadas';
import type { LecturaVista } from './supuestos';

/**
 * Líneas junto al resultado (fase RV3): para cada interpretación de la norma que lleva aviso y que
 * cambia el importe de la persona, cuál se aplica y cuánto sería con la otra. Si ninguna cambia el
 * resultado, no se pinta nada. Si la opción que se aplica tiene su propia línea (`aviso`), se muestra esa. El selector de lecturas y los estados ya no se muestran.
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
                Con «{o.etiqueta}», {f.importeNombre} sería{' '}
                {formatearEuros(o.importe, { decimales: 2 })}.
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
