import { useState, type ReactNode } from 'react';
import { Collapsible } from './Collapsible';
import { DataTable, type Columna } from './DataTable';
import { Field } from './Field';
import './RowComparison.css';

interface RowComparisonProps<F extends Record<string, string>> {
  readonly titulo: string;
  /** La primera columna es lo que se elige; las demás, lo que se compara. */
  readonly columnas: readonly Columna<F>[];
  readonly filas: readonly F[];
  readonly pie: ReactNode;
}

/**
 * Comparativa de textos (fase UX10, propuesta F5): se elige qué comparar y cada fuente o país ocupa una
 * fila entera, en vez de una columna estrecha. La tabla completa, con los mismos textos, va plegada.
 */
export function RowComparison<F extends Record<string, string>>({
  titulo,
  columnas,
  filas,
  pie,
}: RowComparisonProps<F>) {
  const [indice, setIndice] = useState(0);
  const [primera, ...resto] = columnas;
  const fila = filas[indice] ?? filas[0];
  if (primera === undefined || fila === undefined) return null;
  return (
    <div className="comparativa">
      <p className="comparativa-titulo">{titulo}</p>
      <div className="comparativa-selector">
        <Field etiqueta={primera.titulo}>
          {(atributos) => (
            <select
              {...atributos}
              value={indice}
              onChange={(e) => {
                setIndice(Number(e.target.value));
              }}
            >
              {filas.map((f, i) => (
                <option key={f[primera.clave]} value={i}>
                  {f[primera.clave]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <dl className="comparativa-filas" aria-live="polite">
        {resto.map((c) => (
          <div key={c.clave} className="comparativa-fila">
            <dt>{c.titulo}</dt>
            <dd>{fila[c.clave]}</dd>
          </div>
        ))}
      </dl>
      <Collapsible titulo="La tabla completa" contexto={titulo} tipo="tabla">
        <DataTable titulo={titulo} columnas={columnas} filas={filas} pie={pie} />
      </Collapsible>
    </div>
  );
}
