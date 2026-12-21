import { act, fireEvent, render, screen, within } from '@testing-library/react';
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
    // El panel se abre con el botón del encabezado (fase R17b).
    fireEvent.click(within(seccion as HTMLElement).getByRole('button', { expanded: false }));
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
    fireEvent.click(screen.getByRole('button', { name: /Instituto Nacional/ }));
    expect(screen.getByRole('link', { name: 'La «hucha»' }).getAttribute('href')).toBe('/hucha');
    expect(screen.getByText('2026-11-01')).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: /Enlace directo a las fuentes de Instituto Nacional/ })
        .getAttribute('href'),
    ).toBe('/fuentes?organismo=ine');
  });

  it('una fuente con varias direcciones enlaza las adicionales junto a la principal', () => {
    const datos: CatalogoFuentes = {
      totalFuentes: 1,
      editoresEnOtros: [],
      organismos: [
        {
          id: 'ine',
          nombre: 'Instituto Nacional de Estadística (INE)',
          fuentes: [
            {
              url: 'https://www.ine.es/a',
              urlsAdicionales: ['https://www.ine.es/b', 'https://www.ine.es/c'],
              titulo: 'Instituto Nacional de Estadística (INE), proyecciones de población',
              fechaConsulta: null,
              paginas: [],
            },
          ],
        },
      ],
    };
    pintar(datos);
    fireEvent.click(screen.getByRole('button', { name: /Instituto Nacional/ }));
    expect(screen.getAllByRole('link', { name: /proyecciones de población/ }).length).toBe(1);
    expect(screen.getByRole('link', { name: 'Enlace 2' }).getAttribute('href')).toBe(
      'https://www.ine.es/b',
    );
    expect(screen.getByRole('link', { name: 'Enlace 3' }).getAttribute('href')).toBe(
      'https://www.ine.es/c',
    );
  });

  it('un desplegable cerrado por organismo: encabezado con botón, nombre y número de fuentes', () => {
    const { container } = pintar(catalogo);
    const secciones = container.querySelectorAll<HTMLElement>('section.fue-organismo');
    const organismos = [...secciones].filter((sec) => sec.querySelector('h2[id^="org-"]'));
    expect(organismos.length).toBe(catalogo.organismos.length);
    for (const [i, sec] of organismos.entries()) {
      const o = catalogo.organismos[i];
      const h2 = sec.querySelector('h2');
      const boton = h2?.querySelector('button');
      // Patrón de acordeón: el botón está dentro del encabezado y controla el panel.
      expect(boton, o?.id).not.toBeNull();
      expect(boton?.getAttribute('aria-expanded')).toBe('false');
      const panel = container.querySelector(`#${boton?.getAttribute('aria-controls') ?? ''}`);
      expect(panel?.getAttribute('hidden')).toBe('until-found');
      // El texto del encabezado es el nombre del organismo; el número de fuentes lo describe.
      expect(h2?.textContent).toBe(o?.nombre);
      const cuenta = container.querySelector(`#${boton?.getAttribute('aria-describedby') ?? ''}`);
      expect(cuenta?.textContent).toMatch(/^\d+ fuentes?$/);
      // Todos los enlaces del organismo siguen en el DOM, en su orden.
      const hrefs = [...(panel?.querySelectorAll<HTMLAnchorElement>('a.fue-titulo') ?? [])].map(
        (a) => a.getAttribute('href'),
      );
      expect(hrefs).toEqual((o?.remision === undefined ? o?.fuentes : [])?.map((f) => f.url));
      // El botón abre y cierra el panel.
      if (i < 3 && boton) {
        fireEvent.click(boton);
        expect(boton.getAttribute('aria-expanded')).toBe('true');
        expect(panel?.hasAttribute('hidden')).toBe(false);
        fireEvent.click(boton);
        expect(panel?.getAttribute('hidden')).toBe('until-found');
      }
    }
  });

  it('cada ancla de organismo abre su desplegable (enlace del índice y enlace compartible)', () => {
    const { container, unmount } = pintar(catalogo);
    const panelDe = (raiz: HTMLElement, id: string) =>
      raiz.querySelector(`#${anclaOrganismo(id)}-fuentes`);
    for (const o of catalogo.organismos) {
      expect(panelDe(container, o.id)?.hasAttribute('hidden'), o.id).toBe(true);
      act(() => {
        expect(irAEncabezado(anclaOrganismo(o.id))).toBe(true);
      });
      expect(panelDe(container, o.id)?.hasAttribute('hidden'), o.id).toBe(false);
      expect(
        container.querySelector(`#${anclaOrganismo(o.id)} button`)?.getAttribute('aria-expanded'),
      ).toBe('true');
    }
    unmount();
    for (const o of catalogo.organismos) {
      const r = pintar(catalogo, `/fuentes?organismo=${o.id}`);
      expect(panelDe(r.container, o.id)?.hasAttribute('hidden'), o.id).toBe(false);
      expect(r.container.querySelectorAll('.fue-panel:not([hidden])').length).toBe(1);
      r.unmount();
    }
  });

  it('la búsqueda del navegador abre el panel donde encuentra el texto (evento «beforematch»)', () => {
    const { container } = pintar(catalogo);
    const panel = container.querySelector<HTMLElement>('.fue-panel');
    expect(panel?.getAttribute('hidden')).toBe('until-found');
    act(() => {
      panel?.dispatchEvent(new Event('beforematch'));
    });
    expect(panel?.hasAttribute('hidden')).toBe(false);
  });

  it('sin fuentes muestra un estado vacío', () => {
    pintar({ totalFuentes: 0, editoresEnOtros: [], organismos: [] });
    expect(screen.getByRole('status').textContent).toMatch(/No hay fuentes/);
  });
});
