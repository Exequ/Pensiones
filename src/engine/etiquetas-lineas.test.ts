import { describe, expect, it } from 'vitest';
import { apilarBloques, etiquetasAlLado, partirEnLineas } from './etiquetas-lineas';

describe('partirEnLineas', () => {
  it('deja entera una etiqueta que cabe', () => {
    expect(partirEnLineas('■ Cotizaciones sociales', 40)).toEqual(['■ Cotizaciones sociales']);
  });
  it('parte por palabras sin pasar del máximo y sin perder texto', () => {
    const texto = '■ Transferencias corrientes del Estado y OO. AA.';
    const lineas = partirEnLineas(texto, 20);
    expect(lineas.length).toBeGreaterThan(1);
    for (const l of lineas) expect(l.length).toBeLessThanOrEqual(20);
    expect(lineas.join(' ')).toBe(texto);
  });
  it('una palabra más larga que el máximo va sola en su línea', () => {
    expect(partirEnLineas('a supercalifragilístico b', 5)).toEqual([
      'a',
      'supercalifragilístico',
      'b',
    ]);
  });
  it('con un máximo menor que uno devuelve la etiqueta entera', () => {
    expect(partirEnLineas('x y', 0)).toEqual(['x y']);
  });
});

describe('apilarBloques', () => {
  it('deja cada bloque en su centro si no se pisan', () => {
    expect(apilarBloques([20, 80], [10, 10], 0, 100)).toEqual([15, 75]);
  });

  it('separa los que se pisan sin cambiar su orden ni salirse', () => {
    const r = apilarBloques([98, 97, 50], [16, 32, 16], 0, 100) ?? [];
    expect(r[1]).toBeLessThan(r[0] ?? 0);
    expect((r[1] ?? 0) + 32 + 5).toBeLessThanOrEqual(r[0] ?? 0);
    expect((r[0] ?? 0) + 16).toBeLessThanOrEqual(100);
    expect((r[2] ?? 0) + 16 + 5).toBeLessThanOrEqual(r[1] ?? 0);
  });

  it('devuelve null si no caben', () => {
    expect(apilarBloques([10, 20, 30], [40, 40, 40], 0, 100)).toBeNull();
  });
});

describe('etiquetasAlLado', () => {
  const dos = [
    { nombre: 'Afiliados', valor: '21,8', y: 10 },
    { nombre: 'Pensiones contributivas en vigor', valor: '10,5', y: 200 },
  ];
  it('no las pone al lado en un gráfico estrecho', () => {
    expect(etiquetasAlLado(dos, 342, 280)).toBeNull();
  });
  it('reserva margen para la línea más larga y parte los nombres largos', () => {
    const r = etiquetasAlLado(dos, 700, 280);
    expect(r?.etiquetas[1]?.lineas.length).toBeGreaterThan(1);
    expect(r?.margen).toBeGreaterThan(60);
    expect(r?.margen).toBeLessThan(180);
  });
});
