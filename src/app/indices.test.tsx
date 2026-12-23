/**
 * Índices «En esta página» de todas las rutas (fase R3), con la aplicación completa: cada entrada
 * lleva a un `<h2>` con el mismo texto, `id` estable y `tabIndex={-1}`; cada `<h2>` de contenido
 * está en el índice; y las páginas sin índice son las que se decidió (`docs/DECISIONES.md`).
 */
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import type { EntradaIndice } from '../components/anclas';
import { OTRAS_DE } from '../modules/como-se-calcula/apartados';
import { ESQUEMAS } from '../modules/como-se-calcula/esquemas';
import * as metodologia from '../modules/metodologia/apartados';
import * as sistemas from '../modules/otros-sistemas/apartados';
import * as proyecciones from '../modules/proyecciones/apartados';

afterEach(() => {
  cleanup();
});

/** Rutas con índice y su nombre accesible. Las que lo tienen por pestañas van aparte (`CON_PESTANAS`). */
const CON_INDICE: readonly (readonly [string, string])[] = [
  ['/tipos-de-pension', 'En esta página'],
  ['/reformas', 'En esta página'],
  ['/financiacion-y-deficit', 'En esta página'],
  ['/hucha', 'En esta página'],
  ['/cotizantes-y-pensionistas', 'En esta página'],
  ['/mitos-y-realidades', 'Afirmaciones'],
];

/** Rutas con un índice por pestaña: nombre de cada una, su `<h2>` y lo que se ofrece desde la barra. */
const CON_PESTANAS: readonly {
  readonly ruta: string;
  readonly pestanas: readonly {
    readonly titulo: string;
    readonly encabezado: string;
    readonly otras: readonly EntradaIndice[];
  }[];
}[] = [
  {
    ruta: '/como-se-calcula',
    pestanas: ESQUEMAS.map((e) => ({
      titulo: e.titulo,
      encabezado: `como-${e.ancla}-titulo`,
      otras: OTRAS_DE[e.id],
    })),
  },
  {
    ruta: '/proyecciones',
    pestanas: proyecciones.VALORES_PESTANAS.map((v) => ({
      titulo: proyecciones.APARTADO_DE[v].titulo,
      encabezado: proyecciones.APARTADO_DE[v].destino,
      otras: proyecciones.OTRAS_DE[v],
    })),
  },
  {
    ruta: '/metodologia',
    pestanas: metodologia.PESTANAS.map((p) => ({
      titulo: p.etiqueta,
      encabezado: metodologia.INDICE_DE[p.valor][0]!.destino,
      otras: metodologia.OTRAS_DE[p.valor],
    })),
  },
  {
    ruta: '/otros-sistemas',
    pestanas: sistemas.PESTANAS.map((p) => ({
      titulo: p.etiqueta,
      encabezado: sistemas.APARTADOS_DE[p.valor][0]!.destino,
      otras: sistemas.OTRAS_DE[p.valor],
    })),
  },
];

/**
 * Rutas sin índice: menos de tres `<h2>` de contenido (entre ellas «Fuentes», que es una sola tabla
 * con filtro), o «Calcula tu pensión» (simulador).
 */
const SIN_INDICE = ['/', '/tu-pension', '/cambios', '/diseno', '/fuentes'];

/** `<h2>` que no van en el índice: las fichas de «Reformas». */
const fueraDelIndice = (h: Element): boolean => h.closest('article.ref-ficha') !== null;

async function pintarRuta(ruta: string): Promise<HTMLElement> {
  window.location.hash = `#${ruta}`;
  const { container } = render(createElement(App));
  await waitFor(
    () => {
      if (container.textContent.includes('Cargando')) throw new Error('pendiente');
      if (!container.querySelector('h1')) throw new Error('sin h1');
    },
    { timeout: 30000 },
  );
  return container;
}

