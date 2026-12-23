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
  it('una tabla de organismos, con ancla, y cada fuente con su enlace, fecha y páginas', () => {
    const { container } = pintar(catalogo);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fuentes');
    const filas = container.querySelectorAll('.fue-tabla th[id^="org-"]');
    expect(filas.length).toBe(catalogo.organismos.length);
    const primero = catalogo.organismos[0];
    const grupo = container.querySelector(`#org-${primero?.id ?? ''}`)?.closest('tbody');
    expect(grupo).not.toBeNull();
    // El panel se abre con el botón de la fila.
    fireEvent.click(within(grupo as HTMLElement).getByRole('button', { expanded: false }));
    const fuente = primero?.fuentes[0];
    const enlace = within(grupo as HTMLElement).getByRole('link', { name: fuente?.titulo ?? '' });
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

  it('una fila cerrada por organismo: botón, nombre y número de fuentes', () => {
    const { container } = pintar(catalogo);
    const grupos = container.querySelectorAll<HTMLElement>('tbody.fue-organismo');
    expect(grupos.length).toBe(catalogo.organismos.length);
    for (const [i, grupo] of [...grupos].entries()) {
      const o = catalogo.organismos[i];
      const boton = grupo.querySelector('th[scope="row"] button');
      expect(boton, o?.id).not.toBeNull();
      expect(boton?.textContent).toBe(o?.nombre);
      expect(boton?.getAttribute('aria-expanded')).toBe('false');
      const panel = container.querySelector(`#${boton?.getAttribute('aria-controls') ?? ''}`);
      expect(panel?.getAttribute('hidden')).toBe('until-found');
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

  it('el filtro deja a la vista lo que coincide, sin quitar nada de la página', () => {
    const datos: CatalogoFuentes = {
      totalFuentes: 3,
      editoresEnOtros: [],
      organismos: [
        {
          id: 'ine',
          nombre: 'Instituto Nacional de Estadística (INE)',
          fuentes: [
            { url: 'https://www.ine.es/a', titulo: 'Censo', fechaConsulta: null, paginas: [] },
            {
              url: 'https://www.ine.es/b',
              titulo: 'Población',
              fechaConsulta: null,
              paginas: ['hucha'],
            },
          ],
        },
        {
          id: 'bde',
          nombre: 'Banco de España',
          fuentes: [
            { url: 'https://www.bde.es/a', titulo: 'Boletín', fechaConsulta: null, paginas: [] },
          ],
        },
      ],
    };
    const { container } = pintar(datos);
    const campo = screen.getByRole('searchbox', { name: /Filtrar/ });
    const grupo = (id: string) => container.querySelector(`#org-${id}`)!.closest('tbody')!;
    const boton = (id: string) => grupo(id).querySelector('button')!;
    const visibles = () =>
      [
        ...container.querySelectorAll(
          'tbody.fue-organismo:not([hidden]) tr.fue-fuente:not([hidden]) a',
        ),
      ]
        .filter((a) => a.classList.contains('fue-titulo'))
        .map((a) => a.textContent);
    const resultado = () => screen.getByRole('status').textContent;

    // Por documento, sin acentos ni mayúsculas: el organismo se abre con lo que coincide.
    fireEvent.change(campo, { target: { value: 'poblacion' } });
    expect(boton('ine').getAttribute('aria-expanded')).toBe('true');
    expect(grupo('bde').hasAttribute('hidden')).toBe(true);
    expect(visibles()).toEqual(['Población']);
    expect(resultado()).toBe('Se muestra 1 de 3 fuentes, de 1 organismo.');
    expect(grupo('ine').querySelector('.fue-cuenta')?.textContent).toBe('1 de 2 fuentes');
    // Lo que el lector cierra mientras filtra se queda cerrado.
    fireEvent.click(boton('ine'));
    expect(boton('ine').getAttribute('aria-expanded')).toBe('false');
    // Por página de la web.
    fireEvent.change(campo, { target: { value: 'hucha' } });
    expect(visibles()).toEqual(['Población']);
    // Por organismo: la fila, cerrada, con todas sus fuentes.
    fireEvent.change(campo, { target: { value: 'banco de españa' } });
    expect(grupo('ine').hasAttribute('hidden')).toBe(true);
    expect(boton('bde').getAttribute('aria-expanded')).toBe('false');
    expect(grupo('bde').querySelector('.fue-cuenta')?.textContent).toBe('1 fuente');
    // Sin coincidencias.
    fireEvent.change(campo, { target: { value: 'zzz' } });
    expect(resultado()).toBe('Ninguna fuente coincide con «zzz».');
    expect(visibles()).toEqual([]);
    // Al borrar, todo vuelve, cerrado, y nada se ha perdido.
    fireEvent.change(campo, { target: { value: '' } });
    expect(resultado()).toBe('');
    expect(container.querySelectorAll('a.fue-titulo').length).toBe(3);
    expect(
      container.querySelectorAll('tbody.fue-organismo[hidden], tr.fue-fuente[hidden]').length,
    ).toBe(0);
    expect(boton('ine').getAttribute('aria-expanded')).toBe('false');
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
