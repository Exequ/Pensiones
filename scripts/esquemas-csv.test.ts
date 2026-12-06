import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ESQUEMAS_CSV, validarCsvConEsquema } from './lib/esquemas-csv.ts';

const leer = (relativo: string) =>
  readFileSync(path.resolve(import.meta.dirname, '../data', relativo), 'utf8');

describe('esquemas Zod de los CSV que lee la web (fase R17b)', () => {
  for (const [relativo, esquema] of Object.entries(ESQUEMAS_CSV)) {
    it(`${relativo}: todas las filas cumplen su esquema y no hay filas repetidas`, () => {
      expect(validarCsvConEsquema(leer(relativo), esquema)).toEqual([]);
    });
  }

  const esquema = ESQUEMAS_CSV['demografia/poblacion-edad-sexo.csv']!;
  const cabecera = esquema.columnas.join(',');

  it('detecta una cabecera distinta', () => {
    expect(validarCsvConEsquema('anio,sexo\n1971,ambos\n', esquema)[0]?.linea).toBe(1);
  });

  it('detecta celdas de más o de menos, tipos y valores no admitidos', () => {
    const texto = [
      cabecera,
      '1971,ambos,0,647443,definitivo,0',
      '1971,ambos,1,628825,definitivo',
      '197x,ambos,2,1,definitivo,0',
      '1971,otro,3,1,definitivo,0',
      '1971,ambos,4,1.5,definitivo,0',
      '1971,ambos,5,1,estimado,0',
      '',
    ].join('\n');
    expect(validarCsvConEsquema(texto, esquema).map((e) => e.linea)).toEqual([3, 4, 5, 6, 7]);
  });

  it('detecta filas repetidas por su clave', () => {
    const texto = [cabecera, '1971,ambos,0,1,definitivo,0', '1971,ambos,0,2,provisional,0'].join(
      '\n',
    );
    const errores = validarCsvConEsquema(texto, esquema);
    expect(errores).toHaveLength(1);
    expect(errores[0]?.mensaje).toMatch(/repetida.*línea 2/);
  });

  it('una celda numérica vacía no pasa por cero', () => {
    const indicadores = ESQUEMAS_CSV['internacional/eurostat-indicadores.csv']!;
    const texto = [indicadores.columnas.join(','), 'gasto-total,ESP,total,TOTAL,PC_GDP,2020,'].join(
      '\n',
    );
    expect(validarCsvConEsquema(texto, indicadores)).toHaveLength(1);
  });
});
