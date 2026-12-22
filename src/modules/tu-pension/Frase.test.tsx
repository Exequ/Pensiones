/** La página «Calcula tu pensión» en la vista de frase (fase UX6): datos, apartados, ejemplos y resultado. */
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { escribirEnlace } from './enlace';
import TuPension from './Pagina';
import { FORMULARIO_BASE, FORMULARIO_INCAPACIDAD } from './pruebas';
import { TEXTOS } from './textos';
import { TEXTOS_FRASE } from './textos-frase';
import type { FormularioTuPension } from './tipos';

const abrirConEnlace = (f: FormularioTuPension) => {
  window.location.hash = `#/tu-pension${escribirEnlace(f)}`;
  render(<TuPension />);
};
const resumen = () => screen.getByRole('complementary', { name: TEXTOS_FRASE.resumen });
const frase = () => document.querySelector('.frase-interactiva')!;
const boton = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  window.location.hash = '';
});
afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('frase (G2)', () => {
  it('es la vista inicial y se calcula al completarla, sin pulsar nada ni mover el foco', async () => {
    const usuario = userEvent.setup();
    render(<TuPension />);
    expect(resumen()).toHaveTextContent(TEXTOS_FRASE.resultadoPendiente);
    expect(screen.queryByRole('group', { name: 'Sexo' })).toBeNull();
    await usuario.selectOptions(screen.getByLabelText('Mes de nacimiento'), 'noviembre');
    await usuario.type(screen.getByLabelText('Año de nacimiento'), '1961');
    await usuario.selectOptions(screen.getByLabelText('Sexo'), 'hombre');
    await usuario.selectOptions(screen.getByLabelText('Mes de inicio de la cotización'), '11');
    await usuario.type(screen.getByLabelText('Año de inicio de la cotización'), '1986');
    await usuario.clear(screen.getByLabelText('Base mensual de cotización (euros)'));
    await usuario.type(screen.getByLabelText('Base mensual de cotización (euros)'), '2500');
    await usuario.selectOptions(screen.getByLabelText('Mes de jubilación'), '11');
    await usuario.type(screen.getByLabelText('Año de jubilación'), '2026');
    await waitFor(() => {
      expect(resumen()).toHaveTextContent(/2\.721,39/);
    });
    expect(screen.getByLabelText('Año de jubilación')).toHaveFocus();
    expect(screen.queryByRole('alert')).toBeNull();
    // Una sola región viva anuncia la cifra.
    expect(screen.getByText(/Resultado actualizado: 2\.721,39/)).toHaveAttribute('role', 'status');
  });

  it('cambiar de vista conserva los datos, el resultado y el foco en el botón', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace(FORMULARIO_BASE);
    boton(TEXTOS_FRASE.verFormulario).focus();
    await usuario.keyboard('{Enter}');
    expect(boton(TEXTOS_FRASE.verFrase)).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Hombre' })).toBeChecked();
    expect(screen.getByLabelText('Año de nacimiento')).toHaveValue('1961');
    // En el formulario, todos los campos están a la vista.
    for (const etiqueta of [
      'Meses sin cotizar (lagunas)',
      'IPC anual supuesto (%)',
      'Base mensual de cotización (euros)',
    ])
      expect(screen.getByLabelText(etiqueta)).toBeVisible();
    expect(screen.getByRole('group', { name: TEXTOS.tipoCarreraLeyenda })).toBeVisible();
    await usuario.keyboard('{Enter}');
    expect(screen.getByLabelText('Sexo')).toHaveValue('hombre');
    expect(resumen()).toHaveTextContent(/2\.721,39/);
  });

  it('sin datos, el botón enseña los errores, los asocia a cada control y lleva el foco al primero', async () => {
    const usuario = userEvent.setup();
    render(<TuPension />);
    await usuario.click(boton(TEXTOS.calcular));
    const mes = screen.getByLabelText('Mes de nacimiento');
    expect(mes).toHaveAttribute('aria-invalid', 'true');
    expect(mes).toHaveAccessibleDescription('Elige el mes de nacimiento.');
    expect(screen.getByLabelText('Sexo')).toHaveAccessibleDescription(/Indica el sexo/);
    await waitFor(() => {
      expect(mes).toHaveFocus();
    });
    await usuario.selectOptions(mes, '3');
    expect(mes).toHaveAttribute('aria-invalid', 'false');
  });

  it('la frase cambia con el sexo, la modalidad y el régimen', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace(FORMULARIO_BASE);
    expect(screen.queryByLabelText('Número de hijos')).toBeNull();
    await usuario.selectOptions(screen.getByLabelText('Sexo'), 'mujer');
    expect(screen.getByLabelText('Número de hijos')).toHaveValue('0');
    await usuario.selectOptions(screen.getByLabelText('Modalidad'), 'demorada');
    expect(screen.queryByLabelText('Mes de jubilación')).toBeNull();
    expect(screen.getByLabelText('Edad de jubilación: años cumplidos')).toHaveValue('65');
    expect(frase()).toHaveTextContent(/en noviembre de 2026/);
    // Las preguntas de la modalidad van bajo la frase, a la vista.
    expect(screen.getByRole('group', { name: /Cómo cobrar el complemento/ })).toBeVisible();
    await usuario.selectOptions(screen.getByLabelText('Régimen'), 'autonomos');
    const modalidad = screen.getByLabelText<HTMLSelectElement>('Modalidad');
    expect([...modalidad.options].map((o) => o.value)).toEqual([
      'ordinaria',
      'anticipada-voluntaria',
      'demorada',
    ]);
  });

  it('la incapacidad también tiene su frase; la viudedad abre el formulario', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace({
      ...FORMULARIO_INCAPACIDAD,
      origen: 'accidente-trabajo',
      baseReguladora: '2500',
    });
    expect(screen.getByLabelText('Grado de incapacidad')).toHaveValue('total');
    expect(screen.getByLabelText('Base reguladora mensual (€)')).toHaveValue('2500');
    expect(screen.getByText(/usa la que escribes aquí, sin comprobarla/)).toBeVisible();
    expect(resumen()).toHaveTextContent(/1\.375,00/);
    await usuario.click(screen.getByRole('radio', { name: 'Viudedad' }));
    expect(screen.queryByRole('button', { name: TEXTOS_FRASE.verFormulario })).toBeNull();
    expect(screen.getByRole('group', { name: 'Vínculo con la persona fallecida' })).toBeVisible();
  });
});

