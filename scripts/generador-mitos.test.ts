/**
 * El catálogo de afirmaciones (data/mitos/afirmaciones-circulantes.json) sale del generador
 * `scripts/etl/mitos.py` sin retoques manuales, y el generador es determinista: dos ejecuciones
 * producen el mismo fichero, byte a byte, y coincide con el versionado.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const RAIZ = path.resolve(import.meta.dirname, '..');
const GENERADOR = path.join(RAIZ, 'scripts/etl/mitos.py');
const VERSIONADO = path.join(RAIZ, 'data/mitos/afirmaciones-circulantes.json');
const dir = mkdtempSync(path.join(tmpdir(), 'mitos-'));

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

function generar(nombre: string): string {
  const salida = path.join(dir, nombre);
  const r = spawnSync('python3', ['-I', GENERADOR, salida], { cwd: RAIZ, encoding: 'utf8' });
  expect(r.status, r.stderr).toBe(0);
  return readFileSync(salida, 'utf8');
}

describe('generador del catálogo de afirmaciones', () => {
  it('es determinista y reproduce el fichero versionado', { timeout: 60000 }, () => {
    const a = generar('a.json');
    const b = generar('b.json');
    expect(b).toBe(a);
    expect(a).toBe(readFileSync(VERSIONADO, 'utf8'));
  });
});
