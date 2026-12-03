import type { ReactNode } from 'react';
import { PlegableSiSuelto } from './Collapsible';
import './Definition.css';

interface DefinitionProps {
  termino: string;
  children: ReactNode;
  /** Etiqueta del bloque (por defecto, «Definición»). */
  etiqueta?: string;
}

/**
 * Bloque de definición con filete superior de 3 px en tinta. Fuera de un desplegable va plegado
 * (fase RT) tras «Definición: término».
 */
export function Definition({ termino, children, etiqueta = 'Definición' }: DefinitionProps) {
  return (
    <PlegableSiSuelto titulo={`${etiqueta}: ${termino}`}>
      <DefinicionAbierta termino={termino} etiqueta={etiqueta}>
        {children}
      </DefinicionAbierta>
    </PlegableSiSuelto>
  );
}

function DefinicionAbierta({
  termino,
  children,
  etiqueta,
}: {
  readonly termino: string;
  readonly children: ReactNode;
  readonly etiqueta: string;
}) {
  return (
    <div className="definicion">
      <p className="definicion-etiqueta" aria-hidden="true">
        {etiqueta}
      </p>
      <dl>
        <dt className="definicion-termino">
          <span className="visualmente-oculto">{etiqueta}: </span>
          <dfn>{termino}</dfn>
        </dt>
        <dd className="definicion-texto">{children}</dd>
      </dl>
    </div>
  );
}
