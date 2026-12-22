/**
 * Correspondencias entre ficheros cambiados y pruebas (fase RP). Es la única tabla que hay que mantener:
 * `npm run test:e2e:cambiados` y `npm run test:cambiados` la leen para decidir qué ejecutar en local.
 * El CI no la usa: ejecuta siempre la suite completa.
 *
 * Reglas, por orden (gana la primera que casa). Una regla da una de estas salidas:
 * - `rutas`: rutas de la web afectadas; las especificaciones de `e2e/` que las nombran se descubren
 *   leyendo su texto (no hay que listarlas aquí).
 * - `compartido`: afecta a muchas páginas o no se sabe a cuáles: conjunto de humo.
 * - `ninguna`: no afecta a la interfaz (documentación, pruebas de unidad, scripts de datos…).
 * Un fichero que ninguna regla reconoce cuenta como `compartido` (ante la duda, humo).
 */

export type Efecto =
  | { readonly tipo: 'rutas'; readonly rutas: readonly string[] }
  | { readonly tipo: 'compartido'; readonly motivo: string }
  | { readonly tipo: 'ninguna' };

interface Regla {
  /** Prefijo de ruta o expresión regular sobre la ruta relativa del fichero. */
  readonly patron: string | RegExp;
  readonly efecto: Efecto;
}

const rutas = (...r: string[]): Efecto => ({ tipo: 'rutas', rutas: r });
const compartido = (motivo: string): Efecto => ({ tipo: 'compartido', motivo });
const ninguna: Efecto = { tipo: 'ninguna' };

/** Rutas de las tarjetas y cálculos que pintan varias páginas a la vez. */
const PROYECCIONES_Y_FINANCIERAS = ['/proyecciones', '/financiacion-y-deficit', '/hucha'];

