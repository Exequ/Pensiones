/**
 * Páginas relacionadas del final de cada página (fase UX7, propuesta B3). La anterior y la siguiente
 * salen del orden del menú (`RUTAS_NAVEGACION`); aquí solo se eligen tres más que tratan lo mismo desde
 * otro lado. Los nombres son los del menú.
 */
import { RUTAS_NAVEGACION, type EnlaceNavegacion, type SlugNavegable } from './navegacion.ts';

export const RELACIONADAS: Readonly<
  Record<SlugNavegable, readonly [SlugNavegable, SlugNavegable, SlugNavegable]>
> = {
  'tu-pension': ['como-se-calcula', 'reformas', 'cobrado-frente-a-cotizado'],
  'tipos-de-pension': ['reformas', 'cobrado-frente-a-cotizado', 'cotizantes-y-pensionistas'],
  'como-se-calcula': ['tu-pension', 'cobrado-frente-a-cotizado', 'metodologia'],
  reformas: ['tu-pension', 'hucha', 'proyecciones'],
  'cobrado-frente-a-cotizado': ['tu-pension', 'como-se-calcula', 'mitos-y-realidades'],
  'financiacion-y-deficit': ['proyecciones', 'mitos-y-realidades', 'escala-del-gasto'],
  hucha: ['proyecciones', 'mitos-y-realidades', 'reformas'],
  'cotizantes-y-pensionistas': ['financiacion-y-deficit', 'otros-sistemas', 'mitos-y-realidades'],
  proyecciones: ['financiacion-y-deficit', 'hucha', 'metodologia'],
  'otros-sistemas': ['cobrado-frente-a-cotizado', 'financiacion-y-deficit', 'reformas'],
  'mitos-y-realidades': ['financiacion-y-deficit', 'hucha', 'cobrado-frente-a-cotizado'],
  'escala-del-gasto': ['financiacion-y-deficit', 'hucha', 'otros-sistemas'],
  metodologia: ['proyecciones', 'como-se-calcula', 'cobrado-frente-a-cotizado'],
  fuentes: ['reformas', 'financiacion-y-deficit', 'otros-sistemas'],
};

export interface FinalDePagina {
  readonly anterior: EnlaceNavegacion | undefined;
  readonly siguiente: EnlaceNavegacion | undefined;
  readonly relacionadas: readonly EnlaceNavegacion[];
}

/** Enlaces del final de una página, por su ruta («/hucha»); `undefined` si no está en el menú. */
export function finalDePagina(ruta: string): FinalDePagina | undefined {
  const i = RUTAS_NAVEGACION.findIndex((e) => e.ruta === ruta);
  const pagina = RUTAS_NAVEGACION[i];
  if (pagina === undefined) return undefined;
  return {
    anterior: RUTAS_NAVEGACION[i - 1],
    siguiente: RUTAS_NAVEGACION[i + 1],
    relacionadas: RELACIONADAS[pagina.slug].flatMap((slug) =>
      RUTAS_NAVEGACION.filter((e) => e.slug === slug),
    ),
  };
}
