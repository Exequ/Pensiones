import type { ReactNode } from 'react';
import { Collapsible } from './Collapsible';
import './HowToRead.css';

/**
 * Texto «Cómo leerlo» bajo un gráfico o una tabla, en lenguaje llano. Desde la fase RT va plegado
 * (desplegable «Cómo leerlo», `Collapsible`): no es imprescindible en la primera lectura, pero sigue
 * en el DOM y se abre con el teclado.
 */
export function HowToRead({ children }: { children: ReactNode }) {
  return (
    <Collapsible titulo="Cómo leerlo" className="como-leerlo">
      <div className="como-leerlo-texto">{children}</div>
    </Collapsible>
  );
}
