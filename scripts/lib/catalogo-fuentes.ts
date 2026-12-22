/**
 * Lectura de los ficheros que alimentan la página «Fuentes» (fase R15). Solo Node: la agrupación es
 * la función pura `agruparFuentes` de `src/engine/catalogo-fuentes.ts`. La usan `vite.config.ts`
 * (módulo virtual `virtual:catalogo-fuentes`, que se calcula al compilar) y las pruebas.
 *
 * 1. Fuentes: todo objeto de `data/**.json` con dirección http(s), título y editor (`source`,
 *    `crossCheck.source` y listas de fuentes), con la fecha de descarga (`fetchedAt`) del objeto que
 *    lo contiene o de su antecesor más cercano; y las fuentes de `docs/claims-web.json`.
 * 2. Páginas: grafo de importaciones del código (`src/`, sin pruebas) desde la página de cada
 *    sección (`src/modules/<ruta>/Pagina.tsx`). Una página usa un fichero de datos si lo importa,
 *    directa o indirectamente (también con carga diferida). Un CSV importado cuenta como su JSON
 *    hermano, que lleva los metadatos y la fuente.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {
  agruparFuentes,
  type CatalogoFuentes,
  type ReglaOrganismo,
  type RegistroFuente,
} from '../../src/engine/catalogo-fuentes.ts';
import { SECCIONES } from '../../src/modules/secciones.ts';

/** Ficheros que intervienen en el catálogo (para que el servidor de desarrollo lo recalcule). */
export const FICHEROS_DEL_CATALOGO = [
  'src/contenido/fuentes/organismos.json',
  'docs/claims-web.json',
] as const;

const barras = (p: string) => p.split(path.sep).join('/');

