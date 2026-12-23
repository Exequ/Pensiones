import { describe, expect, it } from 'vitest';
import { ladoProporcional } from './escala';

describe('ladoProporcional', () => {
  it('el área es proporcional al valor', () => {
    const mayor = ladoProporcional(400, 400, 80);
    const cuarto = ladoProporcional(100, 400, 80);
    expect(mayor).toBe(80);
    expect((cuarto * cuarto) / (mayor * mayor)).toBeCloseTo(100 / 400);
  });

  it('sin valor o sin máximo, el lado es cero', () => {
    expect(ladoProporcional(0, 400, 80)).toBe(0);
    expect(ladoProporcional(10, 0, 80)).toBe(0);
  });
});
