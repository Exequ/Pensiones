import { useId, useState } from 'react';
import { DataTable } from '../../components/DataTable';
import { DataTypeTags } from '../../components/DataTypeTags';
import { Field } from '../../components/Field';
import { SegmentedPills } from '../../components/SegmentedPills';
import {
  cambioPorMeses,
  mesesAlrededor,
  mesesDeModalidad,
  type EfectoMeses,
  type ModalidadEfecto,
  type TramoEfecto,
} from '../../engine/jubilacion/efecto-meses';
import { formatearDuracion, formatearPorcentaje } from '../../engine/formato';

const MODALIDADES = [
  { valor: 'voluntaria', etiqueta: 'Anticipada voluntaria' },
  { valor: 'involuntaria', etiqueta: 'Anticipada involuntaria' },
  { valor: 'demora', etiqueta: 'Demorada' },
] as const satisfies readonly { valor: ModalidadEfecto; etiqueta: string }[];

const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const nombreTramo = (t: TramoEfecto): string =>
  t.desdeMeses === 0
    ? `Menos de ${formatearDuracion(t.hastaMeses ?? 0)}`
    : t.hastaMeses === null
      ? `${mayuscula(formatearDuracion(t.desdeMeses))} o más`
      : `De ${formatearDuracion(t.desdeMeses)} a menos de ${formatearDuracion(t.hastaMeses)}`;

const conSigno = (pct: number): string =>
  formatearPorcentaje(pct / 100, { maxDecimales: 2, conSigno: true });

/**
 * Se elige la modalidad, los años cotizados y los meses, y se ve el cambio de la pensión y el de los
 * meses vecinos (fase UX10, propuesta F2). Los valores son los de la tabla completa.
 */
export function EfectoDeUnosMeses({ efecto }: { readonly efecto: EfectoMeses }) {
  const id = useId();
  const [modalidad, setModalidad] = useState<ModalidadEfecto>('voluntaria');
  const [tramo, setTramo] = useState(0);
  const [elegidos, setElegidos] = useState(12);
  const tope = mesesDeModalidad(efecto, modalidad);
  const meses = Math.min(elegidos, tope);
  const cambio = cambioPorMeses(efecto, modalidad, tramo, meses);
  const vecinos = mesesAlrededor(meses, tope);
  const demora = modalidad === 'demora';
  const tramos = demora ? [] : efecto[modalidad].tramos;

  return (
    <div className="como-efecto-control">
      <SegmentedPills
        leyenda="Modalidad"
        opciones={MODALIDADES}
        valor={modalidad}
        onCambio={setModalidad}
      />
      <div className="como-efecto-datos">
        <div className="como-efecto-meses">
          <label htmlFor={`${id}-meses`}>
            {demora ? 'Se retrasa' : 'Se adelanta'}:{' '}
            <output htmlFor={`${id}-meses`}>{formatearDuracion(meses)}</output>
          </label>
          <input
            id={`${id}-meses`}
            type="range"
            min={1}
            max={tope}
            step={1}
            value={meses}
            aria-valuetext={formatearDuracion(meses)}
            onChange={(e) => {
              setElegidos(Number(e.target.value));
            }}
          />
        </div>
        {demora ? null : (
          <Field etiqueta="Tiempo cotizado">
            {(atributos) => (
              <select
                {...atributos}
                value={tramo}
                onChange={(e) => {
                  setTramo(Number(e.target.value));
                }}
              >
                {tramos.map((t, i) => (
                  <option key={t.tramo} value={i}>
                    {nombreTramo(t)}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
      </div>
      <div className="como-efecto-resultado" aria-live="polite">
        <DataTypeTags tipos={[demora ? 'calculo' : 'ley']} />
        <p>
          <span className="como-efecto-cifra">{cambio === null ? '—' : conSigno(cambio)}</span>{' '}
          {demora
            ? 'sobre la pensión a la edad ordinaria, con el porcentaje máximo por años cotizados'
            : 'sobre la pensión a la edad ordinaria'}
        </p>
      </div>
      <DataTable
        titulo="Cambio de la pensión con unos meses más o menos"
        columnas={[
          { clave: 'meses', titulo: demora ? 'Meses de retraso' : 'Meses de adelanto' },
          {
            clave: 'cambio',
            titulo: 'Cambio de la pensión',
            tipo: 'porcentaje',
            decimales: 2,
            conSigno: true,
          },
        ]}
        filas={vecinos.map((m) => {
          const v = cambioPorMeses(efecto, modalidad, tramo, m);
          return { meses: formatearDuracion(m), cambio: v === null ? null : v / 100 };
        })}
        filaDestacada={vecinos.indexOf(meses)}
      />
    </div>
  );
}
