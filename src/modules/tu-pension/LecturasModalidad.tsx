import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import { Collapsible } from '../../components/Collapsible';
import { lecturasQueIntervienenModalidad } from './intervienen';
import type { LecturaVista } from './supuestos';
import { TEXTOS_MODALIDAD as T } from './textos-modalidad';

/**
 * Lecturas abiertas que intervienen en la jubilación anticipada o demorada (Fase RS), en un
 * desplegable cerrado: título, estado, motivo del registro (con su fecha) y efecto en el resultado.
 * Cambiar el valor de una lectura se hace en «Supuestos y lecturas».
 */
export function LecturasModalidad({
  lecturas,
  modalidad,
}: {
  lecturas: readonly LecturaVista[];
  modalidad?: ModalidadSimulada;
}) {
  const visibles = lecturasQueIntervienenModalidad(lecturas, modalidad);
  if (visibles.length === 0) return null;
  return (
    <Collapsible titulo={T.lecturasTitulo} className="tp-intervienen">
      <p>{T.lecturasIntro}</p>
      <ul className="tp-lecturas">
        {visibles.map((l) => (
          <li key={l.id} className={`tp-lectura tp-lectura-${l.estado}`}>
            <h4>{l.titulo}</h4>
            <dl className="tp-lectura-datos">
              <div>
                <dt>{T.lecturasEstado}</dt>
                <dd>
                  <span className="tp-etiqueta-estado">{l.etiquetaEstado}</span>{' '}
                  {l.explicacionEstado}
                </dd>
              </div>
              <div>
                <dt>{T.lecturasMotivo}</dt>
                <dd>
                  {l.motivo ? (
                    <>
                      {l.motivo} (<time dateTime={l.fechaEstado}>{l.fechaEstado}</time>)
                    </>
                  ) : (
                    'Sin decidir todavía.'
                  )}
                </dd>
              </div>
              <div>
                <dt>{T.lecturasEfecto}</dt>
                <dd>{l.efecto ?? T.lecturasSinEfecto}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </Collapsible>
  );
}
