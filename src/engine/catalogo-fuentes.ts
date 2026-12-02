/**
 * Catálogo de fuentes de la página «Fuentes» (fase R15). Lógica pura, sin React, sin DOM y sin
 * acceso a ficheros: recibe los registros de fuente que se encuentran en los datos y en el registro
 * de afirmaciones (los reúne `scripts/lib/catalogo-fuentes.ts` al compilar) y los agrupa por
 * organismo con una tabla de correspondencia editable (`src/contenido/fuentes/organismos.json`).
 *
 * Una fuente es una dirección (`url`). Si la misma dirección aparece con varios títulos, se usa el
 * más frecuente (y, a igualdad, el primero en orden alfabético). La fecha de consulta es la más
 * reciente de las fechas de descarga registradas. El orden es estable: organismos por nombre
 * («Otros», al final) y, dentro, fuentes por título y dirección.
 */

/** Una aparición de una fuente en los datos o en el registro de afirmaciones. */
export interface RegistroFuente {
  readonly url: string;
  readonly titulo: string;
  /** Organismo tal como lo escribe el dato (`source.publisher`). */
  readonly editor: string;
  /** Fecha de descarga (AAAA-MM-DD o fecha y hora ISO); `null` si el registro no la lleva. */
  readonly fecha: string | null;
  /** Rutas de las páginas que usan el dato (sin barra: «hucha», «reformas»…). */
  readonly paginas: readonly string[];
}

/** Regla de la tabla de correspondencia: editor (expresiones regulares) o dominio → organismo. */
export interface ReglaOrganismo {
  readonly id: string;
  readonly nombre: string;
  /** Expresiones regulares (sin distinguir mayúsculas) sobre `source.publisher`. */
  readonly editores: readonly string[];
  /** Dominios (o terminaciones de dominio) de la dirección. */
  readonly dominios: readonly string[];
  /**
   * Ruta de una página que explica las fuentes del organismo en lugar de listarlas (la elaboración
   * propia remite a «Metodología», que describe los modelos y los cálculos propios).
   */
  readonly remision?: string;
}

export interface FuenteCatalogo {
  readonly url: string;
  readonly titulo: string;
  /** Fecha de consulta más reciente (AAAA-MM-DD) o `null`. */
  readonly fechaConsulta: string | null;
  /** Rutas de las páginas que la usan, en el orden de la navegación. */
  readonly paginas: readonly string[];
}

export interface OrganismoCatalogo {
  readonly id: string;
  readonly nombre: string;
  readonly fuentes: readonly FuenteCatalogo[];
  /** Página que explica estas fuentes en lugar de listarlas (véase `ReglaOrganismo.remision`). */
  readonly remision?: string;
}

export interface CatalogoFuentes {
  readonly organismos: readonly OrganismoCatalogo[];
  /** Editores (tal como constan en los datos) de las fuentes que han quedado en «Otros». */
  readonly editoresEnOtros: readonly string[];
  readonly totalFuentes: number;
}

export const ORGANISMO_OTROS = { id: 'otros', nombre: 'Otros' } as const;

const comparar = (a: string, b: string): number => a.localeCompare(b, 'es');

/** Dominio de una dirección (sin «www.»); cadena vacía si no es una URL válida. */
export function dominioDe(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

/**
 * Organismo de una fuente: primero por el editor que declara el dato, después por el dominio de la
 * dirección y, si ninguna regla coincide, «Otros».
 */
export function organismoDe(
  editor: string,
  url: string,
  reglas: readonly ReglaOrganismo[],
): Pick<ReglaOrganismo, 'id' | 'nombre' | 'remision'> {
  for (const r of reglas) {
    if (r.editores.some((e) => new RegExp(e, 'i').test(editor))) return r;
  }
  const dominio = dominioDe(url);
  for (const r of reglas) {
    if (r.dominios.some((d) => dominio === d || dominio.endsWith(`.${d}`))) return r;
  }
  return ORGANISMO_OTROS;
}

/** El valor más frecuente; a igualdad, el primero en orden alfabético. */
function masFrecuente(valores: readonly string[]): string {
  const cuenta = new Map<string, number>();
  for (const v of valores) cuenta.set(v, (cuenta.get(v) ?? 0) + 1);
  return [...cuenta.entries()].sort((a, b) => b[1] - a[1] || comparar(a[0], b[0]))[0]?.[0] ?? '';
}

/** Agrupa los registros por fuente y las fuentes por organismo. */
export function agruparFuentes(
  registros: readonly RegistroFuente[],
  reglas: readonly ReglaOrganismo[],
  ordenPaginas: readonly string[],
): CatalogoFuentes {
  const porUrl = new Map<string, RegistroFuente[]>();
  for (const r of registros) {
    const url = r.url.trim();
    const lista = porUrl.get(url);
    if (lista) lista.push(r);
    else porUrl.set(url, [r]);
  }
  const posicion = (p: string) => {
    const i = ordenPaginas.indexOf(p);
    return i === -1 ? ordenPaginas.length : i;
  };
  const organismos = new Map<
    string,
    { nombre: string; remision: string | undefined; fuentes: FuenteCatalogo[] }
  >();
  const editoresEnOtros = new Set<string>();
  for (const [url, lista] of porUrl) {
    const editor = masFrecuente(lista.map((r) => r.editor.trim()));
    const organismo = organismoDe(editor, url, reglas);
    if (organismo.id === ORGANISMO_OTROS.id) editoresEnOtros.add(editor);
    const fechas = lista
      .map((r) => (r.fecha === null ? null : r.fecha.slice(0, 10)))
      .filter((f): f is string => f !== null)
      .sort();
    const paginas = [...new Set(lista.flatMap((r) => r.paginas))].sort(
      (a, b) => posicion(a) - posicion(b) || comparar(a, b),
    );
    const fuente: FuenteCatalogo = {
      url,
      titulo: masFrecuente(lista.map((r) => r.titulo.trim())),
      fechaConsulta: fechas.at(-1) ?? null,
      paginas,
    };
    const grupo = organismos.get(organismo.id);
    if (grupo) grupo.fuentes.push(fuente);
    else
      organismos.set(organismo.id, {
        nombre: organismo.nombre,
        remision: organismo.remision,
        fuentes: [fuente],
      });
  }
  const lista = [...organismos.entries()]
    .map(([id, g]) => ({
      id,
      nombre: g.nombre,
      ...(g.remision === undefined ? {} : { remision: g.remision }),
      fuentes: g.fuentes.sort((a, b) => comparar(a.titulo, b.titulo) || comparar(a.url, b.url)),
    }))
    .sort((a, b) => {
      const otrosA = a.id === ORGANISMO_OTROS.id ? 1 : 0;
      const otrosB = b.id === ORGANISMO_OTROS.id ? 1 : 0;
      return otrosA - otrosB || comparar(a.nombre, b.nombre);
    });
  return {
    organismos: lista,
    editoresEnOtros: [...editoresEnOtros].sort(comparar),
    totalFuentes: porUrl.size,
  };
}
