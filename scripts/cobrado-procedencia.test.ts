/**
 * Fase R13 «Cobrado frente a cotizado»: procedencia de los ficheros de /data que lee la página (solo
 * `datos-cobrado.ts` los importa, y son los de la lista) y neutralidad de los textos de la sección y
 * del código de la página (sin valoraciones, veredictos ni cajas de «Interpretación»).
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FICHEROS_COBRADO_COTIZADO } from '../src/modules/cobrado-frente-a-cotizado/ficheros.ts';
import { buscarSeccion } from '../src/modules/secciones.ts';
import { valoracionesEn, veredictosEn } from './lib/valoraciones.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const DIR = 'src/modules/cobrado-frente-a-cotizado';
const leer = (f: string): string => readFileSync(path.join(RAIZ, f), 'utf8');
const importados = (ruta: string) =>
  [...leer(ruta).matchAll(/from '(?:\.\.\/)+(data\/[^']+?)(?:\?raw)?'/g)].map((m) => m[1] ?? '');
const ficheros = readdirSync(path.join(RAIZ, DIR)).filter(
  (f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f),
);

describe('ficheros de la página', () => {
  it('datos-cobrado importa exactamente la lista', () => {
    expect(importados(`${DIR}/datos-cobrado.ts`).sort()).toEqual(
      [...FICHEROS_COBRADO_COTIZADO].sort(),
    );
  });

  it('ningún otro fichero de la página importa /data', () => {
    for (const f of ficheros.filter((x) => x !== 'datos-cobrado.ts'))
      expect(importados(`${DIR}/${f}`), f).toEqual([]);
  });

  it.each(FICHEROS_COBRADO_COTIZADO.map((f) => [f]))('%s tiene fuente, fecha y confianza', (f) => {
    interface ConFuente {
      source: { url: string };
      fetchedAt: string;
      confidence: string;
    }
    const j = JSON.parse(leer(f)) as Partial<ConFuente> & { data?: ConFuente[] };
    const conFuente: ConFuente[] = j.source ? [j as ConFuente] : (j.data ?? []);
    expect(conFuente.length).toBeGreaterThan(0);
    for (const x of conFuente) {
      expect(x.source.url).toMatch(/^https:\/\//);
      expect(x.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(['alta', 'media', 'baja']).toContain(x.confidence);
    }
  });
});

describe('neutralidad de la página', () => {
  it('los textos de la sección no llevan valoraciones, veredictos ni cifras', () => {
    const s = buscarSeccion('cobrado-frente-a-cotizado');
    for (const t of [s.titulo, s.tituloNav, s.resumen, ...s.previsto]) {
      expect(valoracionesEn(t), t).toEqual([]);
      expect(veredictosEn(t), t).toEqual([]);
      expect(t, t).not.toMatch(/\d/);
    }
  });

  it.each(ficheros)('%s no tiene valoraciones ni veredictos en sus textos', (f) => {
    const fuente = leer(`${DIR}/${f}`);
    const textos = [
      ...fuente.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|>([^<>{}]+)</g),
    ].map((m) => m[1] ?? m[2] ?? m[3] ?? '');
    const todo = textos.join('\n');
    expect(valoracionesEn(todo)).toEqual([]);
    expect(veredictosEn(todo)).toEqual([]);
    expect(todo).not.toMatch(/Interpretaci[oó]n/);
  });

  it('la medida vista desde el inicio de la vida laboral no se llama FdEA', () => {
    for (const f of ficheros) {
      const fuente = leer(`${DIR}/${f}`);
      expect(fuente, f).not.toMatch(/FdEA[^.]*(a priori|inicio de la vida laboral)/i);
    }
  });
});
