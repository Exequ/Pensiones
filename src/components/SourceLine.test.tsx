import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Dato } from '../engine/esquema-datos';
import { SourceLine } from './SourceLine';

const DATO: Dato = {
  value: 1,
  unit: 'u',
  period: '2024',
  source: { title: 'Documento A', publisher: 'Organismo A', url: 'https://example.org/a' },
  fetchedAt: '2024-05-01T10:00:00Z',
  confidence: 'alta',
};

const OTRO: Dato = {
  ...DATO,
  source: {
    title: 'Documento B',
    publisher: 'Organismo B',
    url: 'https://example.org/b',
    docId: 'ID-B',
  },
  fetchedAt: '2024-06-02',
  confidence: 'media',
};

const FECHA_O_CONFIANZA = /descargad|confianza|2024-05-01|2024-06-02|\balta\b|\bmedia\b/i;

describe('SourceLine cerrada', () => {
  it('con una fuente muestra «Fuente» como botón y no la abre', () => {
    render(<SourceLine datos={DATO} />);
    const boton = screen.getByRole('button', { name: 'Fuente' });
    expect(boton).toHaveAttribute('aria-haspopup', 'dialog');
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('con varias fuentes muestra «Fuentes»; las repetidas cuentan una vez', () => {
    render(<SourceLine datos={[DATO, DATO]} />);
    expect(screen.getByRole('button', { name: 'Fuente' })).toBeInTheDocument();
    render(<SourceLine datos={[DATO, DATO, OTRO]} />);
    expect(screen.getByRole('button', { name: 'Fuentes' })).toBeInTheDocument();
  });

  it('no pinta nada si no hay datos', () => {
    const { container } = render(<SourceLine datos={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('sin abrir muestra la naturaleza cuando existe y no muestra fecha ni confianza', () => {
    const { container } = render(
      <SourceLine datos={[{ ...DATO, naturaleza: 'proyeccion-de-modelo' }]} />,
    );
    expect(container).toHaveTextContent('Fuente');
    expect(container).toHaveTextContent('naturaleza: proyección de modelo propio');
    expect(container.textContent).not.toMatch(FECHA_O_CONFIANZA);
  });

  it('sin naturaleza en el dato no muestra «naturaleza»', () => {
    const { container } = render(<SourceLine datos={DATO} />);
    expect(container.textContent).not.toMatch(/naturaleza/);
  });

  it('con varias naturalezas las muestra todas, sin repetir', () => {
    const { container } = render(
      <SourceLine
        datos={[
          { ...DATO, naturaleza: 'observado' },
          { ...OTRO, naturaleza: 'proyeccion-publicada' },
          { ...OTRO, naturaleza: 'observado' },
        ]}
      />,
    );
    expect(container).toHaveTextContent(
      'naturaleza: observado; proyección publicada por la fuente',
    );
  });

  it('con título, el nombre accesible es único y contiene la palabra visible', () => {
    render(
      <>
        <SourceLine datos={DATO} titulo="Gráfico uno" />
        <SourceLine datos={DATO} titulo="Gráfico dos" />
      </>,
    );
    const uno = screen.getByRole('button', { name: 'Fuente: Gráfico uno' });
    const dos = screen.getByRole('button', { name: 'Fuente: Gráfico dos' });
    expect(uno).not.toBe(dos);
    expect(uno).toHaveTextContent('Fuente');
  });
});

describe('SourceLine abierta', () => {
  it('muestra una línea por fuente: organismo y conjunto de datos como enlace, sin identificador', async () => {
    render(<SourceLine datos={[DATO, OTRO]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Fuentes' }));
    const dialogo = screen.getByRole('dialog');
    expect(screen.getByRole('button', { name: 'Fuentes' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(within(dialogo).getByRole('link', { name: 'Organismo A, Documento A' })).toHaveAttribute(
      'href',
      'https://example.org/a',
    );
    expect(within(dialogo).getByRole('link', { name: 'Organismo B, Documento B' })).toHaveAttribute(
      'href',
      'https://example.org/b',
    );
    expect(dialogo).not.toHaveTextContent('Identificador del documento');
    expect(dialogo).not.toHaveTextContent('ID-B');
  });

  it('el diálogo lleva nombre accesible y repite el título si lo hay', async () => {
    render(<SourceLine datos={DATO} titulo="Gráfico uno" />);
    await userEvent.click(screen.getByRole('button', { name: 'Fuente: Gráfico uno' }));
    expect(screen.getByRole('dialog', { name: 'Fuente: Gráfico uno' })).toBeInTheDocument();
  });

  it('no muestra fecha de descarga ni confianza, ni en el texto ni en atributos', async () => {
    const { container } = render(
      <SourceLine datos={[DATO, { ...OTRO, naturaleza: 'derivado' }]} titulo="Un gráfico" />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Fuentes: Un gráfico' }));
    expect(container.textContent).not.toMatch(FECHA_O_CONFIANZA);
    for (const el of container.querySelectorAll('[aria-label],[title],[alt],time')) {
      expect(el.getAttribute('aria-label') ?? '').not.toMatch(FECHA_O_CONFIANZA);
      expect(el.getAttribute('title')).toBeNull();
      expect(el.tagName).not.toBe('TIME');
    }
  });

  it('muestra la naturaleza del dato dentro del desplegable', async () => {
    render(<SourceLine datos={[{ ...DATO, naturaleza: 'proyeccion-de-modelo' }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Fuente' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Naturaleza');
    expect(screen.getByRole('dialog')).toHaveTextContent('proyección de modelo propio');
  });

  it('no muestra la cita ni la ubicación, aunque el dato las lleve (el detalle queda en /data)', async () => {
    render(
      <SourceLine
        datos={[
          { ...DATO, quote: 'Texto citado.', location: 'artículo 3' },
          { ...DATO, quote: 'Solo cita.', rotulo: 'Parte del bloque' },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Fuente' }));
    const dialogo = screen.getByRole('dialog');
    expect(dialogo.textContent).not.toMatch(
      /Cita|Ubicación|Se refiere a|Texto citado|artículo 3|Solo cita/,
    );
    // Una única fuente, aunque los datos tengan citas distintas.
    expect(within(dialogo).getAllByRole('link')).toHaveLength(1);
  });

  it('de una norma muestra el artículo, sin páginas del PDF, y el nombre corto sin organismo', async () => {
    const norma = (location: string): Dato => ({
      ...DATO,
      source: {
        title:
          'Real Decreto Legislativo 8/2015, de 30 de octubre, por el que se aprueba el texto refundido de la Ley General de la Seguridad Social (texto consolidado)',
        publisher: 'Boletín Oficial del Estado (BOE)',
        url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724',
      },
      location,
      quote: 'Texto literal de la norma.',
    });
    render(
      <SourceLine
        datos={[norma('art. 205.1.b) TRLGSS; página 12 del PDF'), norma('art. 210 TRLGSS')]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Fuente' }));
    const dialogo = screen.getByRole('dialog');
    expect(
      within(dialogo).getByRole('link', {
        name: 'Real Decreto Legislativo 8/2015, texto refundido de la Ley General de la Seguridad Social',
      }),
    ).toBeInTheDocument();
    expect(dialogo).toHaveTextContent('Artículos');
    expect(within(dialogo).getByText('art. 205.1.b) TRLGSS')).toBeInTheDocument();
    expect(within(dialogo).getByText('art. 210 TRLGSS')).toBeInTheDocument();
    expect(dialogo.textContent).not.toMatch(/PDF|Texto literal|Organismo/);
  });

  it('dos títulos completos que dan el mismo texto corto y el mismo enlace cuentan como una fuente', async () => {
    const eurostat = (title: string): Dato => ({
      ...DATO,
      source: { title, publisher: 'Eurostat', url: 'https://example.org/cofog' },
    });
    render(
      <SourceLine
        datos={[
          eurostat('General government expenditure by function (COFOG) (gov_10a_exp)'),
          eurostat(
            'General government expenditure by function (COFOG) (gov_10a_exp): metadatos de referencia',
          ),
          eurostat('General government expenditure by function (COFOG)'),
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Fuente/ }));
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getAllByRole('link')).toHaveLength(2);
    expect(dialogo).toHaveTextContent(
      'Eurostat, gasto de las Administraciones Públicas por función (COFOG)',
    );
    expect(dialogo.textContent).not.toMatch(/gov_10a|metadatos/);
  });
});

describe('SourceLine: teclado y foco', () => {
  it('se abre con Intro y con Espacio, y el foco entra en el desplegable', async () => {
    render(<SourceLine datos={DATO} />);
    const boton = screen.getByRole('button', { name: 'Fuente' });
    boton.focus();
    await userEvent.keyboard('{Enter}');
    const dialogo = screen.getByRole('dialog');
    expect(dialogo).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(boton).toHaveFocus();

    await userEvent.keyboard(' ');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('Esc cierra y el foco vuelve al botón', async () => {
    render(<SourceLine datos={DATO} />);
    const boton = screen.getByRole('button', { name: 'Fuente' });
    await userEvent.click(boton);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(boton).toHaveFocus();
  });

  it('el botón «Cerrar» cierra y el foco vuelve al botón', async () => {
    render(<SourceLine datos={DATO} />);
    const boton = screen.getByRole('button', { name: 'Fuente' });
    await userEvent.click(boton);
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(boton).toHaveFocus();
  });

  it('un clic fuera (en el fondo del diálogo) cierra; un clic dentro no', async () => {
    render(<SourceLine datos={DATO} />);
    const boton = screen.getByRole('button', { name: 'Fuente' });
    await userEvent.click(boton);
    const dialogo = screen.getByRole('dialog');
    await userEvent.click(within(dialogo).getByText('Organismo A, Documento A'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(dialogo);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(boton).toHaveFocus();
  });

  it('Tab y Mayús+Tab cierran el circuito: el foco no sale del desplegable', async () => {
    render(<SourceLine datos={[DATO, OTRO]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Fuentes' }));
    const dialogo = screen.getByRole('dialog');
    const cerrar = within(dialogo).getByRole('button', { name: 'Cerrar' });
    const ultimo = within(dialogo).getByRole('link', { name: 'Organismo B, Documento B' });
    expect(cerrar).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(ultimo).toHaveFocus();
    await userEvent.tab();
    expect(cerrar).toHaveFocus();
    await userEvent.tab();
    expect(within(dialogo).getByRole('link', { name: 'Organismo A, Documento A' })).toHaveFocus();
  });

  it('solo hay un desplegable abierto a la vez', async () => {
    render(
      <>
        <SourceLine datos={DATO} titulo="Uno" />
        <SourceLine datos={OTRO} titulo="Dos" />
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Fuente: Uno' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    // En el navegador el modal vuelve inerte el resto; aquí se fuerza la apertura de la segunda.
    screen.getByRole('button', { name: 'Fuente: Dos' }).click();
    await screen.findByRole('dialog', { name: 'Fuente: Dos' });
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Fuente: Uno' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});
