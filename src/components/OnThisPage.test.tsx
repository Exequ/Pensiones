/**
 * Índice «En esta página» (fase R3): enlaces que mueven el desplazamiento y el foco al encabezado sin
 * cambiar la ruta ni el query del hash. Fase UX7: línea de paradas, barra fija con el botón «Índice» y
 * botón que abre todos los desplegables.
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apartadoVisible, irAEncabezado, type EntradaIndice } from './anclas';
import { OnThisPage } from './OnThisPage';

const ENTRADAS: readonly EntradaIndice[] = [
  { destino: 'a-titulo', titulo: 'Primer apartado', resumen: 'Qué cuenta el primero.' },
  { destino: 'b-titulo', titulo: 'Segundo apartado' },
  { destino: 'c-titulo', titulo: 'Tercer apartado' },
];

function Ruta() {
  const { pathname, search, hash } = useLocation();
  return <p data-testid="ruta">{`${pathname}${search}${hash}`}</p>;
}

function pintar(
  ruta = '/tu-pension?v=1&p=inc',
  props: Omit<ComponentProps<typeof OnThisPage>, 'entradas'> = {},
) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <article>
        <OnThisPage entradas={ENTRADAS} {...props} />
        {ENTRADAS.map((e) => (
          <section key={e.destino}>
            <h2 id={e.destino} tabIndex={-1}>
              {e.titulo}
            </h2>
            <details>
              <summary>{`Detalle de ${e.titulo}`}</summary>
            </details>
          </section>
        ))}
      </article>
      <Ruta />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('OnThisPage', () => {
  it('es una navegación «En esta página» con una entrada por encabezado, con el mismo texto', () => {
    pintar();
    const nav = screen.getByRole('navigation', { name: 'En esta página' });
    const enlaces = within(nav).getAllByRole('link');
    expect(enlaces.map((a) => a.textContent)).toEqual(ENTRADAS.map((e) => e.titulo));
    for (const [i, a] of enlaces.entries()) {
      const destino = document.getElementById(ENTRADAS[i]!.destino);
      expect(destino?.textContent).toBe(a.textContent);
    }
    expect(nav.querySelector('ol')).not.toBeNull();
    expect(nav).toHaveTextContent('Qué cuenta el primero.');
  });

  it('el clic mueve el foco y el desplazamiento al encabezado sin cambiar la ruta ni el query', async () => {
    const usuario = userEvent.setup();
    const desplazar = vi.fn();
    Element.prototype.scrollIntoView = desplazar;
    pintar('/tu-pension?v=1&p=inc');
    const antes = screen.getByTestId('ruta').textContent;
    await usuario.click(screen.getByRole('link', { name: 'Segundo apartado' }));
    expect(document.activeElement?.id).toBe('b-titulo');
    expect(desplazar).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('ruta').textContent).toBe(antes);
    expect(antes).toBe('/tu-pension?v=1&p=inc');
  });

  it('con Intro desde el teclado hace lo mismo', async () => {
    const usuario = userEvent.setup();
    Element.prototype.scrollIntoView = vi.fn();
    pintar();
    screen.getByRole('link', { name: 'Tercer apartado' }).focus();
    await usuario.keyboard('{Enter}');
    expect(document.activeElement?.id).toBe('c-titulo');
  });

  it('el href de cada enlace es la propia página con su query, no un «#id» que cambiaría de ruta', () => {
    pintar('/hucha?v=1&p=viu');
    for (const a of screen.getAllByRole('link'))
      expect(a.getAttribute('href')).toBe('/hucha?v=1&p=viu');
  });

  it('la barra «Índice» abre y cierra la lista completa; Escape devuelve el foco al botón', async () => {
    const usuario = userEvent.setup();
    Element.prototype.scrollIntoView = vi.fn();
    pintar('/', {
      parte: 'Jubilación',
      otras: { titulo: 'Otros apartados', entradas: [{ destino: 'x', titulo: 'Viudedad' }] },
    });
    const barra = screen.getByRole('navigation', { name: 'Índice: En esta página' });
    expect(barra).toHaveTextContent('Jubilación');
    const boton = within(barra).getByRole('button', { name: 'Índice' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    const panel = document.getElementById(boton.getAttribute('aria-controls') ?? '');
    expect(panel).toHaveAttribute('hidden');
    await usuario.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(barra)
        .getAllByRole('link')
        .map((e) => e.textContent),
    ).toEqual([...ENTRADAS.map((e) => e.titulo), 'Viudedad']);
    await usuario.keyboard('{Escape}');
    expect(panel).toHaveAttribute('hidden');
    expect(boton).toHaveFocus();
    // Al ir a un apartado, la lista se cierra y el foco queda en él.
    await usuario.click(boton);
    await usuario.click(within(barra).getByRole('link', { name: 'Tercer apartado' }));
    expect(panel).toHaveAttribute('hidden');
    expect(document.activeElement?.id).toBe('c-titulo');
  });

  it('los puntos de la barra son un atajo de ratón: fuera del tabulador y del lector', () => {
    pintar();
    const puntos = [...document.querySelectorAll('.indice-barra-parada')];
    expect(puntos).toHaveLength(ENTRADAS.length);
    for (const p of puntos) {
      expect(p).toHaveAttribute('tabindex', '-1');
      expect(p.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it('admite otro nombre', () => {
    pintar('/', { titulo: 'Afirmaciones' });
    expect(screen.getByRole('navigation', { name: 'Afirmaciones' })).toBeInTheDocument();
  });

  it('«Abrir todos» abre todos los desplegables, también los que llegan después, y los cierra', async () => {
    const usuario = userEvent.setup();
    const { container } = pintar();
    const estados = () => [...container.querySelectorAll('details')].map((d) => d.open);
    await usuario.click(screen.getByRole('button', { name: 'Abrir todos los desplegables' }));
    expect(estados()).toEqual([true, true, true]);
    container.querySelector('article')!.append(document.createElement('details'));
    await waitFor(() => {
      expect(estados()).toEqual([true, true, true, true]);
    });
    await usuario.click(screen.getByRole('button', { name: 'Cerrar todos los desplegables' }));
    expect(estados()).toEqual([false, false, false, false]);
  });

  it('marca el apartado que se está leyendo con aria-current="location"', () => {
    const posiciones: Record<string, number> = {
      'a-titulo': -400,
      'b-titulo': 40,
      'c-titulo': 700,
    };
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return { top: posiciones[this.id] ?? 0 } as DOMRect;
    });
    pintar();
    expect(screen.getByRole('link', { name: 'Segundo apartado' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    expect(screen.getByRole('link', { name: 'Primer apartado' })).not.toHaveAttribute(
      'aria-current',
    );
  });
});

describe('apartadoVisible', () => {
  it('devuelve el último encabezado que ha pasado el umbral, o null', () => {
    expect(apartadoVisible([500, 900], 160)).toBeNull();
    expect(apartadoVisible([-50, 120, 600], 160)).toBe(1);
    expect(apartadoVisible([-900, -400, -10], 160)).toBe(2);
    expect(apartadoVisible([null, 100, null], 160)).toBe(1);
  });
});

describe('irAEncabezado', () => {
  it('respeta prefers-reduced-motion: desplazamiento inmediato o suave', () => {
    document.body.innerHTML = '<h2 id="x">X</h2>';
    const desplazar = vi.fn();
    Element.prototype.scrollIntoView = desplazar;
    const coincide = (matches: boolean) =>
      vi.fn().mockReturnValue({ matches }) as unknown as typeof window.matchMedia;
    window.matchMedia = coincide(true);
    expect(irAEncabezado('x')).toBe(true);
    expect(desplazar).toHaveBeenLastCalledWith({ behavior: 'instant', block: 'start' });
    window.matchMedia = coincide(false);
    irAEncabezado('x');
    expect(desplazar).toHaveBeenLastCalledWith({ behavior: 'smooth', block: 'start' });
    // El destino recibe el foco aunque no tuviera tabindex.
    expect(document.getElementById('x')).toHaveAttribute('tabindex', '-1');
    expect(document.activeElement?.id).toBe('x');
    expect(irAEncabezado('no-existe')).toBe(false);
  });
});
