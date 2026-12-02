/**
 * Fase RC «Escala del gasto en pensiones»: procedencia de los ficheros de /data que leen las dos
 * pestañas (fuente, fecha, URL y cita con ubicación en los datos sueltos), módulos de datos que
 * importan exactamente su lista, ningún otro componente importa /data, y neutralidad de los textos
 * de la sección y del código de la página (sin valoraciones, sin veredictos, sin verbos de prioridad
 * y sin cajas de «Interpretación»).
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ArchivoDatos } from '../src/engine/esquema-datos.ts';
import {
  FICHEROS_ESCALA_RECAUDACION,
  FICHEROS_ESCALA_TIEMPO,
} from '../src/modules/escala-del-gasto/ficheros-escala.ts';
import { buscarSeccion } from '../src/modules/secciones.ts';
import { valoracionesEn, veredictosEn } from './lib/valoraciones.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const DIR = 'src/modules/escala-del-gasto';
const leer = (f: string): string => readFileSync(path.join(RAIZ, f), 'utf8');

/** Verbos y locuciones de prioridad que el encargo prohíbe en esta página. */
const PRIORIDAD = [
  /\ben vez de\b/i,
  /\ba costa de\b/i,
  /\bcuesta lo mismo que\b/i,
  /\bprioridad\b/i,
  /\bpreferible\b/i,
  /\bdebería\b/i,
];

describe.each([
  ['tiempo', FICHEROS_ESCALA_TIEMPO],
  ['recaudación', FICHEROS_ESCALA_RECAUDACION],
] as const)('procedencia de los datos de la pestaña «%s»', (_n, ficheros) => {
  it.each(ficheros.map((f) => [f]))('%s tiene fuente, fecha, confianza y citas', (f) => {
    const archivo = ArchivoDatos.parse(JSON.parse(leer(f)));
    expect((archivo.series ?? []).length).toBeGreaterThan(0);
    for (const s of archivo.series ?? []) {
      expect(s.source.url, s.id).toMatch(/^https:\/\/ec\.europa\.eu\//);
      expect(s.fetchedAt, s.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(['alta', 'media', 'baja'], s.id).toContain(s.confidence);
      expect(s.notes, s.id).toMatch(/SHA-256/);
    }
    for (const d of archivo.data ?? []) {
      expect(d.source.url, d.id).toMatch(/^https:\/\/ec\.europa\.eu\//);
      expect(d.quote, d.id).toBeTruthy();
      expect(d.location, d.id).toBeTruthy();
    }
  });
});

describe('módulos de datos de la página', () => {
  const importados = (ruta: string) =>
    [...leer(ruta).matchAll(/from '(?:\.\.\/)+(data\/[^']+?)(?:\?raw)?'/g)].map((m) => m[1] ?? '');

  it('datos-escala y datos-recaudacion importan exactamente su lista', () => {
    expect(importados(`${DIR}/datos-escala.ts`).sort()).toEqual([...FICHEROS_ESCALA_TIEMPO]);
    expect(importados(`${DIR}/datos-recaudacion.ts`).sort()).toEqual([
      ...FICHEROS_ESCALA_RECAUDACION,
    ]);
  });

  it('ningún otro fichero de la página importa /data', () => {
    for (const f of readdirSync(path.join(RAIZ, DIR)).filter((x) => /\.tsx?$/.test(x))) {
      if (/^datos-/.test(f)) continue;
      expect(importados(`${DIR}/${f}`), f).toEqual([]);
    }
  });

  it('el denominador es la serie de «Financiación y déficit» (no una serie propia)', () => {
    const codigo = leer(`${DIR}/datos-escala.ts`);
    expect(codigo).toMatch(/datosFinanciacion\(\)/);
    expect(codigo).toMatch(/complementoMinimos/);
    expect(codigo).toMatch(/sumaPensiones/);
  });
});

describe('neutralidad de la página', () => {
  it('el resumen y los contenidos de la sección no llevan valoraciones, veredictos ni cifras', () => {
    const s = buscarSeccion('escala-del-gasto');
    const textos = [s.titulo, s.tituloNav, s.resumen, ...s.previsto];
    for (const t of textos) {
      expect(valoracionesEn(t), t).toEqual([]);
      expect(veredictosEn(t), t).toEqual([]);
      expect(t, t).not.toMatch(/\d/);
      for (const p of PRIORIDAD) expect(t, t).not.toMatch(p);
    }
  });

  const ficheros = readdirSync(path.join(RAIZ, DIR)).filter(
    (f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f),
  );
  it('hay ficheros que revisar', () => {
    expect(ficheros.length).toBeGreaterThan(8);
  });
  it.each(ficheros)(
    '%s no tiene valoraciones, veredictos ni verbos de prioridad en sus textos',
    (f) => {
      const fuente = leer(`${DIR}/${f}`);
      // Solo el texto entre comillas, plantillas y JSX, no los identificadores.
      const textos = [
        ...fuente.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|>([^<>{}]+)</g),
      ].map((m) => m[1] ?? m[2] ?? m[3] ?? '');
      const todo = textos.join('\n');
      expect(valoracionesEn(todo)).toEqual([]);
      expect(veredictosEn(todo)).toEqual([]);
      for (const p of PRIORIDAD) expect(todo).not.toMatch(p);
      expect(todo).not.toMatch(/Interpretaci[oó]n/);
    },
  );
});
