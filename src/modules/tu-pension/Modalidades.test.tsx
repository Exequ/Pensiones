/**
 * Interfaz de la jubilación anticipada y demorada en «Calcula tu pensión» (Fase RS): selector de modalidad,
 * edad, resultado con el bloque de modalidad, enlace compartible y desplegables cerrados.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { escribirEnlace } from './enlace';
import TuPension from './Pagina';
import { FORMULARIO_BASE } from './pruebas';
import { TEXTOS } from './textos';
import type { FormularioTuPension } from './tipos';

const BASE: FormularioTuPension = {
  ...FORMULARIO_BASE,
  nacimientoMes: '6',
  nacimientoAnio: '1964',
  inicioMes: '1',
  inicioAnio: '1986',
  hechoCausanteMes: '6',
  hechoCausanteAnio: '2029',
};
const voluntaria: FormularioTuPension = {
  ...BASE,
  modalidad: 'anticipada-voluntaria',
  edadAnios: '64',
  edadMeses: '0',
};

const abrir = (f: FormularioTuPension) => {
  window.location.hash = `#/tu-pension${escribirEnlace(f)}`;
  render(<TuPension />);
};
const urlActual = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Enlace a esta simulación' }).value;

beforeEach(() => {
  window.location.hash = '';
});
afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('selector de modalidad', () => {
  it('abre en la ordinaria, con la fecha de jubilación y sin campos de edad', () => {
    render(<TuPension />);
    const g = screen.getByRole('group', { name: 'Modalidad' });
    expect(within(g).getByRole('radio', { name: 'Ordinaria' })).toBeChecked();
    expect(within(g).getAllByRole('radio').length).toBe(7);
    expect(screen.getByLabelText('Mes de jubilación')).toBeInTheDocument();
    expect(screen.queryByLabelText(/años cumplidos/)).toBeNull();
  });

  it('con una modalidad distinta pide la edad y enseña la fecha resultante', async () => {
    const usuario = userEvent.setup();
    abrir(BASE);
    await usuario.click(screen.getByRole('radio', { name: 'Anticipada voluntaria' }));
    expect(screen.queryByLabelText('Mes de jubilación')).toBeNull();
    const anios = screen.getByLabelText('Edad de jubilación: años cumplidos');
    expect(anios).toHaveValue('65');
    await usuario.clear(anios);
    await usuario.type(anios, '64');
    expect(screen.getByText(/Fecha de jubilación resultante:/).closest('p')?.textContent).toMatch(
      /junio de/,
    );
  });

  it('los datos de la anticipada por causa no imputable solo salen en esa modalidad', async () => {
    const usuario = userEvent.setup();
    abrir(BASE);
    expect(screen.queryByLabelText(/demandante de empleo/)).toBeNull();
    await usuario.click(screen.getByRole('radio', { name: 'Anticipada involuntaria' }));
    expect(screen.getByLabelText(/demandante de empleo/)).toBeInTheDocument();
    await usuario.click(screen.getByRole('radio', { name: 'Demorada' }));
    expect(screen.queryByLabelText(/demandante de empleo/)).toBeNull();
  });
});

describe('resultado de la anticipada voluntaria', () => {
  it('calcula desde el enlace, con título, frase, tabla y gráfico por edad', async () => {
    abrir(voluntaria);
    expect(
      await screen.findByRole('heading', { name: TEXTOS.resultadoTitulo }),
    ).toBeInTheDocument();
    const bloque = (
      await screen.findByRole('heading', { name: 'Jubilación anticipada voluntaria' })
    ).closest('section')!;
    expect(
      within(bloque).getByRole('heading', { name: 'Frente a la jubilación ordinaria' }),
    ).toBeInTheDocument();
    expect(within(bloque).getAllByRole('table', { hidden: true }).length).toBeGreaterThan(1);
    expect(within(bloque).getByText(/euros del año de su jubilación/)).toBeVisible();
    expect(
      within(bloque).getByRole('heading', { name: 'Pensión según la edad de jubilación' }),
    ).toBeInTheDocument();
  });

  it('el apoyo (requisitos, cómo se ha calculado) está en desplegables cerrados', async () => {
    abrir(voluntaria);
    await screen.findByRole('heading', { name: 'Jubilación anticipada voluntaria' });
    for (const titulo of [/Requisitos de/, /Cómo se ha calculado/]) {
      const resumen = screen
        .getAllByText(titulo)
        .map((e) => e.closest('summary'))
        .find((s) => s !== null);
      expect(resumen, String(titulo)).toBeTruthy();
      expect((resumen!.closest('details') as HTMLDetailsElement).open).toBe(false);
    }
  });

  it('el enlace compartible lleva modalidad y edad; con la ordinaria no', async () => {
    abrir(voluntaria);
    await screen.findByRole('heading', { name: 'Jubilación anticipada voluntaria' });
    expect(urlActual()).toMatch(/mod=av/);
    expect(urlActual()).toMatch(/edad=64-0/);
    cleanup();
    abrir(BASE);
    await screen.findByRole('heading', { name: TEXTOS.resultadoTitulo });
    expect(urlActual()).not.toMatch(/mod=|edad=/);
  });
});

describe('requisitos que no se cumplen', () => {
  it('lo dice siempre a la vista, con el porqué', async () => {
    abrir({ ...voluntaria, edadAnios: '60' });
    const bloque = (
      await screen.findByRole('heading', { name: 'Jubilación anticipada voluntaria' })
    ).closest('section')!;
    expect(within(bloque).getByText(/No se cumple/)).toBeVisible();
    expect(screen.getByText(/no se cumplen los requisitos de/i)).toBeInTheDocument();
  });
});

describe('salvaguarda de la disposición transitoria trigésima cuarta', () => {
  it('con la pensión por encima del límite, una cifra y la línea con la otra interpretación (fase RA5)', async () => {
    abrir({ ...voluntaria, baseMensual: '20000', aplicarMinimos: false });
    await screen.findByRole('heading', { name: 'Jubilación anticipada voluntaria' });
    const linea = document.querySelector<HTMLElement>('.tp-interpretaciones')!;
    expect(linea).toBeVisible();
    expect(linea.querySelectorAll('p')).toHaveLength(1);
    expect(linea.textContent).toMatch(/Se aplica «Suelo de las normas de 2021 con la pensión/);
    expect(linea.textContent).toMatch(/la pensión mensual sería/);
    expect(linea.textContent).not.toMatch(/Lectura [AB]/);
    expect(document.querySelector('.tp-cifra-principal')?.textContent).not.toMatch(/entre/);
  });
});
