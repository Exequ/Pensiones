/**
 * Escribe `docs/claims-web.json` a partir de `docs/afirmaciones-web/` (véase `scripts/lib/claims-web.ts`
 * y `docs/AFIRMACIONES_WEB.md`). Con `--comprobar`, no escribe: falla si el fichero versionado no
 * coincide con el generado. Después de cambiar una afirmación hay que ejecutar también
 * `scripts/etl/fuentes_claims.py`, que lleva las afirmaciones a `docs/claims.json`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FICHERO_GENERADO, generarClaimsWeb } from './lib/claims-web.ts';

const raiz = path.resolve(import.meta.dirname, '..');
const generado = await generarClaimsWeb(raiz);
const destino = path.join(raiz, FICHERO_GENERADO);
if (process.argv.includes('--comprobar')) {
  if (readFileSync(destino, 'utf8') !== generado) {
    console.error(`${FICHERO_GENERADO} no coincide con lo que generan docs/afirmaciones-web/.`);
    process.exit(1);
  }
  console.log(`✓ ${FICHERO_GENERADO} coincide con el generado.`);
} else {
  writeFileSync(destino, generado);
  console.log(`Escrito ${FICHERO_GENERADO}.`);
}
