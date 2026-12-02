import { formatearNumero } from '../../engine/formato';
import { SourceLine } from '../../components/SourceLine';
import { puntosAPorcentaje } from '../historico/formatos';
import { datosMitos } from './datos-mitos';

/**
 * Lectura de la OCDE sobre la brecha entre el gasto en pensiones y las cotizaciones (fase R11),
 * parafraseada y atribuida; la cita literal y la página del documento están en «Fuentes». La OCDE
 * cita a la AIReF y al FMI: esta web no la adopta ni la contrasta con otras lecturas.
 */
export function LineaOcde({ con }: { readonly con: 'transferencias' | 'brecha' }) {
  const o = datosMitos().ocdeEstudio;
  const miles = (v: number | string) =>
    `${formatearNumero(Number(v), { decimales: 1 })} miles de millones de euros`;
  return (
    <div className="mito-ocde">
      {con === 'transferencias' ? (
        <p>
          <strong>Lectura de la OCDE.</strong> En su Estudio Económico de España, la OCDE indica que
          las cotizaciones cubren el {puntosAPorcentaje(Number(o.cobertura.valor), 0)} de los pagos
          anuales por pensiones y que el resto se cubre sobre todo con transferencias del Tesoro,
          que pasaron de {miles(o.transferenciasAntes.valor)} en {o.transferenciasAntes.periodo} a{' '}
          {miles(o.transferenciasDespues.valor)} en {o.transferenciasDespues.periodo}.
        </p>
      ) : (
        <p>
          <strong>Lectura de la OCDE.</strong> La OCDE, apoyándose en estimaciones de la AIReF y del
          FMI que cita, afirma que la brecha entre el gasto en pensiones y las cotizaciones sociales
          se ampliará en las dos próximas décadas si no hay nuevas reformas, y advierte de que, si
          los déficits se siguen cubriendo con ingresos generales, mantener las prestaciones se hará
          a costa de otras prioridades. Es la lectura de ese organismo, no un dato de esta web.
        </p>
      )}
      <SourceLine
        datos={
          con === 'transferencias'
            ? [o.cobertura.dato, o.transferenciasAntes.dato, o.transferenciasDespues.dato]
            : [o.brecha.dato, o.figura.dato, o.advertencia.dato]
        }
        titulo={
          con === 'transferencias'
            ? 'Lectura de la OCDE sobre la cobertura de las pensiones con cotizaciones y transferencias'
            : 'Lectura de la OCDE sobre la brecha entre gasto en pensiones y cotizaciones'
        }
      />
    </div>
  );
}
