/**
 * Siglas en la primera mención de cada página (criterio del 21-12-2026, `scripts/lib/siglas.ts`): el
 * nombre completo con la sigla entre paréntesis. Recorre las páginas que trató la fase RV3 (portada,
 * «Calcula tu pensión» con sus variantes, «Cómo se calcula» y «Metodología») con los desplegables en el DOM,
 * en orden de documento.
 */
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { siglasSinNombreCompleto } from '../../scripts/lib/siglas.ts';
import { App } from '../App';
import { esperarDiferidos } from '../test/diferidos';

afterEach(cleanup);

/**
 * Texto de la página en orden de documento (nodos de texto, también los plegados), sin el detalle de
 * las líneas de fuente (`.linea-fuente` y su `<dialog>`): ahí van los campos de /data tal como están en los ficheros.
 */
function textoDe(raiz: HTMLElement): string {
  const partes: string[] = [];
  const caminante = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = caminante.nextNode(); n; n = caminante.nextNode()) {
    if (n.parentElement?.closest('.linea-fuente, dialog')) continue;
    partes.push(n.textContent ?? '');
  }
  return partes.join(' ');
}

const RUTAS: readonly { ruta: string; excepto: readonly string[] }[] = [
  // Las siglas del contador de gasto (OTAN, COFOG) las trata la fase RCG3.
  { ruta: '/', excepto: ['OTAN', 'COFOG'] },
  { ruta: '/tu-pension', excepto: [] },
  { ruta: '/tu-pension?v=1&p=inc', excepto: [] },
  { ruta: '/tu-pension?v=1&p=viu&hc=2026-03', excepto: [] },
  { ruta: '/como-se-calcula', excepto: [] },
  { ruta: '/metodologia', excepto: [] },
];

describe('siglas con su nombre completo en la primera mención', () => {
  it.each(RUTAS)(
    '$ruta',
    async ({ ruta, excepto }) => {
      window.location.hash = `#${ruta}`;
      const { container } = render(createElement(App));
      await esperarDiferidos(container);
      const fallos = siglasSinNombreCompleto(textoDe(container), undefined, excepto);
      expect(fallos.map((f) => `${f.sigla}: …${f.contexto}…`)).toEqual([]);
    },
    120000,
  );
});
