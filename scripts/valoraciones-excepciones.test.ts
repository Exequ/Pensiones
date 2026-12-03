/**
 * Excepciones de la lista de valoraciones (fase RT): cada una lleva motivo, está normalizada (sin
 * tildes ni mayúsculas) y contiene un término de la lista, y la lista se sigue aplicando fuera de los
 * fragmentos exceptuados.
 */
import { describe, expect, it } from 'vitest';
import {
  EXCEPCIONES_VALORACIONES,
  PALABRAS_DE_VALORACION,
  valoracionesEn,
} from './lib/valoraciones.ts';

const normalizar = (t: string): string =>
  t
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

describe('excepciones de la lista de valoraciones', () => {
  it.each(EXCEPCIONES_VALORACIONES)('«$fragmento» está justificada y normalizada', (e) => {
    expect(e.motivo.length).toBeGreaterThan(20);
    expect(normalizar(e.fragmento)).toBe(e.fragmento);
    const terminos = PALABRAS_DE_VALORACION.filter((p) =>
      new RegExp(`(^|[^a-z])${p}`).test(e.fragmento),
    );
    expect(terminos.length, 'una excepción sin término de la lista sobra').toBeGreaterThan(0);
    expect(valoracionesEn(e.fragmento)).toEqual([]);
  });
  it('fuera de los fragmentos exceptuados, los mismos términos se marcan', () => {
    expect(valoracionesEn('El sistema va hacia el agotamiento')).toContain('agotamiento');
    expect(valoracionesEn('Los ingresos son insuficientes')).toContain('insuficiente');
    expect(valoracionesEn('Queda confirmado que…')).toContain('confirmad');
    expect(valoracionesEn('El fondo se agota')).toContain('se agota');
  });
});