describe('lo poco frecuente, plegado (G3)', () => {
  it('cada botón abre su apartado, uno cada vez, y la frase recoge los meses sin cotizar', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace(FORMULARIO_BASE);
    const lagunas = boton(TEXTOS_FRASE.lagunas);
    expect(lagunas).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByLabelText('Meses sin cotizar (lagunas)')).not.toBeVisible();
    await usuario.click(lagunas);
    expect(lagunas).toHaveAttribute('aria-expanded', 'true');
    const campo = screen.getByLabelText('Meses sin cotizar (lagunas)');
    expect(campo).toBeVisible();
    await usuario.clear(campo);
    await usuario.type(campo, '18');
    expect(frase()).toHaveTextContent(/y con 1 año y 6 meses sin cotizar/);
    await usuario.click(boton(TEXTOS_FRASE.opciones));
    expect(campo).not.toBeVisible();
    expect(screen.getByLabelText('IPC anual supuesto (%)')).toBeVisible();
  });

  it('con un error en un apartado plegado, lo abre y lleva el foco al campo', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace(FORMULARIO_BASE);
    await usuario.click(boton(TEXTOS_FRASE.opciones));
    const ipc = screen.getByLabelText('IPC anual supuesto (%)');
    await usuario.clear(ipc);
    await usuario.type(ipc, 'dos');
    await usuario.click(boton(TEXTOS_FRASE.opciones));
    await usuario.click(boton(TEXTOS.calcular));
    expect(ipc).toBeVisible();
    await waitFor(() => {
      expect(ipc).toHaveFocus();
    });
  });

  it('con la carrera por tramos, la frase dice lo cotizado y deja de pedir inicio y base', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace(FORMULARIO_BASE);
    await usuario.click(boton(TEXTOS_FRASE.tramos));
    await usuario.click(screen.getByRole('radio', { name: TEXTOS.carreraTramos }));
    expect(frase()).toHaveTextContent(/Mi carrera va por tramos, con 40 años cotizados/);
    expect(screen.queryByLabelText('Base mensual de cotización (euros)')).toBeNull();
    expect(screen.getByLabelText('Tramo 1, Desde: año')).toHaveValue('1986');
  });
});

