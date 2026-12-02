import { describe, expect, it } from 'vitest';
import { agruparPorMes, nombreDeMes, type EntradaRegistro } from './registro-cambios';

const e = (fecha: string, texto: string): EntradaRegistro => ({
  fecha,
  tipo: 'contenido',
  paginas: [],
  texto,
});

describe('registro de cambios', () => {
  it('agrupa por mes, de lo más reciente a lo más antiguo, y conserva el orden del fichero a igual fecha', () => {
    const meses = agruparPorMes([
      e('2026-11-11', 'a'),
      e('2026-12-02', 'b'),
      e('2026-12-02', 'c'),
      e('2026-11-30', 'd'),
    ]);
    expect(meses.map((m) => m.mes)).toEqual(['2026-12', '2026-11']);
    expect(meses[0]?.entradas.map((x) => x.texto)).toEqual(['b', 'c']);
    expect(meses[1]?.entradas.map((x) => x.texto)).toEqual(['d', 'a']);
  });

  it('nombra el mes en español', () => {
    expect(nombreDeMes('2026-12')).toBe('Diciembre de 2026');
    expect(() => nombreDeMes('2026-13')).toThrow();
  });
});
