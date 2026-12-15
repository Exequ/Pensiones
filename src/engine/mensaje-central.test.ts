import { describe, expect, it } from 'vitest';
import cronologiaJson from '../../data/normativa/cronologia.json';
import { ArchivoCronologia } from './esquema-datos';
import {
  aumentoDeLaDiferencia,
  cambiaFormulaORevalorizacion,
  reformasDesde,
} from './mensaje-central';

const cronologia = ArchivoCronologia.parse(cronologiaJson);
const norma = (id: string) => {
  const n = cronologia.normas.find((x) => x.id === id);
  if (n === undefined) throw new Error(id);
  return n;
};

describe('recuento de reformas de la fórmula o de la revalorización (fase RM)', () => {
  it('cuenta las normas con rango de ley que cambian la fórmula o la revalorización', () => {
    expect(cambiaFormulaORevalorizacion(norma('ley-27-2011'))).toBe(true);
    expect(cambiaFormulaORevalorizacion(norma('rdl-28-2012'))).toBe(true);
    expect(cambiaFormulaORevalorizacion(norma('ley-21-2021'))).toBe(true);
    expect(cambiaFormulaORevalorizacion(norma('rdl-2-2023'))).toBe(true);
  });

  it('no cuenta los reglamentos ni las normas que solo aplican la regla vigente', () => {
    // Reales decretos: aplican cada año un porcentaje que fija otra norma.
    expect(cambiaFormulaORevalorizacion(norma('rd-316-2025'))).toBe(false);
    expect(cambiaFormulaORevalorizacion(norma('rd-241-2026'))).toBe(false);
    // Real decreto-ley que fija la revalorización «conforme a lo previsto en el artículo 58».
    expect(cambiaFormulaORevalorizacion(norma('rdl-3-2026'))).toBe(false);
    // Cambios que no tocan la fórmula ni la revalorización.
    expect(cambiaFormulaORevalorizacion(norma('rdl-5-2013'))).toBe(false);
    expect(cambiaFormulaORevalorizacion(norma('rdl-11-2024'))).toBe(false);
  });

  it('desde la Ley 27/2011 son siete normas, en orden de fecha', () => {
    const r = reformasDesde(cronologia.normas, 'ley-27-2011');
    expect(r.desde).toBe(2011);
    expect(r.normas.map((n) => n.id)).toEqual([
      'ley-27-2011',
      'rdl-28-2012',
      'rdl-29-2012',
      'ley-23-2013',
      'rdl-28-2018',
      'ley-21-2021',
      'rdl-2-2023',
    ]);
  });

  it('falla si la norma de inicio no existe o no cuenta', () => {
    expect(() => reformasDesde(cronologia.normas, 'no-existe')).toThrow();
    expect(() => reformasDesde(cronologia.normas, 'rd-316-2025')).toThrow();
  });
});

describe('aumento de la diferencia entre cotizaciones y pensiones (fase RM3)', () => {
  it('es el saldo cambiado de signo, en puntos del PIB', () => {
    // Saldo de −0,5 % del PIB que pasa a −3 %: la diferencia crece 2,5 puntos.
    expect(aumentoDeLaDiferencia(-0.005, -0.03)).toBeCloseTo(2.5, 12);
  });

  it('es negativo si la diferencia se reduce y cero si no cambia', () => {
    expect(aumentoDeLaDiferencia(-0.03, -0.005)).toBeCloseTo(-2.5, 12);
    expect(aumentoDeLaDiferencia(-0.01, -0.01)).toBe(0);
  });

  it('rechaza saldos que no son números', () => {
    expect(() => aumentoDeLaDiferencia(Number.NaN, -0.01)).toThrow();
  });
});