function recorrer(dir: string, filtro: (ruta: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .flatMap((nombre) => {
      const ruta = path.join(dir, nombre);
      if (statSync(ruta).isDirectory())
        return nombre === 'node_modules' ? [] : recorrer(ruta, filtro);
      return filtro(ruta) ? [ruta] : [];
    });
}

/** Rutas (sin barra) de las páginas con fuentes, en el orden de la navegación. */
export function rutasDePaginas(): string[] {
  return SECCIONES.map((s) => s.slug);
}

const EXTENSIONES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

function resolver(desde: string, especificador: string): string | null {
  if (!especificador.startsWith('.')) return null;
  const limpio = especificador.replace(/\?.*$/, '');
  const base = path.resolve(path.dirname(desde), limpio);
  for (const ext of EXTENSIONES) {
    const candidato = base + ext;
    if (existsSync(candidato) && statSync(candidato).isFile()) return candidato;
  }
  return null;
}

/** Ficheros que importa un módulo (estáticos, dinámicos y `import.meta.glob`). */
function importacionesDe(fichero: string): string[] {
  const texto = readFileSync(fichero, 'utf8');
  const info = ts.preProcessFile(texto, true, true);
  const salida: string[] = [];
  for (const { fileName } of info.importedFiles) {
    const r = resolver(fichero, fileName);
    if (r) salida.push(r);
  }
  for (const m of texto.matchAll(/import\.meta\.glob(?:<[^>]*>)?\(\s*['"]([^'"]+)['"]/g)) {
    const patron = m[1] ?? '';
    const dir = path.resolve(path.dirname(fichero), path.dirname(patron));
    const ext = path.extname(patron);
    const recursivo = patron.includes('**');
    if (!existsSync(dir)) continue;
    const candidatos = recursivo
      ? recorrer(dir, (r) => r.endsWith(ext))
      : readdirSync(dir)
          .filter((n) => n.endsWith(ext))
          .map((n) => path.join(dir, n));
    salida.push(...candidatos);
  }
  return salida;
}

/** Ficheros de `data/` (rutas relativas a la raíz) que usa cada página. */
export function ficherosDeDatosPorPagina(raiz: string): Map<string, Set<string>> {
  const cache = new Map<string, string[]>();
  const datos = path.join(raiz, 'data');
  const resultado = new Map<string, Set<string>>();
  for (const ruta of rutasDePaginas()) {
    const entrada = path.join(raiz, 'src/modules', ruta, 'Pagina.tsx');
    const usados = new Set<string>();
    if (!existsSync(entrada)) {
      resultado.set(ruta, usados);
      continue;
    }
    const vistos = new Set<string>([entrada]);
    const pendientes = [entrada];
    while (pendientes.length > 0) {
      const actual = pendientes.pop() ?? '';
      if (actual.startsWith(datos + path.sep)) {
        const relativo = barras(path.relative(raiz, actual));
        if (relativo.endsWith('.json')) usados.add(relativo);
        else {
          const hermano = relativo.replace(/\.[a-z]+$/, '.json');
          if (existsSync(path.join(raiz, hermano))) usados.add(hermano);
        }
        continue;
      }
      if (!/\.(ts|tsx)$/.test(actual) || /\.test\./.test(actual)) continue;
      let hijos = cache.get(actual);
      if (!hijos) {
        hijos = importacionesDe(actual);
        cache.set(actual, hijos);
      }
      for (const h of hijos) {
        if (!vistos.has(h)) {
          vistos.add(h);
          pendientes.push(h);
        }
      }
    }
    resultado.set(ruta, usados);
  }
  return resultado;
}

interface FuenteEncontrada {
  readonly url: string;
  readonly titulo: string;
  readonly editor: string;
  readonly fecha: string | null;
}

/** Fuentes de un valor JSON, con la fecha de descarga más cercana. */
export function fuentesDeJson(
  valor: unknown,
  fechaHeredada: string | null = null,
): FuenteEncontrada[] {
  const salida: FuenteEncontrada[] = [];
  const visitar = (v: unknown, fecha: string | null): void => {
    if (Array.isArray(v)) {
      for (const x of v) visitar(x, fecha);
      return;
    }
    if (v === null || typeof v !== 'object') return;
    const o = v as Record<string, unknown>;
    const propia = typeof o['fetchedAt'] === 'string' ? o['fetchedAt'] : fecha;
    const url = o['url'];
    if (
      typeof url === 'string' &&
      /^https?:\/\//.test(url) &&
      typeof o['title'] === 'string' &&
      typeof o['publisher'] === 'string'
    ) {
      salida.push({ url, titulo: o['title'], editor: o['publisher'], fecha: propia });
    }
    for (const hijo of Object.values(o)) visitar(hijo, propia);
  };
  visitar(valor, fechaHeredada);
  return salida;
}

/** Ficheros JSON de `data/` (rutas relativas a la raíz, ordenadas). */
export function ficherosDeDatos(raiz: string): string[] {
  // `data/sin-publicar/`: datos que ninguna página usa todavía; no entran en la página «Fuentes».
  return recorrer(path.join(raiz, 'data'), (r) => r.endsWith('.json'))
    .map((r) => barras(path.relative(raiz, r)))
    .filter((r) => !r.startsWith('data/sin-publicar/'));
}

interface AfirmacionWeb {
  readonly ubicacion: string;
  readonly datos: readonly string[];
  readonly fuentes: readonly unknown[];
  readonly fetchedAt: string;
}

/** Texto normalizado para comparar el nombre de una página («Página «La hucha»» ≈ «hucha»). */
function normalizar(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[«»"]/g, '')
    .replace(/\b(la|el|las|los|de|del)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Páginas que nombra la ubicación de una afirmación («Página «Hucha»: …»). */
export function paginasDeUbicacion(ubicacion: string): string[] {
  const nombres = [...ubicacion.matchAll(/Página «([^»]+)»/g)].map((m) => normalizar(m[1] ?? ''));
  return SECCIONES.filter((s) =>
    nombres.some(
      (n) =>
        n === normalizar(s.titulo) ||
        n === normalizar(s.tituloNav) ||
        normalizar(s.titulo).includes(n),
    ),
  ).map((s) => s.slug);
}

/** Registros de fuente de los datos y del registro de afirmaciones, con sus páginas. */
export function registrosDeFuentes(raiz: string): RegistroFuente[] {
  const porPagina = ficherosDeDatosPorPagina(raiz);
  const paginasDe = (fichero: string) =>
    [...porPagina.entries()].filter(([, f]) => f.has(fichero)).map(([p]) => p);
  const registros: RegistroFuente[] = [];
  for (const fichero of ficherosDeDatos(raiz)) {
    const paginas = paginasDe(fichero);
    const json: unknown = JSON.parse(readFileSync(path.join(raiz, fichero), 'utf8'));
    for (const f of fuentesDeJson(json)) registros.push({ ...f, paginas });
  }
  const web = JSON.parse(readFileSync(path.join(raiz, 'docs/claims-web.json'), 'utf8')) as {
    claims: AfirmacionWeb[];
  };
  for (const c of web.claims) {
    const paginas = new Set(paginasDeUbicacion(c.ubicacion));
    for (const ref of c.datos) {
      const fichero = `data/${ref.split('#')[0] ?? ''}`;
      for (const p of paginasDe(fichero)) paginas.add(p);
    }
    for (const f of fuentesDeJson(c.fuentes, c.fetchedAt))
      registros.push({ ...f, paginas: [...paginas] });
  }
  return registros;
}

export function reglasDeOrganismos(raiz: string): ReglaOrganismo[] {
  const json = JSON.parse(
    readFileSync(path.join(raiz, 'src/contenido/fuentes/organismos.json'), 'utf8'),
  ) as { organismos: ReglaOrganismo[] };
  return json.organismos;
}

/** Catálogo completo de la página «Fuentes». */
export function construirCatalogo(raiz: string): CatalogoFuentes {
  return agruparFuentes(registrosDeFuentes(raiz), reglasDeOrganismos(raiz), rutasDePaginas());
}
