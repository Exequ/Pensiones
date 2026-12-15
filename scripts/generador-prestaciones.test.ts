/**
 * Las reglas de las prestaciones (data/normativa/prestaciones.json) salen del ETL
 * `scripts/etl/prestaciones.py` sin retoques manuales: incluidas las fórmulas estructuradas
 * (`calculo.formulaEstructurada`), que el ETL inserta desde `scripts/etl/entradas/`. El ETL es
 * determinista y reproduce el fichero versionado, byte a byte (fase DT).
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const RAIZ = path.resolve(import.meta.dirname, '..');
const ETL = path.join(RAIZ, 'scripts/etl/prestaciones.py');
const VERSIONADO = path.join(RAIZ, 'data/normativa/prestaciones.json');
const dir = mkdtempSync(path.join(tmpdir(), 'prestaciones-'));

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

function generar(nombre: string): string {
  const salida = path.join(dir, nombre);
  const r = spawnSync('python3', ['-I', ETL, '--salida', salida], { cwd: RAIZ, encoding: 'utf8' });
  expect(r.status, r.stderr).toBe(0);
  return readFileSync(salida, 'utf8');
}

describe('ETL de las reglas de prestaciones', () => {
  it(
    'es determinista y reproduce el fichero versionado con sus fórmulas',
    { timeout: 60000 },
    () => {
      const a = generar('a.json');
      const b = generar('b.json');
      expect(b).toBe(a);
      expect(a).toBe(readFileSync(VERSIONADO, 'utf8'));
      expect(a).toContain('"formulaEstructurada"');
    },
  );
});
