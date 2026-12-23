/** Campos de formulario compartidos por «Calcula tu pensión»: mes, texto, sí o no y error de grupo. */
import { useId } from 'react';
import { Field } from '../../components/Field';
import { OpcionMarcador } from '../../components/OpcionMarcador';
import { SegmentedPills } from '../../components/SegmentedPills';
import { MESES } from './textos';

export function SelectorMes({
  etiqueta,
  valor,
  error,
  opcional = false,
  onCambio,
}: {
  etiqueta: string;
  valor: string;
  error: string | undefined;
  /** El mes puede quedar sin indicar: una vez elegido, la lista ofrece quitarlo. */
  opcional?: boolean;
  onCambio: (valor: string) => void;
}) {
  return (
    <Field etiqueta={etiqueta} error={error}>
      {(atributos) => (
        <select
          {...atributos}
          value={valor}
          onChange={(e) => {
            onCambio(e.target.value);
          }}
        >
          {valor === '' ? <OpcionMarcador texto="Elige un mes" /> : null}
          {opcional && valor !== '' ? <option value="">Quitar el mes</option> : null}
          {MESES.map((nombre, i) => (
            <option key={nombre} value={String(i + 1)}>
              {nombre}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function CampoTexto({
  etiqueta,
  ayuda,
  valor,
  error,
  modo = 'numeric',
  onCambio,
}: {
  etiqueta: string;
  ayuda?: string;
  valor: string;
  error: string | undefined;
  modo?: 'numeric' | 'decimal';
  onCambio: (valor: string) => void;
}) {
  return (
    <Field etiqueta={etiqueta} ayuda={ayuda} error={error}>
      {(atributos) => (
        <input
          {...atributos}
          type="text"
          inputMode={modo}
          autoComplete="off"
          value={valor}
          onChange={(e) => {
            onCambio(e.target.value);
          }}
        />
      )}
    </Field>
  );
}

export function ErrorGrupo({ error, id }: { error: string | undefined; id?: string | undefined }) {
  return error ? (
    <p className="campo-error" aria-live="polite" id={id}>
      <span className="campo-error-prefijo">Error: </span>
      {error}
    </p>
  ) : null;
}

/** Pregunta de respuesta «Sí» o «No» con su ayuda opcional. */
export function PreguntaSiNo({
  leyenda,
  ayuda,
  valor,
  onCambio,
  error,
}: {
  leyenda: string;
  ayuda?: string;
  valor: boolean;
  onCambio: (valor: boolean) => void;
  error?: string | undefined;
}) {
  const id = useId();
  const idError = error ? `${id}-error` : undefined;
  return (
    <div className="tp-bloque">
      <SegmentedPills
        idError={idError}
        leyenda={leyenda}
        opciones={[
          { valor: 'si', etiqueta: 'Sí' },
          { valor: 'no', etiqueta: 'No' },
        ]}
        valor={valor ? 'si' : 'no'}
        onCambio={(v) => {
          onCambio(v === 'si');
        }}
      />
      {ayuda ? <p className="campo-ayuda">{ayuda}</p> : null}
      <ErrorGrupo error={error} id={idError} />
    </div>
  );
}
