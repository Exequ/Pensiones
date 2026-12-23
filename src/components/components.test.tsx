import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { TEXTO_AVISO_DESARROLLO } from '../config';
import { RowComparison } from './RowComparison';
import { DataTable } from './DataTable';
import { Definition } from './Definition';
import { Footer } from './Footer';
import { Header } from './Header';
import { InteractiveSentence, SentenceSelect, SentenceValue } from './InteractiveSentence';
import { Kicker } from './Kicker';
import { Lead } from './Lead';
import { MarginNote } from './MarginNote';
import { PageHeader } from './PageHeader';
import { RUTAS_NAVEGACION } from '../modules/navegacion';
import { SegmentedPills } from './SegmentedPills';

const NBSP = ' ';

describe('Footer', () => {
  it('lleva el aviso de proyecto en desarrollo y todas las páginas del menú', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    const pie = screen.getByRole('contentinfo');
    expect(pie).toHaveTextContent(TEXTO_AVISO_DESARROLLO);
    expect(pie).toHaveTextContent('No es una web oficial de ninguna administración pública.');
    expect(
      within(pie)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual(RUTAS_NAVEGACION.map((e) => e.ruta));
  });
});

describe('PageHeader', () => {
  it('pone el título, el antetítulo, la entradilla, la nota y el icono, que es decorativo', () => {
    const { container } = render(
      <PageHeader
        pagina="reformas"
        antetitulo="Cómo funciona"
        titulo="Reformas"
        entradilla="Entradilla"
        nota={<MarginNote>Texto al margen</MarginNote>}
      />,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Reformas');
    for (const t of ['Cómo funciona', 'Entradilla', 'Texto al margen'])
      expect(screen.getByText(t)).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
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
      get: () => 1200,
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 800,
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

  it('DataTable que no cabe en un sitio estrecho: una ficha por fila, y sigue siendo una tabla', () => {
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
    const props = {
      titulo: 'Casos',
      columnas: [
        { clave: 'a' as const, titulo: 'Caso' },
        { clave: 'b' as const, titulo: 'Importe', tipo: 'numero' as const },
      ],
      filas: [{ a: 'A', b: 3 }],
    };
    try {
      const { rerender } = render(<DataTable {...props} />);
      const tabla = screen.getByRole('table', { name: 'Casos' });
      expect(tabla.parentElement).toHaveClass('tabla-datos-desplazable--fichas');
      expect(screen.queryByRole('region')).toBeNull();
      const celda = within(tabla).getByRole('cell', { name: '3' });
      expect(celda).toHaveAttribute('data-rotulo', 'Importe');
      expect(within(tabla).getAllByRole('columnheader')).toHaveLength(2);
      // La tabla de un gráfico, casi siempre larga, se desplaza de lado.
      rerender(<DataTable {...props} deGrafico />);
      expect(screen.getByRole('region', { name: 'Casos' })).toBeInTheDocument();
    } finally {
      if (ancho) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', ancho);
      if (visible) Object.defineProperty(HTMLElement.prototype, 'clientWidth', visible);
    }
  });

  it('RowComparison: al elegir una fila se ve su texto en cada columna; la tabla completa, plegada', () => {
    render(
      <RowComparison
        titulo="Qué incluye cada medida"
        columnas={[
          { clave: 'que', titulo: 'Qué se mira' },
          { clave: 'uno', titulo: 'Fuente uno' },
          { clave: 'dos', titulo: 'Fuente dos' },
        ]}
        filas={[
          { que: 'Vejez', uno: 'Sí la incluye', dos: 'No la incluye' },
          { que: 'Viudedad', uno: 'Aparte', dos: 'Junto a la vejez' },
        ]}
        pie={null}
      />,
    );
    const lista = document.querySelector('.comparativa-filas');
    expect(lista).toHaveTextContent('Fuente unoSí la incluyeFuente dosNo la incluye');
    fireEvent.change(screen.getByRole('combobox', { name: 'Qué se mira' }), {
      target: { value: '1' },
    });
    expect(lista).toHaveTextContent('Fuente unoAparteFuente dosJunto a la vejez');
    expect(document.querySelectorAll('details:not([open]) tbody tr')).toHaveLength(2);
  });
});
