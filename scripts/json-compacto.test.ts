/**
 * Módulos compactos de los JSON de /data (fase R17a): el valor exportado es el del fichero, con las
 * mismas claves en el mismo orden, en todos los ficheros que importa la web.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { moduloJsonCompacto } from './lib/json-compacto.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');

function ficherosJson(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.json'))
    .map((e) => path.join(e.parentPath, e.name))
    .sort();
}

/** Evalúa el módulo y devuelve su `export default`. */
function evaluar(codigo: string): unknown {
  const cuerpo = codigo.replace(/\nexport default /, '\nreturn ');
  // eslint-disable-next-line @typescript-eslint/no-implied-eval -- código generado por el propio módulo
  const funcion = new Function(cuerpo) as () => unknown;
  return funcion();
}

describe('moduloJsonCompacto', () => {
  it('reproduce todos los ficheros de /data (valor y orden de claves)', { timeout: 60_000 }, () => {
    const ficheros = ficherosJson(path.join(RAIZ, 'data'));
    expect(ficheros.length).toBeGreaterThan(0);
    for (const fichero of ficheros) {
      const texto = readFileSync(fichero, 'utf8');
      const valor = evaluar(moduloJsonCompacto(texto));
      expect(JSON.stringify(valor), path.relative(RAIZ, fichero)).toBe(
        JSON.stringify(JSON.parse(texto)),
      );
    }
  });

  it('declara una vez los objetos repetidos, congelados, y no comparte vectores', () => {
    const fuente = { title: 'Título largo de una fuente', url: 'https://ejemplo.org/a' };
    const texto = JSON.stringify({
      data: [
        { id: 'a', valores: [1, 2], source: fuente },
        { id: 'b', valores: [1, 2], source: fuente },
      ],
    });
    const codigo = moduloJsonCompacto(texto);
    expect(codigo.match(/ejemplo\.org/g)).toHaveLength(1);
    const valor = evaluar(codigo) as {
      data: { valores: number[]; source: object }[];
    };
    const [a, b] = valor.data;
    expect(a!.source).toBe(b!.source);
    expect(Object.isFrozen(a!.source)).toBe(true);
    expect(a!.valores).not.toBe(b!.valores);
    expect(Object.isFrozen(valor)).toBe(false);
  });

  it('mantiene «__proto__» como clave propia', () => {
    const texto = '{"__proto__":{"x":1},"y":[{"__proto__":2}]}';
    const valor = evaluar(moduloJsonCompacto(texto));
    expect(JSON.stringify(valor)).toBe(JSON.stringify(JSON.parse(texto)));
    expect(Object.getPrototypeOf(valor)).toBe(Object.prototype);
  });
});