describe('índice «En esta página» en cada ruta', () => {
  for (const [ruta, nombre] of CON_INDICE) {
    it(`${ruta}: cada entrada lleva a un encabezado con el mismo texto, y cada h2 está en el índice`, async () => {
      const container = await pintarRuta(ruta);
      const principal = container.querySelector('main')!;
      const nav = within(principal).getByRole('navigation', { name: nombre });
      const enlaces = within(nav).getAllByRole('link');
      expect(enlaces.length, 'al menos tres entradas').toBeGreaterThanOrEqual(3);
      const destinos = enlaces.map((a) => a.getAttribute('data-destino') ?? '');
      expect(new Set(destinos).size).toBe(destinos.length);
      for (const [i, a] of enlaces.entries()) {
        const h = document.getElementById(destinos[i]!);
        expect(h?.tagName, destinos[i]).toBe('H2');
        expect(h?.getAttribute('tabindex'), destinos[i]).toBe('-1');
        expect(h?.textContent, destinos[i]).toBe(a.textContent);
      }
      // Las entradas siguen el orden de la página.
      const orden = [...principal.querySelectorAll('h2')].map((h) => h.id);
      const posiciones = destinos.map((d) => orden.indexOf(d));
      expect([...posiciones].sort((x, y) => x - y)).toEqual(posiciones);
      // Ningún h2 de contenido se queda fuera.
      const deContenido = [...principal.querySelectorAll('h2')].filter((h) => !fueraDelIndice(h));
      expect(deContenido.map((h) => h.id)).toEqual(destinos);
      // Los enlaces no apuntan a «#id» (con HashRouter cambiaría de ruta).
      for (const a of enlaces) expect(a.getAttribute('href')).toBe(`#${ruta}`);
    }, 60000);
  }

  for (const { ruta, pestanas: esperadas } of CON_PESTANAS) {
    it(`${ruta}: cada pestaña tiene su índice y ningún h2 se queda fuera`, async () => {
      const container = await pintarRuta(ruta);
      const principal = container.querySelector('main')!;
      const pestanas = within(principal).getAllByRole('tab');
      expect(pestanas.map((p) => p.textContent)).toEqual(esperadas.map((e) => e.titulo));
      for (const [i, e] of esperadas.entries()) {
        fireEvent.click(pestanas[i]!);
        const panel = document.getElementById(pestanas[i]!.getAttribute('aria-controls') ?? '')!;
        const nav = within(principal).getByRole('navigation', { name: 'En esta página' });
        const enlaces = within(nav).getAllByRole('link');
        const destinos = enlaces.map((a) => a.getAttribute('data-destino') ?? '');
        const encabezados = [...panel.querySelectorAll('h2, h3')];
        const posiciones = destinos.map((d) => encabezados.findIndex((h) => h.id === d));
        expect(
          posiciones.every((n) => n >= 0),
          e.titulo,
        ).toBe(true);
        expect([...posiciones].sort((x, y) => x - y)).toEqual(posiciones);
        for (const [j, a] of enlaces.entries())
          expect(encabezados[posiciones[j]!]?.textContent).toBe(a.textContent);
        // Lo que no está en la pestaña se abre desde la barra «Índice».
        const alcanzables = [...destinos, e.encabezado, ...e.otras.map((o) => o.destino)];
        for (const h of principal.querySelectorAll('h2')) expect(alcanzables).toContain(h.id);
      }
    }, 60000);
  }

  for (const ruta of SIN_INDICE) {
    it(`${ruta}: no lleva índice`, async () => {
      const container = await pintarRuta(ruta);
      const principal = container.querySelector('main')!;
      expect(principal.querySelector('.indice-pagina')).toBeNull();
      if (ruta !== '/tu-pension') {
        const h2 = [...principal.querySelectorAll('h2')].filter((h) => !fueraDelIndice(h));
        // La portada tiene cuatro bloques con su h2 («Lo esencial», «¿Por dónde empezar?», contador de
        // gasto e índice de secciones) y no es un artículo con índice de página.
        expect(h2.length).toBeLessThanOrEqual(ruta === '/' ? 4 : 2);
      }
    }, 60000);
  }

  it('las fichas de «Reformas» tienen su propio índice: la línea del tiempo', async () => {
    const container = await pintarRuta('/reformas');
    const linea = within(container).getByRole('navigation', { name: 'Línea del tiempo' });
    const destinos = within(linea)
      .getAllByRole('link')
      .map((a) => a.getAttribute('data-destino'));
    const fichas = [...container.querySelectorAll('article.ref-ficha h2')].map((h) => h.id);
    expect(destinos).toEqual(fichas);
  }, 60000);
});
