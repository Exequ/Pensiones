/**
 * Filtro por texto de la página «Fuentes» (fase UX9c, propuesta H7). Lógica pura: recibe el catálogo
 * y lo escrito, y dice qué organismos y qué fuentes se ven. No cambia el catálogo: lo que no coincide
 * sigue en la página, oculto.
 *
 * Se busca cada palabra de la consulta, sin distinguir mayúsculas ni acentos, en el nombre del
 * organismo, el texto de la fuente y los nombres de las páginas que la usan. Si la consulta entera
 * está en el nombre del organismo, se ven todas sus fuentes.
 */
import type { OrganismoCatalogo } from '../../engine/catalogo-fuentes';

export interface CoincidenciaOrganismo {
  /** La consulta está en el nombre del organismo: se ven todas sus fuentes. */
  readonly porNombre: boolean;
  /** `url` de las fuentes que se ven. */
  readonly urls: ReadonlySet<string>;
}

export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Coincidencias por `id` de organismo (los que no están en el mapa no se ven), o `null` si no hay
 * nada escrito. De un organismo que remite a otra página solo cuenta el nombre: sus fuentes no se
 * listan.
 */
export function filtrarFuentes(
  organismos: readonly OrganismoCatalogo[],
  consulta: string,
  tituloPagina: (ruta: string) => string,
): ReadonlyMap<string, CoincidenciaOrganismo> | null {
  const palabras = normalizar(consulta)
    .split(/\s+/)
    .filter((p) => p !== '');
  if (palabras.length === 0) return null;
  const contiene = (texto: string) => {
    const t = normalizar(texto);
    return palabras.every((p) => t.includes(p));
  };
  const resultado = new Map<string, CoincidenciaOrganismo>();
  for (const o of organismos) {
    if (contiene(o.nombre)) {
      resultado.set(o.id, { porNombre: true, urls: new Set(o.fuentes.map((f) => f.url)) });
      continue;
    }
    if (o.remision !== undefined) continue;
    const urls = o.fuentes
      .filter((f) => contiene([o.nombre, f.titulo, ...f.paginas.map(tituloPagina)].join(' ')))
      .map((f) => f.url);
    if (urls.length > 0) resultado.set(o.id, { porNombre: false, urls: new Set(urls) });
  }
  return resultado;
}
