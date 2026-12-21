import { describe, expect, it } from 'vitest';
import { SIGLAS, siglasSinNombreCompleto } from './lib/siglas.ts';

describe('siglas: primera mención con el nombre completo', () => {
  it('acepta «Nombre (SIGLA)» y luego la sigla sola', () => {
    const t =
      'El Producto Interior Bruto (PIB) crece. El Instituto Nacional de Estadística (INE) publica el PIB.';
    expect(siglasSinNombreCompleto(t)).toEqual([]);
  });

  it('señala la sigla que aparece sola la primera vez, aunque luego se defina', () => {
    const t = 'El PIB crece. Producto Interior Bruto (PIB).';
    const f = siglasSinNombreCompleto(t);
    expect(f.map((x) => x.sigla)).toEqual(['PIB']);
    expect(f[0]?.contexto).toContain('El PIB crece');
  });

  it('ignora las siglas que no aparecen y las palabras que las contienen', () => {
    expect(siglasSinNombreCompleto('Vicepresidente. Biblioteca. PIBES.')).toEqual([]);
  });

  it('respeta los espacios de no separación y los saltos de línea', () => {
    const t = 'la Organización\u00a0para la Cooperación y el\nDesarrollo Económicos (OCDE)';
    expect(siglasSinNombreCompleto(t)).toEqual([]);
  });

  it('no comprueba las siglas exceptuadas', () => {
    expect(siglasSinNombreCompleto('Según la OTAN, el gasto.', SIGLAS, ['OTAN'])).toEqual([]);
  });

  it('el nombre completo de cada sigla no lleva dígitos ni la propia sigla', () => {
    for (const [sigla, nombre] of Object.entries(SIGLAS)) {
      expect(nombre, sigla).not.toMatch(/\d/);
      expect(nombre, sigla).not.toContain(sigla);
    }
  });
});
