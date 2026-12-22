import type { Scale } from '@observablehq/plot';
import { describe, expect, it } from 'vitest';
import { posicionMasCercana, textoDePosicion, tramosEnPixeles } from './lecturaGrafico';

const posiciones = [2019, 2020, 2022].map((anio) => ({
  rotulo: String(anio),
  desde: anio,
  valores: [
    { etiqueta: 'Ingresos', texto: '130,0', color: 'red' },
    { etiqueta: 'Gastos', texto: '141,2', color: 'blue' },
  ],
}));
const escala = { apply: (v: unknown) => (Number(v) - 2019) * 100 + 50 } as unknown as Scale;

describe('lectura punto a punto', () => {
  it('calcula el tramo en píxeles de cada posición y elige la más cercana', () => {
    const tramos = tramosEnPixeles(escala, posiciones);
    expect(tramos.map((t) => t.desde)).toEqual([50, 150, 350]);
    expect(posicionMasCercana(tramos, 0)).toBe(0);
    expect(posicionMasCercana(tramos, 240)).toBe(1);
    expect(posicionMasCercana(tramos, 260)).toBe(2);
    expect(posicionMasCercana(tramos, 900)).toBe(2);
  });

  it('en las barras, la posición ocupa la banda entera, del primer grupo al último', () => {
    const bandas = {
      apply: (v: unknown) => ({ '2025|0': 10, '2025|1': 40 })[String(v)],
      bandwidth: 25,
    } as unknown as Scale;
    const [tramo] = tramosEnPixeles(bandas, [
      { rotulo: '2025', desde: '2025|0', hasta: '2025|1', valores: [] },
    ]);
    expect(tramo).toEqual({ desde: 10, hasta: 65 });
  });

  it('la frase del lector de pantalla lleva la posición, cada serie, su valor y la unidad', () => {
    expect(textoDePosicion(posiciones[0]!, 'Miles de millones de euros')).toBe(
      '2019. Ingresos: 130,0; Gastos: 141,2 (miles de millones de euros)',
    );
  });
});
