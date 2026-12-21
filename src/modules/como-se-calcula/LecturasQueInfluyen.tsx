import { useEffect, useMemo, useState } from 'react';
import { SourceLine } from '../../components/SourceLine';
import type { MotorOfrecido } from '../../engine/comparar-lecturas';
import { filasDelPanel, type LecturaVista } from '../tu-pension/supuestos';
import { idLectura } from './apartados';
import { datosDeUbicacion } from './datos-como';
import type { EfectosLectura, EjemploCalculado } from './ejemplos';
import { sinCitasDeLectura, ubicacionDeLectura } from './lecturas-sin-citas';

/** Todo el texto de una lectura que puede llevar citas de la norma (para su desplegable «Fuentes»). */
const textoDeLectura = (l: LecturaVista): string =>
  [l.titulo, l.motivo ?? '', ...l.opciones.map((o) => o.queCambia)].join(' ');

/**
 * Interpretaciones de la norma que se enseñan en «Cómo se calcula» (fase RV3): solo las que siguen
 * sin fijar (estado «pendiente» del registro). No se muestran ni el estado ni las ya decididas.
 */
export function interpretacionesDe(motor: MotorOfrecido): readonly LecturaVista[] {
  return filasDelPanel(undefined, undefined, motor).filter((l) => l.estado === 'pendiente');
}

interface FilaLectura {
  readonly lectura: LecturaVista;
  /** Ejemplos en los que cambiar la lectura cambia el resultado, con el texto del efecto. */
  readonly efectos: readonly { readonly ejemplo: string; readonly texto: string }[];
}

/**
 * Interpretaciones de la norma que condicionan el cálculo de la prestación y siguen sin fijar: qué
 * cambia cada alternativa y el efecto medido con el motor en los ejemplos de la sección. Las que
 * cambian algún ejemplo van primero. Sin estado ni motivo del registro (fase RV3).
 */
export function LecturasQueInfluyen({
  motor,
  ejemplos,
}: {
  readonly motor: MotorOfrecido;
  readonly ejemplos: readonly EjemploCalculado[];
}) {
  // El efecto de cada lectura se mide volviendo a llamar al motor; se calcula después de pintar la
  // sección para que la página no espere a esas llamadas.
  const [medidos, setMedidos] = useState<
    readonly { titulo: string; efectos: EfectosLectura }[] | undefined
  >();
  useEffect(() => {
    const id = setTimeout(() => {
      setMedidos(ejemplos.map((e) => ({ titulo: e.titulo, efectos: e.efectoLecturas() })));
    }, 0);
    return () => {
      clearTimeout(id);
    };
  }, [ejemplos]);

  const filas = useMemo((): readonly FilaLectura[] => {
    return interpretacionesDe(motor)
      .map((lectura) => ({
        lectura,
        efectos: (medidos ?? []).flatMap((e) => {
          const ef = e.efectos.get(lectura.id);
          return ef?.afecta === true ? [{ ejemplo: e.titulo, texto: ef.texto }] : [];
        }),
      }))
      .toSorted((a, b) => Number(b.efectos.length > 0) - Number(a.efectos.length > 0));
  }, [motor, medidos]);

  if (filas.length === 0) return null;
  return (
    <div className="como-lecturas">
      <p>
        La norma admite más de una interpretación en estos puntos. El cálculo aplica la indicada y
        los ejemplos miden cuánto cambiaría con la otra.
      </p>
      <ul className="como-lecturas-lista">
        {filas.map(({ lectura: l, efectos }) => {
          const opcionesYEfecto = (
            <dl className="como-lectura-datos">
              <div>
                <dt>Opciones</dt>
                <dd>
                  <ul className="como-opciones">
                    {l.opciones.map((o) => (
                      <li key={o.valor}>
                        <strong>{o.etiqueta}</strong>
                        {o.esPorDefecto ? ' (la que aplica el cálculo)' : ''}.{' '}
                        {sinCitasDeLectura(o.queCambia)}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt>Efecto en los ejemplos</dt>
                <dd>
                  {medidos === undefined ? (
                    'Calculando el efecto en los ejemplos…'
                  ) : efectos.length === 0 ? (
                    'No cambia el resultado de ninguno de los ejemplos de esta sección.'
                  ) : (
                    <ul className="como-opciones">
                      {efectos.map((e) => (
                        <li key={e.ejemplo}>
                          <strong>{e.ejemplo}.</strong> {e.texto}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>
          );
          return (
            <li key={l.id} className="como-lectura">
              <h4 id={idLectura(motor, l.id)} tabIndex={-1}>
                {sinCitasDeLectura(l.titulo)}
              </h4>
              {opcionesYEfecto}
              <SourceLine
                datos={datosDeUbicacion(
                  sinCitasDeLectura(l.titulo),
                  ubicacionDeLectura(textoDeLectura(l)),
                )}
                titulo={`Normas de la lectura: ${sinCitasDeLectura(l.titulo)} (${motor})`}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
