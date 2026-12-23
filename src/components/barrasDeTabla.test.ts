import { describe, expect, it } from 'vitest';
import { barrasDeTabla } from './barrasDeTabla';

const columnas = [
  { clave: 'n', titulo: 'Nombre' },
  { clave: 'a', titulo: 'Parte', tipo: 'porcentaje' },
  { clave: 'b', titulo: 'Gasto (% del PIB)', tipo: 'numero' },
  { clave: 'c', titulo: 'Pensiones', tipo: 'numero' },
] as const;
const fila = (a: number | null, b: number, c = 1) => ({ n: 'x', a, b, c });

describe('barras en las casillas', () => {
  it('las llevan las columnas de porcentajes, con la misma escala', () => {
    const r = barrasDeTabla(columnas, [fila(2, 5), fila(3, 12), fila(4, 8)]);
    expect([...r.claves]).toEqual(['a', 'b']);
    expect(r.maximo).toBe(12);
  });

  it('no las lleva una columna con los dos signos, con pocas cifras ni una tabla corta', () => {
    expect([...barrasDeTabla(columnas, [fila(-2, 5), fila(3, 12), fila(4, 8)]).claves]).toEqual([
      'b',
    ]);
    expect([...barrasDeTabla(columnas, [fila(null, 5), fila(3, 1), fila(4, 8)]).claves]).toEqual([
      'b',
    ]);
    expect(barrasDeTabla(columnas, [fila(2, 5), fila(3, 12)]).claves.size).toBe(0);
    expect(barrasDeTabla(columnas, [fila(0, 0), fila(0, 0), fila(0, 0)]).claves.size).toBe(0);
  });
});
