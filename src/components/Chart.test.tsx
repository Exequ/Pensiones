import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as Plot from '@observablehq/plot';
import { describe, expect, it } from 'vitest';
import type { Dato } from '../engine/esquema-datos';
import { Chart } from './Chart';
import type { LecturaGrafico } from './lecturaGrafico';
import { aplicarEstiloCasa, formatoEje, token } from './estiloGrafico';

describe('estilo de la casa', () => {
  it('usa tokens y formato es-ES', () => {
    expect(token('acento')).toBe('var(--color-acento)');
    expect(formatoEje(1680)).toBe('1.680');
    expect(formatoEje(0.25)).toBe('0,25');
    expect(formatoEje('25 años')).toBe('25 años');
    const opciones = aplicarEstiloCasa({ marks: [] }, 500, 200);
    expect(opciones.width).toBe(500);
    expect(opciones.height).toBe(200);
    expect(opciones.style).toMatchObject({
      background: 'transparent',
      color: 'var(--color-tinta)',
    });
  });
});

describe('Chart', () => {
  it('pinta figure, figcaption, SVG accesible y tabla alternativa', () => {
    const datos = [
      { x: 'A', y: 1 },
      { x: 'B', y: 2 },
    ];
    render(
      <Chart
        titulo="Gráfico de prueba"
        titular="B vale el doble que A"
        tipos={['proyeccion', 'observado']}
        descripcion="Unidades de prueba"
        lectura={LECTURA}
        opciones={() => ({ marks: [Plot.barY(datos, { x: 'x', y: 'y' })] })}
        tabla={{
          columnas: [
            { clave: 'x', titulo: 'Categoría' },
            { clave: 'y', titulo: 'Valor', tipo: 'numero' },
          ],
          filas: datos,
        }}
        nota="Datos ficticios."
      />,
    );
    const figura = screen.getByRole('figure');
    expect(figura.querySelector('figcaption')).toHaveTextContent(
      'Dato observado, ProyecciónB vale el doble que AGráfico de pruebaUnidades de prueba',
    );
    expect(within(figura).getByRole('img', { name: 'Gráfico de prueba' }).tagName).toBe('svg');
    expect(within(figura).getByRole('table', { hidden: true })).toBeInTheDocument();
    expect(within(figura).getByText('Datos ficticios.')).toBeInTheDocument();
  });

  it('sin titular, el título ocupa su lugar', () => {
    const { container } = render(<Grafico titular={undefined} />);
    expect(container.querySelector('.grafico-titular')).toBeNull();
    expect(container.querySelector('.grafico-titulo--solo')).toHaveTextContent('Gráfico de prueba');
  });
});

const LECTURA: LecturaGrafico = {
  unidad: 'Unidades',
  posiciones: [
    { rotulo: 'A', desde: 'A', valores: [{ etiqueta: 'Valor', texto: '1', color: 'red' }] },
    { rotulo: 'B', desde: 'B', valores: [{ etiqueta: 'Valor', texto: '2', color: 'red' }] },
  ],
};
const DATO: Dato = {
  value: 1,
  unit: 'u',
  period: '2024',
  source: { title: 'Documento A', publisher: 'Organismo A', url: 'https://example.org/a' },
  fetchedAt: '2024-05-01',
  confidence: 'alta',
};
const FILAS = [
  { x: 'A', y: 1 },
  { x: 'B', y: 2 },
];

function Grafico({ titular }: { titular?: string | undefined }) {
  return (
    <Chart
      titulo="Gráfico de prueba"
      titular={titular}
      tipos={['observado']}
      lectura={LECTURA}
      opciones={() => ({ marks: [Plot.barY(FILAS, { x: 'x', y: 'y' })] })}
      tabla={{
        columnas: [
          { clave: 'x', titulo: 'Categoría' },
          { clave: 'y', titulo: 'Valor', tipo: 'numero' },
        ],
        filas: FILAS,
      }}
      fuentes={DATO}
      comoLeerlo={<p>Cada barra es un valor.</p>}
    />
  );
}

describe('fila de botones del gráfico (E8)', () => {
  it('lleva siempre los mismos botones, en el mismo orden, y todo cerrado', () => {
    render(<Grafico />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Tabla',
      'Cómo leerlo',
      'Fuente',
      'Descargar',
      'Ampliar',
    ]);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText('Cada barra es un valor.')).not.toBeVisible();
  });

  it('abre una sola cosa cada vez, justo debajo', async () => {
    render(<Grafico />);
    const tabla = screen.getByRole('button', { name: 'Tabla: Gráfico de prueba' });
    const leer = screen.getByRole('button', { name: 'Cómo leerlo: Gráfico de prueba' });
    const fuente = screen.getByRole('button', { name: 'Fuente: Gráfico de prueba' });
    await userEvent.click(tabla);
    expect(screen.getByRole('table', { name: 'Gráfico de prueba' })).toBeVisible();
    await userEvent.click(leer);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByText('Cada barra es un valor.')).toBeVisible();
    expect(tabla).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(fuente);
    expect(screen.getByText('Cada barra es un valor.')).not.toBeVisible();
    expect(screen.getByRole('link', { name: 'Organismo A, Documento A' })).toBeVisible();
    await userEvent.click(fuente);
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('lectura punto a punto (E2)', () => {
  it('con el teclado recorre los valores, los anuncia y los muestra; Esc los quita', () => {
    const { container } = render(<Grafico />);
    const recorrido = screen.getByRole('slider', { name: 'Recorrer los datos: Gráfico de prueba' });
    expect(recorrido).toHaveAttribute('aria-valuetext', 'B. Valor: 2 (unidades)');
    expect(container.querySelector('.grafico-aviso')).toBeNull();
    fireEvent.focus(recorrido);
    expect(container.querySelector('.grafico-aviso')).toHaveTextContent('B');
    fireEvent.change(recorrido, { target: { value: '0' } });
    expect(recorrido).toHaveAttribute('aria-valuetext', 'A. Valor: 1 (unidades)');
    expect(container.querySelector('.grafico-aviso')).toHaveTextContent('AValor 1Unidades');
    fireEvent.keyDown(recorrido, { key: 'Escape' });
    expect(container.querySelector('.grafico-aviso')).toBeNull();
  });
});
