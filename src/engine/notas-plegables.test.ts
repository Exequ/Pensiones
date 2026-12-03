import { describe, expect, it } from 'vitest';
import { dividirNota } from './notas-plegables';

const LARGA =
  'Cálculo propio: porcentaje de revalorización menos variación del IPC, solo en los años con las dos cifras. Los años sin barra son años sin dato de revalorización o de IPC; no se rellenan. La fuente de la revalorización de cada año es la norma de ese año, que se despliega bajo la tabla anterior.';

describe('dividirNota', () => {
  it('una nota corta se muestra entera', () => {
    expect(dividirNota('Proyección publicada por la fuente; no es un dato observado.')).toEqual({
      visible: 'Proyección publicada por la fuente; no es un dato observado.',
      resto: '',
    });
  });
  it('una nota larga muestra la primera frase y pliega el resto, sin perder texto', () => {
    const d = dividirNota(LARGA);
    expect(d.visible).toBe(
      'Cálculo propio: porcentaje de revalorización menos variación del IPC, solo en los años con las dos cifras.',
    );
    expect(d.resto.startsWith('Los años sin barra')).toBe(true);
    expect(`${d.visible} ${d.resto}`).toBe(LARGA);
  });
  it('no corta en abreviaturas («EE. UU.», «art.»)', () => {
    const t =
      'Las cifras de EE. UU. son proyecciones del informe de los administradores con sus hipótesis intermedias y no datos observados de ningún año. El resto de países publica valores de cierre de su último ejercicio.';
    const d = dividirNota(t, 10);
    expect(d.visible.endsWith('ningún año.')).toBe(true);
  });
  it('los avisos de ruptura de serie se quedan a la vista aunque no sean la primera frase', () => {
    const t =
      'Dato derivado: suma de las transferencias anuales del gráfico anterior. Año de inicio por defecto: el primero con datos de la serie publicada. Ruptura de serie: si el año de inicio es anterior al cambio, la suma incorpora importes de dos documentos distintos.';
    const d = dividirNota(t, 10);
    expect(d.visible).toMatch(/^Dato derivado: .*Ruptura de serie: /);
    expect(d.resto).toBe('Año de inicio por defecto: el primero con datos de la serie publicada.');
  });
  it('una nota larga de una sola frase se muestra entera', () => {
    const t = Array.from({ length: 40 }, () => 'palabra').join(' ') + '.';
    expect(dividirNota(t).resto).toBe('');
  });
});
