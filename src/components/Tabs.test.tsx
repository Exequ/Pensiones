/**
 * Pestañas de una página larga (fase UX7): teclado, dirección, y paneles que no se ven pero siguen en
 * la página para la búsqueda del navegador y los enlaces a sus apartados.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCallback } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InternalLink } from './InternalLink';
import { TabPanel, Tabs } from './Tabs';
import { usePestanaEnUrl } from './usePestanaEnUrl';

const VALORES = ['a', 'b', 'c'] as const;
type Valor = (typeof VALORES)[number];
const OPCIONES = VALORES.map((valor) => ({ valor, etiqueta: `Parte ${valor}` }));

function Panel({
  valor,
  pestana,
  mostrar,
}: {
  readonly valor: Valor;
  readonly pestana: Valor;
  readonly mostrar: (v: Valor) => void;
}) {
  const alMostrar = useCallback(() => {
    mostrar(valor);
  }, [mostrar, valor]);
  return (
    <TabPanel prefijo="x" valor={valor} activo={valor === pestana} onMostrar={alMostrar}>
      <h2 id={`titulo-${valor}`} tabIndex={-1}>{`Título ${valor}`}</h2>
    </TabPanel>
  );
}

function Pagina() {
  const { pestana, elegir, mostrar } = usePestanaEnUrl(VALORES);
  const { search } = useLocation();
  return (
    <>
      <p data-testid="query">{search}</p>
      <InternalLink destino="titulo-c">Ir a c</InternalLink>
      <Tabs etiqueta="Partes" opciones={OPCIONES} valor={pestana} onCambio={elegir} prefijo="x" />
      {VALORES.map((v) => (
        <Panel key={v} valor={v} pestana={pestana} mostrar={mostrar} />
      ))}
    </>
  );
}

const pintar = (ruta = '/p') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Pagina />
    </MemoryRouter>,
  );
const panel = (v: Valor) => document.getElementById(`x-panel-${v}`)!;
const elegida = () =>
  screen.getAllByRole('tab').find((t) => t.getAttribute('aria-selected') === 'true')?.textContent;

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe('pestañas en un navegador que busca en lo oculto', () => {
  beforeEach(() => {
    Object.defineProperty(document.documentElement, 'onbeforematch', {
      value: null,
      configurable: true,
    });
  });
  afterEach(() => {
    delete (document.documentElement as { onbeforematch?: unknown }).onbeforematch;
  });

  it('los paneles que no se ven siguen en la página, con hidden="until-found"', () => {
    pintar();
    expect(panel('a')).not.toHaveAttribute('hidden');
    expect(panel('b')).toHaveAttribute('hidden', 'until-found');
    expect(panel('b')).toHaveTextContent('Título b');
    expect(panel('b')).toHaveAttribute('aria-labelledby', 'x-pestana-b');
  });

  it('flechas, Inicio y Fin cambian de pestaña; solo la elegida está en el tabulador', async () => {
    const usuario = userEvent.setup();
    pintar();
    screen.getByRole('tab', { name: 'Parte a' }).focus();
    await usuario.keyboard('{ArrowRight}');
    expect(elegida()).toBe('Parte b');
    expect(screen.getByRole('tab', { name: 'Parte b' })).toHaveFocus();
    await usuario.keyboard('{End}');
    expect(elegida()).toBe('Parte c');
    await usuario.keyboard('{ArrowRight}');
    expect(elegida()).toBe('Parte a');
    await usuario.keyboard('{End}{Home}');
    expect(elegida()).toBe('Parte a');
    expect(screen.getAllByRole('tab').map((t) => t.tabIndex)).toEqual([0, -1, -1]);
  });

  it('la pestaña va en la dirección, sin escribir la primera y sin perder el resto', () => {
    pintar('/p?anio=x&pestana=b');
    expect(elegida()).toBe('Parte b');
    fireEvent.click(screen.getByRole('tab', { name: 'Parte c' }));
    expect(screen.getByTestId('query')).toHaveTextContent('?anio=x&pestana=c');
    fireEvent.click(screen.getByRole('tab', { name: 'Parte a' }));
    expect(screen.getByTestId('query')).toHaveTextContent('?anio=x');
  });

  it('un valor desconocido en la dirección lleva a la primera', () => {
    pintar('/p?pestana=zz');
    expect(elegida()).toBe('Parte a');
  });

  it('un enlace a un apartado de otra pestaña la abre y lleva el foco a él', () => {
    pintar();
    fireEvent.click(screen.getByRole('link', { name: 'Ir a c' }));
    expect(elegida()).toBe('Parte c');
    expect(panel('c')).not.toHaveAttribute('hidden');
    expect(panel('a')).toHaveAttribute('hidden', 'until-found');
    expect(document.activeElement?.id).toBe('titulo-c');
  });

  it('lo que encuentra la búsqueda del navegador abre su pestaña', () => {
    pintar();
    act(() => {
      panel('b').dispatchEvent(new Event('beforematch', { bubbles: true }));
    });
    expect(elegida()).toBe('Parte b');
    expect(panel('b')).not.toHaveAttribute('hidden');
  });
});

describe('pestañas en un navegador que no busca en lo oculto', () => {
  // jsdom declara el evento en un prototipo de los elementos: se quita durante la prueba.
  let declarante: object | null = document.documentElement;
  while (declarante !== null && !Object.hasOwn(declarante, 'onbeforematch'))
    declarante = Object.getPrototypeOf(declarante) as object | null;
  const original = declarante && Object.getOwnPropertyDescriptor(declarante, 'onbeforematch');
  beforeEach(() => {
    if (declarante) Reflect.deleteProperty(declarante, 'onbeforematch');
  });
  afterEach(() => {
    if (declarante && original) Object.defineProperty(declarante, 'onbeforematch', original);
  });

  it('se ven todos los paneles y la pestaña lleva al suyo', () => {
    const ir = vi.fn();
    Element.prototype.scrollIntoView = ir;
    pintar();
    for (const v of VALORES) expect(panel(v)).not.toHaveAttribute('hidden');
    fireEvent.click(screen.getByRole('tab', { name: 'Parte b' }));
    expect(ir.mock.contexts).toContain(panel('b'));
  });
});
