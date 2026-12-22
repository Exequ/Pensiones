import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { escribirEnlace } from './enlace';
import { FORMULARIO_BASE } from './pruebas';
import { abrirFormulario, copiarEnlace } from './pruebas-pagina';
import { TEXTOS } from './textos';
import { TEXTOS_FRASE } from './textos-frase';

async function rellenar(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.selectOptions(screen.getByLabelText('Mes de nacimiento'), '11');
  await usuario.type(screen.getByLabelText('Año de nacimiento'), '1961');
  await usuario.click(screen.getByRole('radio', { name: 'Hombre' }));
  await usuario.selectOptions(screen.getByLabelText('Mes de jubilación'), '11');
  await usuario.type(screen.getByLabelText('Año de jubilación'), '2026');
  await usuario.selectOptions(screen.getByLabelText('Mes de inicio de la cotización'), '11');
  await usuario.type(screen.getByLabelText('Año de inicio de la cotización'), '1986');
  const base = screen.getByLabelText('Base mensual de cotización (euros)');
  await usuario.clear(base);
  await usuario.type(base, '2500');
}

const INTERPOLACION = 'Índice de precios de cada mes';

beforeEach(() => {
  window.location.hash = '';
});
afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('sin selector de lecturas (fase RV3)', () => {
  it('la página no ofrece ningún control de lecturas ni etiquetas de estado', async () => {
    const usuario = userEvent.setup();
    abrirFormulario();
    await rellenar(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Calcular mi pensión' }));
    await screen.findByRole('heading', { name: 'Tu pensión estimada' });
    expect(screen.queryByRole('heading', { name: 'Supuestos y lecturas' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Restablecer lecturas' })).toBeNull();
    expect(screen.queryAllByRole('group', { name: /Cómo se lee/ })).toHaveLength(0);
    const texto = document.body.textContent;
    expect(texto).not.toMatch(/Estado: (Decidida|Provisional|Pendiente)/);
    expect(texto).not.toMatch(/Has cambiado una lectura|lecturas por defecto/);
  });
});

describe('enlace compartible', () => {
  it('el botón de compartir avisa de que el enlace lleva los datos, sin enseñar la dirección', async () => {
    const usuario = userEvent.setup();
    abrirFormulario();
    await rellenar(usuario);
    expect(screen.queryByLabelText(TEXTOS.enlaceCampo)).toBeNull();
    const boton = screen.getByRole('button', { name: TEXTOS.enlaceCopiar });
    expect(boton).toHaveTextContent(/con mis datos/);
    expect(boton).toHaveAccessibleDescription(TEXTOS.enlacePrivacidad);
    expect(screen.getByText(TEXTOS.enlacePrivacidad)).toBeVisible();
  });

  it('el botón copia el enlace y lo confirma, con el aviso, en una región viva', async () => {
    const usuario = userEvent.setup();
    abrirFormulario();
    await rellenar(usuario);
    expect(await copiarEnlace(usuario)).toMatch(/#\/tu-pension\?v=1&nac=1961-11&jub=2026-11/);
    const estado = screen.getByText(TEXTOS.enlaceCopiado);
    expect(estado).toHaveAttribute('role', 'status');
    expect(estado).toHaveTextContent(/lleva los datos/i);
    // Al cambiar los datos, el aviso de copia deja de valer.
    await usuario.type(screen.getByLabelText('Año de nacimiento'), '{Backspace}2');
    expect(screen.queryByText(TEXTOS.enlaceCopiado)).toBeNull();
  });

  it('si el portapapeles falla, lo dice y enseña el enlace seleccionado', async () => {
    const usuario = userEvent.setup();
    abrirFormulario();
    const original = Object.getOwnPropertyDescriptor(navigator.clipboard, 'writeText');
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: () => Promise.reject(new Error('sin permiso')),
    });
    await usuario.click(screen.getByRole('button', { name: TEXTOS.enlaceCopiar }));
    expect(await screen.findByText(TEXTOS.enlaceNoCopiado)).toBeInTheDocument();
    const campo = screen.getByLabelText<HTMLTextAreaElement>(TEXTOS.enlaceCampo);
    expect(campo).toHaveAttribute('readonly');
    expect(campo.value).toMatch(/#\/tu-pension\?v=1/);
    await waitFor(() => {
      expect(campo).toHaveFocus();
    });
    if (original) Object.defineProperty(navigator.clipboard, 'writeText', original);
  });

  it('al abrir un enlace válido, el formulario se rellena y se calcula', async () => {
    window.location.hash = `#/tu-pension${escribirEnlace({ ...FORMULARIO_BASE, lecturas: {} })}`;
    abrirFormulario();
    expect(screen.getByLabelText('Año de nacimiento')).toHaveValue('1961');
    expect(screen.getByLabelText('Base mensual de cotización (euros)')).toHaveValue('2500');
    expect(await screen.findByRole('heading', { name: 'Tu pensión estimada' })).toBeInTheDocument();
    expect(screen.getAllByText(/2\.721,39/).length).toBeGreaterThan(0);
    expect(screen.queryByText(TEXTOS.enlaceAvisoTitulo)).toBeNull();
  });

  it('un enlace antiguo con lecturas alternativas se acepta: se calcula con ellas y se conservan al compartir', async () => {
    const usuario = userEvent.setup();
    const lecturas = { 'jubilacion.interpolacionIPC': 'escalon-anual' };
    window.location.hash = `#/tu-pension${escribirEnlace({ ...FORMULARIO_BASE, lecturas })}`;
    abrirFormulario();
    await screen.findByRole('heading', { name: 'Tu pensión estimada' });
    expect(screen.queryByRole('group', { name: `Cómo se lee: ${INTERPOLACION}` })).toBeNull();
    expect(screen.queryByText(TEXTOS.enlaceAvisoTitulo)).toBeNull();
    expect(await copiarEnlace(usuario)).toContain('lec=jubilacion.interpolacionIPC:escalon-anual');
  });

  it('enlace inválido: la página carga con los valores por defecto y avisa de qué se ignoró', () => {
    window.location.hash = '#/tu-pension?v=1&nac=1961-13&lec=jubilacion.noExiste:x&base=abc';
    abrirFormulario();
    const aviso = screen.getByRole('heading', { name: TEXTOS.enlaceAvisoTitulo }).closest('aside')!;
    expect(within(aviso).getAllByRole('listitem')).toHaveLength(3);
    expect(aviso).toHaveTextContent(/fecha de nacimiento/);
    expect(aviso).toHaveTextContent(/jubilacion\.noExiste.*no existe en el registro/);
    expect(aviso).toHaveTextContent(/base mensual/);
    // Valores por defecto en lo ignorado y sin resultado (faltan fechas).
    expect(screen.getByLabelText('Año de nacimiento')).toHaveValue('');
    expect(screen.getByLabelText('Base mensual de cotización (euros)')).toHaveValue('2286,22');
    expect(screen.queryByRole('heading', { name: 'Tu pensión estimada' })).toBeNull();
    expect(screen.getByText(TEXTOS_FRASE.resultadoPendiente)).toBeInTheDocument();
  });

  it('pegar otro enlace en la misma pestaña lo aplica sin recargar', async () => {
    abrirFormulario();
    expect(screen.getByLabelText('Año de nacimiento')).toHaveValue('');
    act(() => {
      window.location.hash = `#/tu-pension${escribirEnlace({ ...FORMULARIO_BASE, lecturas: {} })}`;
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(await screen.findByRole('heading', { name: 'Tu pensión estimada' })).toBeInTheDocument();
    expect(screen.getByLabelText('Año de nacimiento')).toHaveValue('1961');
  });

  it('versión desconocida: se ignora el enlace entero y se avisa', () => {
    window.location.hash = '#/tu-pension?v=9&nac=1961-11&jub=2026-11';
    abrirFormulario();
    expect(screen.getByRole('heading', { name: TEXTOS.enlaceAvisoTitulo })).toBeInTheDocument();
    expect(screen.getByText(/versión del formato que esta página no conoce/)).toBeInTheDocument();
    expect(screen.getByLabelText('Año de nacimiento')).toHaveValue('');
    expect(screen.queryByRole('heading', { name: 'Tu pensión estimada' })).toBeNull();
  });
});
