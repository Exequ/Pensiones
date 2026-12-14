import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { efectoDe } from './correspondencias-pruebas.ts';

/** Plan de las pruebas de interfaz de una rama (fase RP). Pura: no ejecuta nada. */
export interface PlanE2e {
  readonly modo: 'nada' | 'especificas' | 'humo';
  /** Especificaciones elegidas (modo «especificas»). */
  readonly especificaciones: readonly string[];
  /** Rutas cuyas pruebas por ruta (carga, desborde, axe) de `sitio.spec.ts` también se ejecutan. */
  readonly rutas: readonly string[];
  readonly motivos: readonly string[];
}

/** Especificaciones transversales: nombran muchas rutas pero no son «de» ninguna (las cubre el humo). */
const TRANSVERSALES: readonly string[] = ['e2e/sitio.spec.ts'];

const escaparRegex = (texto: string): string => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Rutas que una especificación nombra: literales entre comillas con la ruta (`'/hucha'`, `` `/hucha?…` ``). */
export function rutasDeEspecificacion(texto: string, rutas: readonly string[]): string[] {
  return rutas.filter((ruta) => {
    if (ruta === '/') return false;
    return new RegExp(`['"\`]${escaparRegex(ruta)}(?:[?#'"\`/])`).test(texto);
  });
}

export function especificacionesDisponibles(raiz: string): Map<string, string> {
  const salida = new Map<string, string>();
  const carpeta = path.join(raiz, 'e2e');
  for (const nombre of readdirSync(carpeta).sort()) {
    if (nombre.endsWith('.spec.ts')) {
      salida.set(`e2e/${nombre}`, readFileSync(path.join(carpeta, nombre), 'utf8'));
    }
  }
  return salida;
}

/**
 * Decide qué pruebas de interfaz ejecutar.
 * - Sin cambios en la interfaz: no se ejecuta nada.
 * - Cambios solo en páginas concretas (o en especificaciones): las especificaciones que nombran esas
 *   rutas, las especificaciones cambiadas y las pruebas por ruta de `sitio.spec.ts`.
 * - Cambios compartidos o desconocidos: conjunto de humo (una prueba por ruta, solo escritorio).
 */
export function planificarE2e(
  cambiados: readonly string[],
  slugs: readonly string[],
  rutasWeb: readonly string[],
  especificaciones: ReadonlyMap<string, string>,
): PlanE2e {
  const rutas = new Set<string>();
  const propias = new Set<string>();
  const motivosCompartidos: string[] = [];
  for (const fichero of cambiados) {
    if (/^e2e\/.*\.spec\.ts$/.test(fichero) && especificaciones.has(fichero)) {
      if (!TRANSVERSALES.includes(fichero)) propias.add(fichero);
      else motivosCompartidos.push(`${fichero} (especificación transversal)`);
      continue;
    }
    const efecto = efectoDe(fichero, slugs);
    if (efecto.tipo === 'compartido') motivosCompartidos.push(efecto.motivo);
    else if (efecto.tipo === 'rutas') for (const r of efecto.rutas) rutas.add(r);
  }
  if (motivosCompartidos.length > 0) {
    return {
      modo: 'humo',
      especificaciones: [],
      rutas: [],
      motivos: [...new Set(motivosCompartidos)],
    };
  }
  if (rutas.size === 0 && propias.size === 0) {
    return { modo: 'nada', especificaciones: [], rutas: [], motivos: [] };
  }
  const elegidas = new Set<string>(propias);
  for (const [nombre, texto] of especificaciones) {
    if (TRANSVERSALES.includes(nombre)) continue;
    const nombradas = rutasDeEspecificacion(texto, rutasWeb);
    if (nombradas.some((r) => rutas.has(r))) elegidas.add(nombre);
  }
  return {
    modo: 'especificas',
    especificaciones: [...elegidas].sort(),
    rutas: [...rutas].filter((r) => rutasWeb.includes(r)).sort(),
    motivos: [],
  };
}

/** Patrón `--grep` de las pruebas por ruta de `sitio.spec.ts` (carga, desborde y axe) de las rutas dadas. */
export function grepPorRuta(rutas: readonly string[]): string {
  return `todas las rutas (${rutas.map(escaparRegex).join('|')}) `;
}

/** Patrón `--grep` del conjunto de humo: la prueba de carga de cada ruta. */
export const GREP_HUMO = 'todas las rutas \\S+ carga y recarga';

/** Plan de Vitest: ficheros para `vitest related`, o la suite completa. */
export interface PlanVitest {
  readonly modo: 'nada' | 'relacionados' | 'completo';
  readonly ficheros: readonly string[];
  readonly motivo: string;
}

const ES_FUENTE = /^(src|scripts)\/.*\.(ts|tsx)$/;

export function planificarVitest(
  cambiados: readonly string[],
  pruebas: ReadonlyMap<string, string>,
): PlanVitest {
  const completo = cambiados.find(
    (f) =>
      f.startsWith('src/engine/') ||
      f.startsWith('data/') ||
      /^(package(-lock)?\.json|vite\.config\.ts|src\/test\/)/.test(f),
  );
  if (completo) {
    return {
      modo: 'completo',
      ficheros: [],
      motivo: `cambia ${completo} (motor, datos o configuración compartidos)`,
    };
  }
  const ficheros = new Set<string>(cambiados.filter((f) => ES_FUENTE.test(f)));
  // Documentos y ficheros que ninguna importación enlaza, pero que algunas pruebas leen por su ruta.
  for (const f of cambiados) {
    if (ES_FUENTE.test(f)) continue;
    for (const [prueba, texto] of pruebas) {
      if (texto.includes(f)) ficheros.add(prueba);
    }
  }
  if (ficheros.size === 0)
    return { modo: 'nada', ficheros: [], motivo: 'ningún fichero con pruebas' };
  return { modo: 'relacionados', ficheros: [...ficheros].sort(), motivo: '' };
}

export function pruebasDeUnidad(raiz: string): Map<string, string> {
  const salida = new Map<string, string>();
  const recorrer = (carpeta: string): void => {
    for (const e of readdirSync(path.join(raiz, carpeta), { withFileTypes: true })) {
      const rel = `${carpeta}/${e.name}`;
      if (e.isDirectory()) {
        if (e.name !== 'node_modules') recorrer(rel);
      } else if (/\.test\.tsx?$/.test(e.name)) {
        salida.set(rel, readFileSync(path.join(raiz, rel), 'utf8'));
      }
    }
  };
  recorrer('src');
  recorrer('scripts');
  return salida;
}