export const REGLAS: readonly Regla[] = [
  // --- Pruebas: una especificación cambiada se ejecuta a sí misma (lo resuelve el selector).
  {
    patron: 'e2e/utilidades.ts',
    efecto: compartido('e2e/utilidades.ts lo usan todas las especificaciones'),
  },
  { patron: /^e2e\/.*\.spec\.ts$/, efecto: ninguna },
  { patron: /\.test\.tsx?$/, efecto: ninguna },
  { patron: /^scripts\/(etl|fixtures)\//, efecto: ninguna },

  // --- Compartido por toda la web.
  { patron: 'playwright.config.ts', efecto: compartido('playwright.config.ts') },
  { patron: 'vite.config.ts', efecto: compartido('vite.config.ts') },
  {
    patron: /^(package(-lock)?\.json|index\.html|tsconfig.*\.json)$/,
    efecto: compartido('dependencias o configuración'),
  },
  { patron: 'public/', efecto: compartido('iconos e imagen de la web') },
  { patron: 'src/styles/', efecto: compartido('estilos globales') },
  {
    patron: /^src\/app\/(Layout|PaginasAuxiliares)/,
    efecto: compartido('estructura común (Layout)'),
  },
  { patron: /^src\/(App|main|config)\.tsx?$/, efecto: compartido('arranque de la aplicación') },
  { patron: 'src/modules/paginas.ts', efecto: compartido('registro de páginas') },
  { patron: 'src/modules/secciones.ts', efecto: compartido('lista de secciones') },
  { patron: 'src/modules/navegacion.ts', efecto: compartido('navegación') },
  { patron: 'src/modules/relacionadas.ts', efecto: compartido('final de cada página') },
  { patron: 'src/components/', efecto: compartido('sistema de diseño (componentes)') },
  {
    patron: 'src/contenido/',
    efecto: compartido('contenido compartido (definiciones, interpretaciones)'),
  },
  { patron: 'scripts/lib/', efecto: compartido('utilidades de scripts usadas al compilar') },

  // --- Páginas propias.
  { patron: 'src/app/Inicio', efecto: rutas('/') },
  { patron: 'src/app/portada/', efecto: rutas('/') },
  { patron: 'src/app/mensaje-central/', efecto: rutas('/', '/mitos-y-realidades') },
  { patron: 'src/app/contador-gasto/', efecto: rutas('/') },
  { patron: 'src/app/fuentes/', efecto: rutas('/fuentes') },
  { patron: 'src/app/cambios/', efecto: rutas('/cambios') },
  { patron: 'src/design-lab/', efecto: rutas('/diseno') },

  // --- Motor: subcarpetas con una sola página.
  {
    patron: 'src/engine/jubilacion/',
    efecto: rutas('/tu-pension', '/como-se-calcula', '/tipos-de-pension'),
  },
  { patron: 'src/engine/incapacidad/', efecto: rutas('/tu-pension', '/tipos-de-pension') },
  { patron: 'src/engine/supervivencia/', efecto: rutas('/tu-pension', '/tipos-de-pension') },
  { patron: 'src/engine/no-contributivas/', efecto: rutas('/tu-pension', '/tipos-de-pension') },
  { patron: 'src/engine/escala-gasto', efecto: rutas('/escala-del-gasto') },
  { patron: 'src/engine/mitos', efecto: rutas('/mitos-y-realidades') },
  { patron: 'src/engine/mensaje-central', efecto: rutas('/') },
  { patron: 'src/engine/contador-gasto', efecto: rutas('/') },
  {
    patron: 'src/engine/cobrado-cotizado',
    efecto: rutas('/cobrado-frente-a-cotizado', '/mitos-y-realidades'),
  },
  {
    patron: 'src/engine/cotizantes-r14',
    efecto: rutas('/cotizantes-y-pensionistas', '/mitos-y-realidades'),
  },
  { patron: 'src/engine/fondo-reserva', efecto: rutas('/hucha', '/mitos-y-realidades') },
  { patron: 'src/engine/proyecciones', efecto: rutas(...PROYECCIONES_Y_FINANCIERAS) },
  { patron: 'src/engine/metodologia', efecto: rutas('/metodologia') },
  { patron: 'src/engine/comparativa-internacional', efecto: rutas('/otros-sistemas') },
  { patron: 'src/engine/', efecto: compartido('motor compartido (src/engine)') },

  // --- Datos: carpetas que solo alimentan algunas páginas. El resto de /data es compartido.
  // Datos que ninguna página usa (fase RT8).
  { patron: 'data/sin-publicar/', efecto: ninguna },
  { patron: 'data/mitos/', efecto: rutas('/mitos-y-realidades') },
  { patron: 'data/proyecciones/', efecto: rutas(...PROYECCIONES_Y_FINANCIERAS) },
  // Grupos de la COFOG y definiciones del contador de gasto de la portada (fase RCG).
  { patron: 'data/internacional/eurostat-cofog-grupos-espana', efecto: rutas('/') },
  { patron: 'data/internacional/', efecto: rutas('/otros-sistemas') },
  {
    patron: 'data/parametros/',
    efecto: rutas('/tu-pension', '/como-se-calcula', '/tipos-de-pension'),
  },
  { patron: 'data/ejemplos/', efecto: rutas('/tu-pension', '/cobrado-frente-a-cotizado') },
  { patron: 'data/', efecto: compartido('datos compartidos (/data)') },

  // --- Sin efecto en la interfaz.
  { patron: /^(docs|data-raw|modelos|capturas)\//, efecto: ninguna },
  { patron: /\.md$/, efecto: ninguna },
  { patron: /^\.github\//, efecto: ninguna },
  { patron: 'scripts/', efecto: ninguna },
];

function casa(patron: string | RegExp, fichero: string): boolean {
  return typeof patron === 'string' ? fichero.startsWith(patron) : patron.test(fichero);
}

/** Efecto de un fichero cambiado en la interfaz (`compartido` si ninguna regla lo reconoce). */
export function efectoDe(fichero: string, slugs: readonly string[]): Efecto {
  const modulo = /^src\/modules\/([a-z0-9-]+)\//.exec(fichero);
  if (modulo?.[1]) {
    const slug = modulo[1];
    return slugs.includes(slug)
      ? rutas(`/${slug}`)
      : compartido(`carpeta de módulo desconocida (${slug})`);
  }
  for (const regla of REGLAS) {
    if (casa(regla.patron, fichero)) return regla.efecto;
  }
  return compartido(`fichero sin regla (${fichero})`);
}
