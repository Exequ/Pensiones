/**
 * Generador de `docs/claims-web.json` (fase R15): el fichero versionado coincide, byte a byte, con el
 * que se genera desde `docs/afirmaciones-web/`, cada afirmación está una sola vez y cada fichero
 * fuente tiene alguna. La comprobación también corre en `npm run lint` (`validate:claims-web`).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CARPETA_FUENTES,
  FICHERO_GENERADO,
  combinar,
  ficherosFuente,
  generarClaimsWeb,
} from './lib/claims-web.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');

describe('generador de docs/claims-web.json', () => {
  it('el fichero versionado coincide con el generado', async () => {
    expect(readFileSync(path.join(RAIZ, FICHERO_GENERADO), 'utf8')).toBe(
      await generarClaimsWeb(RAIZ),
    );
  });

  it('es determinista', async () => {
    expect(await generarClaimsWeb(RAIZ)).toBe(await generarClaimsWeb(RAIZ));
  });

  it('cada fichero fuente tiene afirmaciones, con prefijo numérico, y ninguna se repite', () => {
    const ficheros = ficherosFuente(RAIZ);
    expect(ficheros.length).toBeGreaterThan(0);
    for (const f of ficheros) {
      expect(f).toMatch(/^\d{2}-[a-z0-9-]+\.json$/);
      const json = JSON.parse(readFileSync(path.join(RAIZ, CARPETA_FUENTES, f), 'utf8')) as {
        claims: unknown[];
      };
      expect(json.claims.length, f).toBeGreaterThan(0);
    }
    const ids = combinar(RAIZ).claims.map((c) => c['id']);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
