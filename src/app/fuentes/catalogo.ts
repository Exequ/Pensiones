/**
 * Catálogo de la página «Fuentes»: se calcula al compilar, con `construirCatalogo`, desde los ficheros
 * de /data, el registro de afirmaciones y el grafo de importaciones de cada página (módulo virtual de
 * `vite.config.ts`). Aquí solo se reexporta con el tipo.
 */
import catalogoCompilado from 'virtual:catalogo-fuentes';
import type { CatalogoFuentes } from '../../engine/catalogo-fuentes';

export const catalogo = catalogoCompilado as CatalogoFuentes;

/** `id` del encabezado de un organismo (destino del índice y de los enlaces compartibles). */
export const anclaOrganismo = (id: string) => `org-${id}`;
