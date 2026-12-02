/** Módulo virtual de `vite.config.ts`: catálogo de la página «Fuentes», calculado al compilar. */
declare module 'virtual:catalogo-fuentes' {
  import type { CatalogoFuentes } from '../../engine/catalogo-fuentes';
  const catalogo: CatalogoFuentes;
  export default catalogo;
}
