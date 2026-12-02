import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { CatalogoFuentes } from '../../engine/catalogo-fuentes';
import { catalogo } from './catalogo';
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

  it('sin fuentes muestra un estado vacío', () => {
    pintar({ totalFuentes: 0, editoresEnOtros: [], organismos: [] });
    expect(screen.getByRole('status').textContent).toMatch(/No hay fuentes/);
  });
});
