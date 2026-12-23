import type { ReactNode } from 'react';
import { OpcionMarcador } from './OpcionMarcador';
import './InteractiveSentence.css';

/** Frase con controles insertados en el propio texto. */
export function InteractiveSentence({ children }: { children: ReactNode }) {
  return <p className="frase-interactiva">{children}</p>;
}

export interface OpcionFrase<T extends string | number> {
  readonly valor: T;
  readonly texto: string;
}

interface PropsControlFrase {
  /** Nombre accesible del control (no se ve: el contexto lo da la frase). */
  etiqueta: string;
  /** `id` del mensaje de error del control, si lo hay: se marca como no válido y lo lee como descripción. */
  idError?: string | undefined;
}

const atributosDeError = (idError: string | undefined) => ({
  'aria-invalid': idError !== undefined,
  'aria-describedby': idError,
});

interface SentenceSelectProps<T extends string | number> extends PropsControlFrase {
  opciones: readonly OpcionFrase<T>[];
  /**
   * Lo que se lee en la frase mientras no se ha elegido nada (valor `''`: «mes», «hombre o mujer»). Se ve
   * dentro del cuadro, no está en la lista y desaparece al elegir.
   */
  marcador?: string;
  valor: T | '';
  onCambio: (valor: T) => void;
}

/** Desplegable nativo que se lee como parte de la frase. */
export function SentenceSelect<T extends string | number>({
  etiqueta,
  opciones,
  marcador,
  valor,
  onCambio,
  idError,
}: SentenceSelectProps<T>) {
  return (
    <span className="frase-control">
      <select
        aria-label={etiqueta}
        {...atributosDeError(idError)}
        value={String(valor)}
        onChange={(evento) => {
          const elegida = opciones.find((o) => String(o.valor) === evento.target.value);
          if (elegida) onCambio(elegida.valor);
        }}
      >
        {marcador !== undefined && valor === '' ? <OpcionMarcador texto={marcador} /> : null}
        {opciones.map((opcion) => (
          <option key={String(opcion.valor)} value={String(opcion.valor)}>
            {opcion.texto}
          </option>
        ))}
      </select>
    </span>
  );
}

interface SentenceInputProps extends PropsControlFrase {
  valor: string;
  onCambio: (valor: string) => void;
  /** Ancho del campo, en caracteres. */
  caracteres: number;
  /** Lo que se lee en la frase mientras el campo está vacío («año»). */
  marcador?: string;
  modo?: 'numeric' | 'decimal';
}

/** Campo de texto que se lee como parte de la frase. */
export function SentenceInput({
  etiqueta,
  valor,
  onCambio,
  caracteres,
  marcador,
  modo = 'numeric',
  idError,
}: SentenceInputProps) {
  return (
    <span className="frase-control frase-control--texto">
      <input
        type="text"
        inputMode={modo}
        autoComplete="off"
        size={caracteres}
        placeholder={marcador}
        aria-label={etiqueta}
        {...atributosDeError(idError)}
        value={valor}
        onChange={(evento) => {
          onCambio(evento.target.value);
        }}
      />
    </span>
  );
}

/** Resultado calculado dentro de la frase; se anuncia al cambiar. */
export function SentenceValue({ children }: { children: ReactNode }) {
  return (
    <output className="frase-valor" aria-live="polite">
      {children}
    </output>
  );
}
