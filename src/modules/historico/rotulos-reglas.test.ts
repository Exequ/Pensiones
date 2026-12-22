/** Sitio de los rótulos sobre el trazado (fase UX7): nunca encima de una línea ni unos de otros. */
import { describe, expect, it } from 'vitest';
import { colocarRotulos, estaLibre, recorrerLinea, repartirEnFilas } from './rotulos-reglas';

const caja = (x0: number, x1: number, alto = 18) => ({ x0, x1, alto });
/** Línea horizontal a una altura, de lado a lado. */
const plana = (y: number) =>
  recorrerLinea([
    { x: 0, y },
    { x: 300, y },
  ]);

describe('recorrerLinea', () => {
  it('pasa también entre dato y dato', () => {
    const puntos = recorrerLinea([
      { x: 0, y: 0 },
      { x: 30, y: 40 },
    ]);
    expect(puntos.length).toBeGreaterThan(10);
    // Cada punto está en la recta que une los dos datos y ninguno se separa del anterior.
    for (const [i, p] of puntos.entries()) {
      expect(p.y).toBeCloseTo((p.x * 40) / 30);
      const antes = puntos[i - 1] ?? p;
      expect(Math.hypot(p.x - antes.x, p.y - antes.y)).toBeLessThanOrEqual(3);
    }
  });
  it('en escalones, el valor se mantiene hasta el dato siguiente', () => {
    const puntos = recorrerLinea(
      [
        { x: 0, y: 0 },
        { x: 30, y: 40 },
      ],
      true,
    );
    expect(puntos.every((p) => p.y === 0 || p.x === 30)).toBe(true);
  });
});

describe('repartirEnFilas', () => {
  it('pone en filas distintas solo lo que se cruza', () => {
    expect(repartirEnFilas([caja(0, 50), caja(40, 90), caja(100, 150)])).toEqual([0, 1, 0]);
  });
});

describe('colocarRotulos', () => {
  const colocar = (lineasCon: (r: number) => ReturnType<typeof plana>, cajas = [caja(50, 120)]) =>
    colocarRotulos({ cajas, lineasCon, altoTrazado: 200, techo: 20 });

  it('va abajo si allí no tapa nada', () => {
    expect(colocar(() => plana(100))).toEqual({ reserva: 0, arriba: [178] });
  });
  it('va arriba si abajo hay una línea', () => {
    expect(colocar(() => plana(190))).toEqual({ reserva: 0, arriba: [24] });
  });
  it('si tampoco cabe arriba, el eje deja una franja libre', () => {
    const lineas = (r: number) => [...plana(190), ...plana(30 + r)];
    const { reserva, arriba } = colocar(lineas);
    expect(reserva).toBeGreaterThan(18);
    expect(estaLibre(caja(50, 120), arriba[0]!, lineas(reserva))).toBe(true);
  });
  it('dos rótulos que se cruzan no se pisan', () => {
    const lineas = (r: number) => [...plana(190), ...plana(30 + r)];
    const { arriba } = colocar(lineas, [caja(50, 120), caja(100, 170)]);
    expect(Math.abs(arriba[0]! - arriba[1]!)).toBeGreaterThanOrEqual(18);
  });
  it('sin rótulos no reserva nada', () => {
    expect(colocar(() => plana(190), [])).toEqual({ reserva: 0, arriba: [] });
  });
});
