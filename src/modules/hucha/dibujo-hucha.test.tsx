import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nivelesRespectoAlMaximo } from '../../engine/fondo-reserva';
import { formatearNumero, formatearPorcentaje } from '../../engine/formato';
import { expectFuente } from '../../test/fuentes';
import { datosHucha } from '../historico/datos-hucha';
import { DibujoHucha } from './DibujoHucha';

const d = datosHucha();
const { maximo, niveles } = nivelesRespectoAlMaximo(d.valor.puntos);
const porcentaje = (f: number) => formatearPorcentaje(f, { decimales: 0 });
const entero = (v: number) => formatearNumero(v, { decimales: 0 });

function pintar() {
  return render(<DibujoHucha valor={d.valor.puntos} fuente={d.valor.dato} />);
}

const figura = () => screen.getByRole('figure', { name: /respecto a su máximo/ });
const deslizador = () => screen.getByRole('slider', { name: /Año del dibujo/ });

describe('dibujo de la «hucha»', () => {
  const animar = vi.fn();
  const reducido = (valor: boolean) =>
    vi.stubGlobal('matchMedia', () => ({ matches: valor }) as MediaQueryList);

  afterEach(() => {
    animar.mockReset();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(Element.prototype, 'animate');
  });

  it('empieza en el último año, con su parte del máximo y las dos cifras en euros corrientes', () => {
    const { container } = pintar();
    const ultimo = niveles[niveles.length - 1];
    if (!ultimo) throw new Error('sin datos');
    expect(container.textContent).toContain(porcentaje(ultimo.fraccion));
    expect(container.textContent).toContain(`${entero(ultimo.valor)} millones de euros corrientes`);
    expect(container.textContent).toContain(
      `Máximo, al cierre de ${String(maximo.anio)}: ${entero(maximo.valor)} millones de euros corrientes`,
    );
    expectFuente(figura(), 'respecto a su máximo');
  });

  it('cambia con el año elegido y la tabla tiene una fila por año', () => {
    pintar();
    const indice = niveles.findIndex((n) => n.anio === maximo.anio);
    fireEvent.change(deslizador(), { target: { value: String(indice) } });
    expect(deslizador()).toHaveAttribute(
      'aria-valuetext',
      `${String(maximo.anio)}: ${porcentaje(1)} del máximo`,
    );
    expect(figura().querySelector('.hucha-dibujo-cifra')?.textContent).toBe(porcentaje(1));
    const filas = within(figura())
      .getByRole('table', { hidden: true })
      .querySelectorAll('tbody tr');
    expect(filas).toHaveLength(niveles.length);
  });

  it.each([
    ['anima el nivel si no se pide movimiento reducido', false, 1],
    ['no anima con movimiento reducido', true, 0],
  ])('%s', (_, movimientoReducido, veces) => {
    reducido(movimientoReducido);
    Object.defineProperty(Element.prototype, 'animate', { value: animar, configurable: true });
    pintar();
    expect(animar).not.toHaveBeenCalled();
    fireEvent.change(deslizador(), { target: { value: '0' } });
    expect(animar).toHaveBeenCalledTimes(veces);
  });
});