describe('ejemplos (G4) y línea de vida (G6)', () => {
  it('al pulsar un ejemplo se rellenan los datos y se calcula al momento', async () => {
    const usuario = userEvent.setup();
    render(<TuPension />);
    await usuario.click(screen.getByRole('button', { name: /Jubilación demorada/ }));
    expect(screen.getByLabelText('Año de nacimiento')).toHaveValue('1964');
    expect(screen.getByLabelText('Modalidad')).toHaveValue('demorada');
    expect(resumen()).toHaveTextContent(/3\.113,30/);
    expect(screen.getByRole('button', { name: /Jubilación demorada/ })).toHaveFocus();
    expect(
      screen.getByText('Naces en enero de 1964, empiezas a cotizar en enero de 1986', {
        exact: false,
      }),
    ).toHaveTextContent(/cotizas 45 años y te jubilas en enero de 2031\.$/);
  });

  it('los ejemplos son de jubilación: no salen en las demás prestaciones', async () => {
    const usuario = userEvent.setup();
    render(<TuPension />);
    await usuario.click(screen.getByRole('radio', { name: 'Incapacidad permanente' }));
    expect(screen.queryByRole('heading', { name: TEXTOS_FRASE.ejemplosTitulo })).toBeNull();
  });
});

describe('resultado siempre a la vista (G1 y J5)', () => {
  it('cambia al tocar los datos; con un dato a medias avisa de que es el anterior', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace(FORMULARIO_BASE);
    const base = screen.getByLabelText('Base mensual de cotización (euros)');
    await usuario.clear(base);
    expect(await within(resumen()).findByText(TEXTOS_FRASE.resultadoAnterior)).toBeVisible();
    expect(resumen()).toHaveTextContent(/2\.721,39/);
    await usuario.type(base, '2000');
    await waitFor(() => {
      expect(resumen()).not.toHaveTextContent(/2\.721,39/);
    });
    expect(screen.queryByText(TEXTOS_FRASE.resultadoAnterior)).toBeNull();
    const principal = document.querySelector('.tp-cifra-principal dd')!.textContent;
    expect(resumen()).toHaveTextContent(principal.replace(/\u00a0/g, ' '));
  });

  it('«Ver el resultado completo» lleva el foco al resultado', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace(FORMULARIO_BASE);
    await usuario.click(boton(TEXTOS_FRASE.verCompleto));
    expect(screen.getByRole('heading', { name: TEXTOS.resultadoTitulo })).toHaveFocus();
  });

  it('al pasar a una prestación con datos por elegir, el resultado anterior desaparece', async () => {
    const usuario = userEvent.setup();
    abrirConEnlace(FORMULARIO_BASE);
    await usuario.click(screen.getByRole('radio', { name: 'Incapacidad permanente' }));
    expect(await screen.findByText(TEXTOS_FRASE.resultadoPendiente)).toBeVisible();
    expect(screen.queryByRole('heading', { name: TEXTOS.resultadoTitulo })).toBeNull();
  });
});
