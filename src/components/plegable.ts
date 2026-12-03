import { createContext, useContext } from 'react';

/**
 * `true` dentro de un desplegable de apoyo (`Collapsible`, fase RT): los bloques que se pliegan solos
 * cuando van sueltos (las definiciones) no abren otro desplegable dentro de uno.
 */
export const DentroDePlegable = createContext(false);

/** `true` si el componente se pinta dentro de un desplegable de apoyo. */
export function useDentroDePlegable(): boolean {
  return useContext(DentroDePlegable);
}

/** Selector de los desplegables de apoyo, para las pruebas. */
export const SELECTOR_PLEGABLE = 'details[data-plegable]';
