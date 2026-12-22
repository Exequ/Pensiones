// @vitest-environment node
/** Identidad (fase UX3): los SVG usan solo colores de los tokens y `index.html` enlaza ficheros que existen. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { leerTokensColor } from './lib/paleta.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const leer = (f: string) => readFileSync(path.join(RAIZ, f), 'utf8');
const colores = new Set(leerTokensColor(leer('src/styles/tokens.css')).values());

describe('identidad', () => {
  const dibujos = [
    'public/favicon.svg',
    ...readdirSync(path.join(RAIZ, 'docs/identidad'))
      .filter((f) => f.endsWith('.svg'))
      .map((f) => `docs/identidad/${f}`),
  ];
  for (const fichero of dibujos) {
    it(`${fichero} solo usa colores de los tokens`, () => {
      const usados = leer(fichero).match(/#[0-9a-f]{3,8}\b/gi) ?? [];
      expect(usados.length).toBeGreaterThan(0);
      expect(usados.filter((c) => !colores.has(c.toUpperCase()))).toEqual([]);
    });
  }

  it('index.html enlaza los iconos y la imagen para redes, y existen', () => {
    const html = leer('index.html');
    const iconos = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)" href="\/([^"]+)"/g)];
    expect(iconos.map((m) => m[1])).toEqual(['favicon-32.png', 'favicon.svg', 'icono-inicio.png']);
    const imagen = /og:image" content="https:\/\/exequ\.github\.io\/Pensiones\/([^"]+)"/.exec(html);
    for (const f of [...iconos.map((m) => m[1]), imagen?.[1]])
      expect(existsSync(path.join(RAIZ, 'public', f ?? 'falta')), f).toBe(true);
    const color = /theme-color" content="([^"]+)"/.exec(html)?.[1];
    expect(colores.has(color?.toUpperCase() ?? '')).toBe(true);
  });

  it('la imagen para redes mide 1200 × 630', () => {
    const png = readFileSync(path.join(RAIZ, 'public/imagen-redes.png'));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});
