/**
 * Fase R13: las salidas de M7 publicadas en /data coinciden con los CSV de la ejecución del modelo
 * (modelos/m7, de solo lectura). Cada JSON guarda la ruta y la huella del CSV de origen; esta prueba
 * comprueba la huella y, celda a celda, que cada columna del JSON es la del CSV.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ArchivoSalidaM7 } from '../src/engine/esquema-datos.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const CARPETA = path.join(RAIZ, 'data/proyecciones');
/** Columnas que el JSON renombra (ids en minúsculas). */
const ORIGEN_COLUMNA: Readonly<Record<string, string>> = { e_r: 'e_R' };

function leerCsv(texto: string): { cabecera: string[]; filas: string[][] } {
  // Los CSV de M7 no llevan comas dentro de los campos entrecomillados salvo en textos: se separan
  // con un lector sencillo que respeta las comillas.
  const lineas = texto
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => l !== '');
  const partir = (linea: string): string[] => {
    const celdas: string[] = [];
    let actual = '';
    let entreComillas = false;
    for (const c of linea) {
      if (c === '"') entreComillas = !entreComillas;
      else if (c === ',' && !entreComillas) {
        celdas.push(actual);
        actual = '';
      } else actual += c;
    }
    celdas.push(actual);
    return celdas;
  };
  const [primera, ...resto] = lineas;
  return { cabecera: partir(primera ?? ''), filas: resto.map(partir) };
}

const ficheros = readdirSync(CARPETA).filter((f) => /^m7-.*\.json$/.test(f));

describe('salidas de M7 en /data', () => {
  it('están los cinco ficheros', () => {
    expect(ficheros.sort()).toEqual([
      'm7-contraste-fdea.json',
      'm7-contraste-tema9.json',
      'm7-resultados.json',
      'm7-resumen.json',
      'm7-variantes.json',
    ]);
  });

  for (const fichero of ficheros) {
    describe(fichero, () => {
      const archivo = ArchivoSalidaM7.parse(
        JSON.parse(readFileSync(path.join(CARPETA, fichero), 'utf8')),
      );
      const bruto = readFileSync(path.join(RAIZ, archivo.origen.csv));

      it('la huella del CSV de origen es la anotada', () => {
        expect(createHash('sha256').update(bruto).digest('hex')).toBe(archivo.origen.sha256);
      });

      it('confianza baja y proyección de modelo', () => {
        expect(archivo.confidence).toBe('baja');
        expect(archivo.naturaleza).toBe('proyeccion-de-modelo');
      });

      it('cada celda coincide con la del CSV', () => {
        const csv = leerCsv(bruto.toString('utf8'));
        expect(archivo.filas).toHaveLength(csv.filas.length);
        archivo.columnas.forEach((columna, j) => {
          const k = csv.cabecera.indexOf(ORIGEN_COLUMNA[columna.id] ?? columna.id);
          expect(k, `columna ${columna.id}`).toBeGreaterThanOrEqual(0);
          archivo.filas.forEach((fila, i) => {
            const esperado = csv.filas[i]?.[k];
            const valor = fila[j];
            if (typeof valor === 'number') expect(valor).toBeCloseTo(Number(esperado), 12);
            else expect(valor).toBe(esperado);
          });
        });
      });
    });
  }
});
