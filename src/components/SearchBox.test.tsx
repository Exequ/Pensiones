import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Header } from './Header';

function Destino() {
  const { pathname, state } = useLocation() as { pathname: string; state: unknown };
  return <p data-testid="destino">{`${pathname} ${JSON.stringify(state)}`}</p>;
}

function pintar() {
  render(
    <MemoryRouter>
      <Header />
      <Destino />
      <button type="button">Fuera</button>
    </MemoryRouter>,
  );
  return userEvent.setup();
}
const lupa = () => screen.getByRole('button', { name: 'Buscar' });
const campo = () => screen.getByRole('searchbox', { name: /Busca en páginas/ });

describe('buscador de la cabecera', () => {
  it('se abre con el foco en el campo; Esc lo cierra y devuelve el foco a la lupa', async () => {
    const usuario = pintar();
    expect(screen.queryByRole('search')).toBeNull();
    await usuario.click(lupa());
    expect(lupa()).toHaveAttribute('aria-expanded', 'true');
    expect(campo()).toHaveFocus();
    await usuario.keyboard('{Escape}');
    expect(screen.queryByRole('search')).toBeNull();
    expect(lupa()).toHaveFocus();
  });

  it('las flechas recorren los resultados e Intro abre el primero', async () => {
    const usuario = pintar();
    await usuario.click(lupa());
    await usuario.type(campo(), 'viudedad');
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Resultados: 4');
    });
    const enlaces = [...document.querySelectorAll('.buscador-resultados a')];
    await usuario.keyboard('{ArrowDown}');
    expect(enlaces[0]).toHaveFocus();
    await usuario.keyboard('{ArrowDown}{ArrowUp}{ArrowUp}');
    expect(campo()).toHaveFocus();
    await usuario.keyboard('{Enter}');
    expect(screen.getByTestId('destino')).toHaveTextContent(
      '/tipos-de-pension {"busqueda":{"destino":"ficha-viudedad-titulo"}}',
    );
    expect(screen.queryByRole('search')).toBeNull();
  });

  it('dice cuándo no hay nada y se cierra al pulsar fuera', async () => {
    const usuario = pintar();
    await usuario.click(lupa());
    await usuario.type(campo(), 'zzz');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Nada con «zzz». Prueba con otra palabra.',
    );
    await usuario.click(screen.getByRole('button', { name: 'Fuera' }));
    expect(screen.queryByRole('search')).toBeNull();
  });
});
