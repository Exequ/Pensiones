/**
 * Desplegables de apoyo (fase RT): cerrados por defecto, con nombre accesible (el `summary`), el
 * contenido en el DOM aunque esté plegado, las definiciones sueltas plegadas solas (y no dentro de
 * otro desplegable) y un enlace con ancla a contenido plegado que abre el desplegable.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Collapsible } from './Collapsible';
import { Definition } from './Definition';
import { HowToRead } from './HowToRead';
import { InternalLink } from './InternalLink';
import { abrirPlegablesQueContienen } from './anclas';
import { SELECTOR_PLEGABLE } from './plegable';

describe('Collapsible', () => {
  it('está cerrado por defecto, con el título como nombre y el contenido en el DOM', () => {
    const { container } = render(
      <Collapsible titulo="Definiciones y límites">
        <p>Texto plegado</p>
      </Collapsible>,
    );
    const detalles = container.querySelector<HTMLDetailsElement>(SELECTOR_PLEGABLE);
    expect(detalles).not.toBeNull();
    expect(detalles!.open).toBe(false);
    const resumen = detalles!.querySelector('summary');
    expect(resumen).toHaveTextContent('Definiciones y límites');
    expect(screen.getByText('Texto plegado')).toBeInTheDocument();
  });

  // jsdom no implementa la activación de `summary` con el teclado: la prueba con Intro y Espacio está
  // en Playwright (`e2e/plegables-rt.spec.ts`); aquí, el foco y la apertura con clic.
  it('el título recibe el foco con el tabulador y abre y cierra el desplegable', async () => {
    const usuario = userEvent.setup();
    const { container } = render(
      <Collapsible titulo="Qué normas lo regulan" tipo="normas">
        <p>Detalle</p>
      </Collapsible>,
    );
    const detalles = container.querySelector<HTMLDetailsElement>('details')!;
    const resumen = detalles.querySelector('summary')!;
    await usuario.tab();
    expect(resumen).toHaveFocus();
    await usuario.click(resumen);
    expect(detalles.open).toBe(true);
    await usuario.click(resumen);
    expect(detalles.open).toBe(false);
  });

  it('«Cómo leerlo» es un desplegable cerrado', () => {
    const { container } = render(
      <HowToRead>
        <p>Qué mide</p>
      </HowToRead>,
    );
    const d = container.querySelector<HTMLDetailsElement>('details.como-leerlo')!;
    expect(d.open).toBe(false);
    expect(d.querySelector('summary')).toHaveTextContent('Cómo leerlo');
  });

  it('una definición suelta se pliega sola y dentro de un desplegable no abre otro', () => {
    const suelta = render(<Definition termino="Déficit">Texto</Definition>);
    expect(suelta.container.querySelector('summary')).toHaveTextContent('Definición: Déficit');
    suelta.unmount();
    const dentro = render(
      <Collapsible titulo="Definiciones">
        <Definition termino="Déficit">Texto</Definition>
      </Collapsible>,
    );
    expect(dentro.container.querySelectorAll('details')).toHaveLength(1);
  });
});

describe('enlaces a contenido plegado', () => {
  it('abrirPlegablesQueContienen abre todos los desplegables que contienen el destino', () => {
    const { container } = render(
      <Collapsible titulo="Fuera">
        <Collapsible titulo="Dentro">
          <h4 id="destino">Destino</h4>
        </Collapsible>
      </Collapsible>,
    );
    expect(abrirPlegablesQueContienen(container.querySelector('#destino')!)).toBe(2);
    for (const d of container.querySelectorAll('details')) expect(d.open).toBe(true);
  });

  it('un enlace con ancla a un encabezado plegado abre su desplegable', () => {
    const { container } = render(
      <MemoryRouter>
        <InternalLink destino="def-plegada">Ir a la definición</InternalLink>
        <Collapsible titulo="Definiciones y límites">
          <h4 id="def-plegada">Definición plegada</h4>
        </Collapsible>
      </MemoryRouter>,
    );
    const detalles = container.querySelector<HTMLDetailsElement>('details')!;
    expect(detalles.open).toBe(false);
    fireEvent.click(screen.getByRole('link', { name: 'Ir a la definición' }));
    expect(detalles.open).toBe(true);
    expect(container.querySelector('#def-plegada')).toHaveFocus();
  });
});
