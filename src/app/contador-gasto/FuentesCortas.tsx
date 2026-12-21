import { Fragment } from 'react';
import type { FuenteCorta } from './datos-contador';

/**
 * Fuentes en forma corta (organismo y conjunto de datos), cada una con enlace a la fuente, unidas con
 * «e» si son dos y con comas si son más. Los enlaces van directamente en el párrafo (no en un
 * contenedor propio), como enlaces dentro de un texto. `primera` usa el texto de la primera aparición (con el nombre
 * completo de las siglas) cuando la fuente lo tiene.
 */
export function FuentesCortas({
  fuentes,
  primera = false,
}: {
  readonly fuentes: readonly FuenteCorta[];
  readonly primera?: boolean;
}) {
  return (
    <>
      {fuentes.map((f, i) => (
        <Fragment key={f.url}>
          {i === 0 ? '' : i === fuentes.length - 1 ? ' e ' : ', '}
          <a href={f.url}>{primera ? (f.textoPrimeraVez ?? f.texto) : f.texto}</a>
        </Fragment>
      ))}
    </>
  );
}
