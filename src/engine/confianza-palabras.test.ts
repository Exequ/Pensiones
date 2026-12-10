import { describe, expect, it } from 'vitest';
import { LECTURAS_ABIERTAS } from './lecturas.ts';
import {
  confianzaEnPalabras,
  CORTE_CONFIANZA_ALTA,
  CORTE_CONFIANZA_MEDIA,
  palabraDeConfianza,
} from './confianza-palabras.ts';

describe('confianza en palabras (RA3)', () => {
  it('el corte: alta desde el límite superior, media desde el intermedio y baja por debajo', () => {
    expect(palabraDeConfianza(CORTE_CONFIANZA_ALTA)).toBe('alta');
    expect(palabraDeConfianza(CORTE_CONFIANZA_ALTA - 1)).toBe('media');
    expect(palabraDeConfianza(CORTE_CONFIANZA_MEDIA)).toBe('media');
    expect(palabraDeConfianza(CORTE_CONFIANZA_MEDIA - 1)).toBe('baja');
    expect(palabraDeConfianza(95)).toBe('alta');
    expect(palabraDeConfianza(55)).toBe('baja');
  });

  it('un intervalo se lee por su límite inferior y un porcentaje solo, por sí mismo', () => {
    expect(
      confianzaEnPalabras('Decisión del 14-11-2026, con confianza del 85 al 95 %. El art.'),
    ).toBe('Decisión del 14-11-2026; confianza alta. El art.');
    expect(
      confianzaEnPalabras('Decisión del 14-11-2026, con confianza del 60 al 70 %. Otra.'),
    ).toBe('Decisión del 14-11-2026; confianza baja. Otra.');
    expect(confianzaEnPalabras('Confirmada el 14-11-2026 con confianza del 70 %.')).toBe(
      'Confirmada el 14-11-2026; confianza media.',
    );
  });

  it('un texto sin porcentaje de confianza no cambia', () => {
    const t = 'Confianza media. El art. 209.1.b integra los meses; 70 % de otra cosa.';
    expect(confianzaEnPalabras(t)).toBe(t);
  });

  it('ninguna lectura que muestra la web da la confianza en porcentaje', () => {
    const conMotivo = LECTURAS_ABIERTAS.filter((l) => l.motivo !== null);
    expect(conMotivo.length).toBeGreaterThan(20);
    for (const l of conMotivo) {
      expect(l.motivo, l.id).not.toMatch(/confianza del \d/i);
      for (const frase of (l.motivo ?? '').split(/(?<=\.)\s/)) {
        if (/confianza/i.test(frase)) expect(frase, `${l.id}: ${frase}`).not.toMatch(/%/);
      }
    }
    // Una decisión con porcentaje en origen se ve en palabras
    const l = LECTURAS_ABIERTAS.find((x) => x.id === 'jubilacion.referenciaBaseMinimaLagunas');
    expect(l?.motivo).toMatch(/^Decisión del 14-11-2026; confianza alta\./);
  });
});
