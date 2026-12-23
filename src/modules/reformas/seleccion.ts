/**
 * Norma elegida en la página «Reformas» (fase UX8b): la que se ve bajo la línea del tiempo. Va en la
 * dirección (`?norma=…`) para compartirla y para que siga al recargar; las fichas son paneles de
 * pestaña, así que las que no se ven siguen en la página (búsqueda del navegador, enlaces, impresión).
 */

/** Parámetro de la dirección con la norma elegida. */
export const PARAMETRO_NORMA = 'norma';

/** Prefijo de los `id` de cada punto de la línea y de su panel (`TabPanel`). */
export const PREFIJO_NORMA = 'ref-norma';

export const idPestana = (id: string): string => `${PREFIJO_NORMA}-pestana-${id}`;

export const idPanel = (id: string): string => `${PREFIJO_NORMA}-panel-${id}`;

/**
 * `true` si el navegador encuentra con su búsqueda lo que está en un panel oculto; donde no,
 * `TabPanel` deja todas las fichas a la vista (mismo criterio que `Tabs`).
 */
export const buscaEnLoOculto = (): boolean => 'onbeforematch' in document.documentElement;
