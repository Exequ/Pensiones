/**
 * Generador de `docs/claims-web.json` (fase R15). Las afirmaciones de los textos de la web se escriben
 * en ficheros fuente estructurados de `docs/afirmaciones-web/` (uno por tema o fase, con prefijo
 * numérico que fija el orden) y la cabecera en `docs/afirmaciones-web/_cabecera.json`. Este módulo los
 * combina, en el orden de los nombres de fichero, y da el formato final con la configuración de
 * Prettier del proyecto: el resultado es determinista. Lo usan `scripts/generar-claims-web.ts` (que
 * escribe o comprueba el fichero) y `scripts/claims-web-generador.test.ts`.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { format } from 'prettier';

export const CARPETA_FUENTES = 'docs/afirmaciones-web';
export const FICHERO_CABECERA = '_cabecera.json';
export const FICHERO_GENERADO = 'docs/claims-web.json';

interface Cabecera {
  readonly version: number;
  readonly descripcion: string;
}

interface FicheroFuente {
  readonly claims: readonly Record<string, unknown>[];
}

/** Ficheros fuente de afirmaciones, en orden (sin la cabecera). */
export function ficherosFuente(raiz: string): string[] {
  return readdirSync(path.join(raiz, CARPETA_FUENTES))
    .filter((n) => n.endsWith('.json') && n !== FICHERO_CABECERA)
    .sort();
}

/** Objeto combinado: cabecera y afirmaciones de todos los ficheros fuente, en orden. */
export function combinar(raiz: string): {
  version: number;
  descripcion: string;
  claims: Record<string, unknown>[];
} {
  const leer = (nombre: string): unknown =>
    JSON.parse(readFileSync(path.join(raiz, CARPETA_FUENTES, nombre), 'utf8'));
  const cabecera = leer(FICHERO_CABECERA) as Cabecera;
  const claims = ficherosFuente(raiz).flatMap((n) => [...(leer(n) as FicheroFuente).claims]);
  const ids = claims.map((c) => c['id']);
  const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (repetidos.length > 0) throw new Error(`Afirmaciones repetidas: ${repetidos.join(', ')}`);
  return { version: cabecera.version, descripcion: cabecera.descripcion, claims };
}

/** Texto de `docs/claims-web.json` tal como debe estar versionado. */
export async function generarClaimsWeb(raiz: string): Promise<string> {
  const config = JSON.parse(readFileSync(path.join(raiz, '.prettierrc.json'), 'utf8')) as Record<
    string,
    unknown
  >;
  return format(`${JSON.stringify(combinar(raiz), null, 2)}\n`, {
    ...config,
    filepath: path.join(raiz, FICHERO_GENERADO),
  });
}
