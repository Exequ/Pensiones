/**
 * CSV filtrados por filas (fase R17a): el texto filtrado es la cabecera más las filas del fichero que
 * cumplen las condiciones, sin cambiar ninguna; y lo que importa «Proyecciones» es exactamente eso.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { filasCsv } from '../src/engine/series-historicas.ts';
import poblacionFiltrada from '../data/demografia/poblacion-edad-sexo.csv?sexo=ambos&filas';
import baseMediaFiltrada from '../data/macro/base-media-cotizacion-rg-mensual.csv?sexo=ambos&tramo_edad=total&filas';
import { condicionesDeConsulta, filtrarCsv } from './lib/csv-filtrado.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const leer = (relativo: string): string => readFileSync(path.join(RAIZ, relativo), 'utf8');

/** Filas del fichero completo que cumplen las condiciones, leídas con el lector de la web. */
function filasQueCumplen(texto: string, condiciones: Record<string, string>) {
  return filasCsv(texto).filter((f) =>
    Object.entries(condiciones).every(([columna, valor]) => f[columna] === valor),
  );
}

describe('filtrarCsv', () => {
  it('deja la cabecera y las filas que cumplen todas las condiciones, en orden y sin cambios', () => {
    const texto = 'a,b,c\n1,x,p\n2,y,p\n3,x,q\n4,x,p\n';
    expect(filtrarCsv(texto, new Map([['b', 'x']]))).toBe('a,b,c\n1,x,p\n3,x,q\n4,x,p\n');
    expect(
      filtrarCsv(
        texto,
        new Map([
          ['b', 'x'],
          ['c', 'p'],
        ]),
      ),
    ).toBe('a,b,c\n1,x,p\n4,x,p\n');
    expect(filtrarCsv('a,b\n1,x', new Map([['b', 'x']]))).toBe('a,b\n1,x');
  });

  it('falla con una columna que no existe, con comillas o con una consulta sin condiciones', () => {
    expect(() => filtrarCsv('a,b\n1,2\n', new Map([['z', '1']]))).toThrow(/Columna/);
    expect(() => filtrarCsv('a,b\n"1,5",2\n', new Map([['a', '1']]))).toThrow(/comillas/);
    expect(() => condicionesDeConsulta('&filas')).toThrow(/sin condiciones/);
    expect(() => condicionesDeConsulta('sexo=ambos')).toThrow(/filas/);
    expect([...condicionesDeConsulta('sexo=ambos&tramo_edad=total&filas')]).toEqual([
      ['sexo', 'ambos'],
      ['tramo_edad', 'total'],
    ]);
  });
});

describe('CSV que importa «Proyecciones»', () => {
  it('población por edad y sexo: solo «ambos», las mismas filas que el fichero completo', () => {
    const completo = leer('data/demografia/poblacion-edad-sexo.csv');
    const esperadas = filasQueCumplen(completo, { sexo: 'ambos' });
    expect(esperadas.length).toBeGreaterThan(0);
    expect(filasCsv(poblacionFiltrada)).toEqual(esperadas);
  });

  it('base media de cotización: solo «ambos» y tramo «total», las mismas filas que el fichero', () => {
    const completo = leer('data/macro/base-media-cotizacion-rg-mensual.csv');
    const esperadas = filasQueCumplen(completo, { sexo: 'ambos', tramo_edad: 'total' });
    expect(esperadas.length).toBeGreaterThan(0);
    expect(filasCsv(baseMediaFiltrada)).toEqual(esperadas);
  });
});
