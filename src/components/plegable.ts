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

/** Clases de contenido de un desplegable (fase UX7): la palabra que se ve junto a su nombre. */
export const TIPOS_PLEGABLE = {
  explicacion: 'Explicación',
  metodo: 'Método',
  definiciones: 'Definiciones',
  normas: 'Normas',
  limites: 'Límites',
  tabla: 'Tabla',
  lista: 'Lista',
  grafico: 'Gráfico',
} as const;

export type TipoPlegable = keyof typeof TIPOS_PLEGABLE;

/**
 * Nombre prohibido: no dice qué hay dentro. Solo sale si a un `TextoDividido` que se pliega le falta
 * su `titulo`; `src/app/voz-rutas.test.tsx` comprueba que no pasa en ninguna página.
 */
export const NOMBRE_POR_DEFECTO = 'Más detalle';
