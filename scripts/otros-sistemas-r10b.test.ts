/**
 * Fase R10b: solo los módulos `datos-*.ts` de `src/modules/otros-sistemas/r10b` importan ficheros de
 * /data, y el script ETL escribe los seis ficheros de la fase con el esquema de /data.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ArchivoDatos } from '../src/engine/esquema-datos.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const DIR = path.join(RAIZ, 'src/modules/otros-sistemas/r10b');

describe('módulos de datos de la fase R10b', () => {
  it('solo los datos-*.ts importan ficheros de /data', () => {
    for (const f of readdirSync(DIR).filter((x) => /\.tsx?$/.test(x) && !/\.test\./.test(x))) {
      const importa = /from\s+'[^']*\/data\//.test(readFileSync(path.join(DIR, f), 'utf8'));
      expect(importa, f).toBe(f.startsWith('datos-'));
    }
  });

  it.each([
    'glosario-conceptos',
    'perimetro-gasto',
    'fichas-paises',
    'principios-diseno',
    'ajuste-automatico',
    'fondos-reserva',
  ])(
    'data/internacional/%s.json cumple el esquema y cada dato lleva cita comprobable y huella',
    (nombre) => {
      const ruta = path.join(RAIZ, `data/internacional/${nombre}.json`);
      expect(existsSync(ruta)).toBe(true);
      const a = ArchivoDatos.parse(JSON.parse(readFileSync(ruta, 'utf8')));
      for (const d of a.data ?? []) {
        expect(d.notes ?? '', d.id).toMatch(/SHA-256: [0-9a-f]{64}|Copiado de data\//);
        expect(d.location, d.id).toBeTruthy();
      }
    },
  );
});
