import { describe, expect, it } from 'vitest';
import { SELECCION_INICIAL, seleccionATexto, textoASeleccion } from './paises';

describe('países elegidos, en la dirección', () => {
  it('la selección inicial no se escribe', () => {
    expect(seleccionATexto(new Set(SELECCION_INICIAL))).toBeUndefined();
    expect(textoASeleccion(null)).toEqual(new Set(SELECCION_INICIAL));
  });

  it('ida y vuelta, siempre con España', () => {
    const elegidos = new Set(['ESP', 'FRA', 'DEU']);
    expect(seleccionATexto(elegidos)).toBe('DEU.FRA');
    expect(textoASeleccion('DEU.FRA')).toEqual(elegidos);
  });

  it('no hace caso de un país desconocido; vacío, solo España', () => {
    expect(textoASeleccion('XXX.ITA')).toEqual(new Set(['ESP', 'ITA']));
    expect(textoASeleccion('')).toEqual(new Set(['ESP']));
    expect(seleccionATexto(new Set(['ESP']))).toBe('');
  });
});
