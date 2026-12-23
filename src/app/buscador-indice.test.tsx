/**
 * Índice del buscador (fase UX10, propuesta B4): se saca de las propias páginas, así que cada título es
 * el que se lee en ellas. Si cambian, la prueba falla y se rehace con
 * `npx vitest run src/app/buscador-indice.test.tsx -u`.
 */
import { cleanup, render, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { tituloDeGrafico, type EntradaBuscador } from '../engine/buscador';
import { RUTAS_NAVEGACION, type SlugNavegable } from '../modules/navegacion';

afterEach(cleanup);

const FICHERO = '../contenido/buscador/indice.json';

/** Apartado (encabezado con `id`) que precede a un elemento, para llegar a él si no tiene uno propio. */
function apartadoDe(elemento: Element, encabezados: readonly HTMLElement[]): string | undefined {
  return encabezados.findLast(
    (h) => h.compareDocumentPosition(elemento) & Node.DOCUMENT_POSITION_FOLLOWING,
  )?.id;
}

/** Texto sin lo que solo oye el lector de pantalla y sin espacios repetidos. */
function textoDe(elemento: Element): string {
  const copia = elemento.cloneNode(true) as Element;
  for (const e of copia.querySelectorAll('.visualmente-oculto, [aria-hidden="true"]')) e.remove();
  return copia.textContent.replace(/\s+/g, ' ').trim();
}

/** Letras del principio de un apartado en las que también se busca. */
const LARGO_TEXTO = 240;

/** Primer párrafo de un apartado. */
function textoDelApartado(
  h: HTMLElement,
  pagina: Element,
  siguiente: HTMLElement | undefined,
): string {
  const entre = (selector: string) =>
    [...pagina.querySelectorAll(selector)].filter(
      (e) =>
        h.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING &&
        !(siguiente && siguiente.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) &&
        e.closest('figure, dialog, table') === null,
    );
  const parrafo = entre('p')
    .map(textoDe)
    .find((t) => t.length > 40);
  return (parrafo ?? '').slice(0, LARGO_TEXTO).replace(/\S*$/, '').trim();
}

async function entradasDe(slug: SlugNavegable): Promise<EntradaBuscador[]> {
  window.location.hash = `#/${slug}`;
  const { container } = render(createElement(App));
  await waitFor(
    () => {
      if (container.textContent.includes('Cargando')) throw new Error('pendiente');
      if (!container.querySelector('h1')) throw new Error('sin h1');
    },
    { timeout: 30000 },
  );
  await new Promise((r) => setTimeout(r, 200));
  const pagina = container.querySelector('main') ?? container;
  const encabezados = [...pagina.querySelectorAll<HTMLElement>('h2[id], h3[id]')].filter(
    (h) => !h.id.includes('_r_') && h.closest('nav, dialog') === null,
  );
  // Los que se repiten en cada ficha («Qué cambia», «Quién la cobra»…) no dicen de qué tratan.
  const titulos = encabezados.map(textoDe);
  const entradas: EntradaBuscador[] = encabezados.flatMap((h, i) => {
    const titulo = titulos[i] ?? '';
    if (titulos.filter((t) => t === titulo).length > 1) return [];
    const texto = textoDelApartado(h, pagina, encabezados[i + 1]);
    return [
      {
        tipo: 'apartado',
        titulo,
        pagina: slug,
        destino: h.id,
        ...(texto === '' ? {} : { texto }),
      },
    ];
  });
  for (const g of pagina.querySelectorAll('figure.grafico')) {
    const titulo = tituloDeGrafico(textoDe(g.querySelector('.grafico-titulo') ?? g));
    entradas.push({
      tipo: 'grafico',
      titulo,
      pagina: slug,
      destino: apartadoDe(g, encabezados),
    });
  }
  for (const d of pagina.querySelectorAll('.definicion')) {
    const termino = d.querySelector('dfn');
    if (termino === null) continue;
    entradas.push({
      tipo: 'definicion',
      titulo: textoDe(termino),
      pagina: slug,
      destino: d.closest('[id]:not(section):not(main)')?.id ?? apartadoDe(d, encabezados),
    });
  }
  return entradas;
}

describe('índice del buscador', () => {
  it('es el de las páginas', async () => {
    const lineas = new Map<string, string>();
    for (const { slug } of RUTAS_NAVEGACION) {
      for (const e of await entradasDe(slug)) {
        // El mismo término definido dos veces en una página, una sola entrada.
        const clave = `${e.tipo}|${e.pagina}|${e.titulo.toLowerCase()}`;
        if (e.titulo !== '' && !lineas.has(clave)) lineas.set(clave, JSON.stringify(e));
      }
      cleanup();
    }
    await expect(`[\n${[...lineas.values()].join(',\n')}\n]\n`).toMatchFileSnapshot(FICHERO);
  }, 90000);
});
