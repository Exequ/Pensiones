import type { ReactNode } from 'react';
import { Collapsible } from '../../components/Collapsible';
import { useDentroDePlegable } from '../../components/plegable';

/**
 * Definiciones de un apartado (y sus notas de perímetro), plegadas tras «Definiciones» (fase RT): no
 * son imprescindibles en la primera lectura, pero siguen en el DOM y se abren con el teclado. Un
 * enlace a una definición de dentro abre el desplegable.
 */
export function BloqueDefiniciones({
  titulo = 'Definiciones',
  children,
}: {
  readonly titulo?: string;
  readonly children: ReactNode;
}) {
  // Dentro de otro desplegable no se abre uno más: las definiciones se pintan directamente.
  if (useDentroDePlegable()) return <div className="hist-definiciones">{children}</div>;
  return (
    <Collapsible titulo={titulo} className="hist-bloque-definiciones">
      <div className="hist-definiciones">{children}</div>
    </Collapsible>
  );
}
