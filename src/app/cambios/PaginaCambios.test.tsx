import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ContenidoCambios } from './PaginaCambios';
import { registro } from './registro';

describe('página «Registro de cambios»', () => {
  it('agrupa las entradas por mes con encabezados anclados y enlaza las páginas afectadas', () => {
    const { container } = render(
      <MemoryRouter>
        <ContenidoCambios datos={registro} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Registro de cambios');
    expect(container.querySelectorAll('h2[id^="mes-"]').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('li.cam-entrada').length).toBe(registro.entradas.length);
    expect(container.querySelector('a[href="/hucha"]')).not.toBeNull();
    // El número de solicitud de cambio es interno: no se muestra.
    expect(container.textContent).not.toMatch(/#\d/);
  });
});
