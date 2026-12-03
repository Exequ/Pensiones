import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { CatalogoFuentes } from '../../engine/catalogo-fuentes';
import { irAEncabezado } from '../../components/anclas';
import { anclaOrganismo, catalogo } from './catalogo';
import { ContenidoFuentes } from './PaginaFuentes';

const pintar = (datos: CatalogoFuentes, ruta = '/fuentes') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <ContenidoFuentes datos={datos} />
    </MemoryRouter>,
  );

describe('página «Fuentes»', () => {
  it('pinta un encabezado por organismo, con ancla, y cada fuente con su enlace, fecha y páginas', () => {
    const { container } = pintar(catalogo);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fuentes');
    const encabezados = container.querySelectorAll('h2[id^="org-"]');
    expect(encabezados.length).toBe(catalogo.organismos.length);
    const primero = catalogo.organismos[0];
    const seccion = container.querySelector(`section[aria-labelledby="org-${primero?.id ?? ''}"]`);
    expect(seccion).not.toBeNull();
    const fuente = primero?.fuentes[0];
    const enlace = within(seccion as HTMLElement).getByRole('link', { name: fuente?.titulo ?? '' });
    expect(enlace.getAttribute('href')).toBe(fuente?.url);
    // Sin nivel de confianza ni lenguaje de registro.
    expect(container.textContent).not.toMatch(/confianza|descargad/i);
  });

  it('enlaza a las páginas de la web que usan cada fuente', () => {
    const datos: CatalogoFuentes = {
      totalFuentes: 1,
      editoresEnOtros: [],
      organismos: [
        {
          id: 'ine',
          nombre: 'Instituto Nacional de Estadística (INE)',
          fuentes: [
            {
              url: 'https://www.ine.es/x',
              titulo: 'Serie',
              fechaConsulta: '2026-11-01',
              paginas: ['hucha'],
            },
          ],
        },
      ],
    };
    pintar(datos);
    expect(screen.getByRole('link', { name: 'La «hucha»' }).getAttribute('href')).toBe('/hucha');
    expect(screen.getByText('2026-11-01')).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: /Enlace directo a las fuentes de Instituto Nacional/ })
        .getAttribute('href'),
    ).toBe('/fuentes?organismo=ine');
  });

  it('un desplegable cerrado por organismo, con su nombre y el número de fuentes en el título', () => {
    const { container } = pintar(catalogo);
    const plegables = container.querySelectorAll<HTMLDetailsElement>('details.fue-plegable');
    expect(plegables.length).toBe(catalogo.organismos.length);
    for (const [i, d] of plegables.entries()) {
      const o = catalogo.organismos[i];
      expect(d.open).toBe(false);
      const titulo = d.querySelector('summary')?.textContent ?? '';
      expect(titulo).toContain(o?.nombre ?? '');
      expect(titulo).toMatch(/\d+ fuentes?$/);
      // Todos los enlaces del organismo siguen en el DOM, en su orden.
      const hrefs = [...d.querySelectorAll<HTMLAnchorElement>('a.fue-titulo')].map((a) =>
        a.getAttribute('href'),
      );
      expect(hrefs).toEqual((o?.remision === undefined ? o?.fuentes : [])?.map((f) => f.url));
    }
  });

  it('cada ancla de organismo abre su desplegable (enlace del índice y enlace compartible)', () => {
    const { container, unmount } = pintar(catalogo);
    for (const o of catalogo.organismos) {
      const destino = container.querySelector(`#${anclaOrganismo(o.id)}`);
      const d = destino?.closest('details');
      expect(d?.open, o.id).toBe(false);
      expect(irAEncabezado(anclaOrganismo(o.id))).toBe(true);
      expect(d?.open, o.id).toBe(true);
    }
    unmount();
    for (const o of catalogo.organismos) {
      const r = pintar(catalogo, `/fuentes?organismo=${o.id}`);
      const d = r.container.querySelector(`#${anclaOrganismo(o.id)}`)?.closest('details');
      expect(d?.open, o.id).toBe(true);
      expect(r.container.querySelectorAll('details.fue-plegable[open]').length).toBe(1);
      r.unmount();
    }
  });

  it('sin fuentes muestra un estado vacío', () => {
    pintar({ totalFuentes: 0, editoresEnOtros: [], organismos: [] });
    expect(screen.getByRole('status').textContent).toMatch(/No hay fuentes/);
  });
});
