import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { TEXTO_BANNER_DESARROLLO } from '../config';
import { DataTable } from './DataTable';
import { Definition } from './Definition';
import { DevBanner } from './DevBanner';
import { Footer } from './Footer';
import { Header } from './Header';
import { InteractiveSentence, SentenceSelect, SentenceValue } from './InteractiveSentence';
import { Kicker } from './Kicker';
import { Lead } from './Lead';
import { MarginNote } from './MarginNote';
import { SegmentedPills } from './SegmentedPills';

const NBSP = ' ';

describe('DevBanner', () => {
  it('muestra el aviso de desarrollo y se puede ocultar', () => {
    const { rerender } = render(<DevBanner visible />);
    expect(screen.getByRole('note')).toHaveTextContent(TEXTO_BANNER_DESARROLLO);
    rerender(<DevBanner visible={false} />);
    expect(screen.queryByRole('note')).toBeNull();
  });
});

describe('Header', () => {
  it('marca la sección actual y abre y cierra el menú móvil (el detalle del menú, en Header.test.tsx)', async () => {
    render(
      <MemoryRouter initialEntries={['/reformas']}>
        <Header />
      </MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: 'Secciones' });
    await userEvent.click(within(nav).getByRole('button', { name: 'Cómo funciona' }));
    expect(within(nav).getByRole('link', { name: 'Reformas' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const boton = screen.getByRole('button', { name: 'Menú' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(boton);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('no enlaza el laboratorio de diseño', () => {
    render(
      <MemoryRouter>
        <Header />
        <Footer />
      </MemoryRouter>,
    );
    const destinos = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(destinos.some((d) => d?.includes('diseno'))).toBe(false);
  });
});

describe('Footer', () => {
  it('enlaza Metodología y Fuentes (no el «Registro de cambios»)', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: 'Sobre esta web' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Metodología', 'Fuentes']);
  });
});

describe('Kicker, Lead, Definition y MarginNote', () => {
  it('pintan su contenido con la semántica esperada', () => {
    render(
      <>
        <Kicker>Antetítulo</Kicker>
        <Lead>Entradilla</Lead>
        <Definition termino="Base reguladora">Texto de la definición</Definition>
        <MarginNote>Texto de la nota</MarginNote>
      </>,
    );
    expect(screen.getByText('Antetítulo')).toHaveClass('kicker');
    expect(screen.getByText('Entradilla')).toHaveClass('lead');
    expect(screen.getAllByRole('term')[0]).toHaveTextContent('Base reguladora');
    expect(screen.getByRole('definition')).toHaveTextContent('Texto de la definición');
    expect(screen.getByText('Definición')).toBeInTheDocument();
    expect(screen.getByRole('note', { name: 'Nota' })).toHaveTextContent('Texto de la nota');
  });
});

describe('SegmentedPills', () => {
  function Prueba() {
    const [valor, setValor] = useState(30);
    return (
      <>
        <SegmentedPills
          leyenda="Años cotizados"
          opciones={[25, 30, 35].map((v) => ({ valor: v, etiqueta: String(v) }))}
          valor={valor}
          onCambio={setValor}
        />
        <span data-testid="valor">{valor}</span>
      </>
    );
  }

  it('es un grupo de botones de opción y cambia con clic y con flechas', async () => {
    render(<Prueba />);
    const grupo = screen.getByRole('group', { name: 'Años cotizados' });
    expect(within(grupo).getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: '30' })).toBeChecked();
    await userEvent.click(screen.getByText('35'));
    expect(screen.getByTestId('valor')).toHaveTextContent('35');
    expect(screen.getByRole('radio', { name: '35' })).toBeChecked();
  });
});

describe('InteractiveSentence', () => {
  function Prueba() {
    const [valor, setValor] = useState(1);
    return (
      <InteractiveSentence>
        Con{' '}
        <SentenceSelect
          etiqueta="Cantidad"
          opciones={[
            { valor: 1, texto: 'uno' },
            { valor: 2, texto: 'dos' },
          ]}
          valor={valor}
          onCambio={setValor}
        />{' '}
        el resultado es <SentenceValue>{valor * 10}</SentenceValue>.
      </InteractiveSentence>
    );
  }

  it('actualiza el resultado al cambiar el control insertado', async () => {
    render(<Prueba />);
    expect(screen.getByRole('status')).toHaveTextContent('10');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Cantidad' }), '2');
    expect(screen.getByRole('status')).toHaveTextContent('20');
  });
});

describe('DataTable', () => {
  it('es una tabla real con cabeceras y cifras formateadas a la derecha', () => {
    render(
      <DataTable
        titulo="Casos"
        columnas={[
          { clave: 'caso', titulo: 'Caso' },
          { clave: 'importe', titulo: 'Importe', tipo: 'euros' },
          { clave: 'tasa', titulo: 'Tasa', tipo: 'porcentaje' },
        ]}
        filas={[
          { caso: 'A', importe: 1680, tasa: 0.9 },
          { caso: 'B', importe: null, tasa: 0.125 },
        ]}
        filaDestacada={0}
      />,
    );
    const tabla = screen.getByRole('table', { name: 'Casos' });
    expect(within(tabla).getAllByRole('columnheader')).toHaveLength(3);
    expect(
      within(tabla)
        .getAllByRole('rowheader')
        .map((c) => c.textContent),
    ).toEqual(['A', 'B']);
    const celda = within(tabla).getByText('1.680 €');
    expect(celda.textContent).toBe(`1.680${NBSP}€`);
    expect(celda).toHaveClass('num');
    expect(within(tabla).getByText('12,5 %')).toBeInTheDocument();
    expect(within(tabla).getByText('—')).toBeInTheDocument();
    // Fase R17b: sin desborde (jsdom no maqueta), la tabla no es una región ni lleva indicación.
    expect(screen.queryByRole('region', { name: 'Casos' })).toBeNull();
    expect(screen.queryByText(/Desplaza la tabla en horizontal/)).toBeNull();
  });

  it('DataTable más ancha que su sitio: región con nombre, foco con el tabulador e indicación', () => {
    const ancho = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
    const visible = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get: () => 900,
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 300,
    });
    try {
      render(
        <DataTable
          titulo="Casos anchos"
          columnas={[{ clave: 'a', titulo: 'Caso' }]}
          filas={[{ a: 'A' }]}
        />,
      );
      const region = screen.getByRole('region', { name: 'Casos anchos' });
      expect(region).toHaveAttribute('tabindex', '0');
      const aviso = screen.getByText(
        'Desplaza la tabla en horizontal para ver todas las columnas.',
      );
      expect(region.getAttribute('aria-describedby')).toBe(aviso.id);
    } finally {
      if (ancho) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', ancho);
      if (visible) Object.defineProperty(HTMLElement.prototype, 'clientWidth', visible);
    }
  });
});
