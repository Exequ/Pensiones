/**
 * Página «Fuentes» (fase R15): el catálogo, calculado al compilar desde los datos, recoge todas las
 * fuentes de /data y del registro de afirmaciones; cada página citada existe en el enrutador; la
 * tabla de organismos es válida; el resultado es determinista.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SECCIONES } from '../src/modules/secciones.ts';
import { fuenteVisibleEn } from './lib/fuentes-visibles.ts';
import {
  construirCatalogo,
  ficherosDeDatos,
  ficherosDeDatosPorPagina,
  fuentesDeJson,
  paginasDeUbicacion,
  reglasDeOrganismos,
} from './lib/catalogo-fuentes.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const catalogo = construirCatalogo(RAIZ);
const urls = new Set(
  catalogo.organismos.flatMap((o) =>
    o.fuentes.flatMap((f) => [f.url, ...(f.urlsAdicionales ?? [])]),
  ),
);

/** Rutas del enrutador (`src/App.tsx`): las secciones y las páginas generales. */
function rutasDelEnrutador(): Set<string> {
  const app = readFileSync(path.join(RAIZ, 'src/App.tsx'), 'utf8');
  const fijas = [...app.matchAll(/path="([a-z-]+)"/g)].map((m) => m[1] ?? '');
  return new Set([...SECCIONES.map((s) => s.slug), ...fijas]);
}

describe('catálogo de la página «Fuentes»', () => {
  it('recoge todas las fuentes de /data (source, crossCheck y listas de fuentes)', () => {
    const faltan: string[] = [];
    let total = 0;
    for (const f of ficherosDeDatos(RAIZ)) {
      const json: unknown = JSON.parse(readFileSync(path.join(RAIZ, f), 'utf8'));
      for (const fuente of fuentesDeJson(json)) {
        total++;
        if (!urls.has(fuente.url.trim())) faltan.push(`${f}: ${fuente.url}`);
      }
    }
    expect(total).toBeGreaterThan(1000);
    expect(faltan).toEqual([]);
  });

  it('recoge todas las fuentes del registro de afirmaciones', () => {
    const web = JSON.parse(readFileSync(path.join(RAIZ, 'docs/claims-web.json'), 'utf8')) as {
      claims: { fuentes: { url: string }[] }[];
    };
    for (const c of web.claims)
      for (const f of c.fuentes) expect(urls.has(f.url.trim()), f.url).toBe(true);
  });

  it('cada página citada existe en el enrutador', () => {
    const rutas = rutasDelEnrutador();
    for (const o of catalogo.organismos)
      for (const f of o.fuentes)
        for (const p of f.paginas) expect(rutas.has(p), `${f.url}: ${p}`).toBe(true);
  });

  it('cada fuente tiene título, dirección http(s) y fecha AAAA-MM-DD; no hay fuentes en «Otros»', () => {
    for (const o of catalogo.organismos) {
      expect(o.fuentes.length).toBeGreaterThan(0);
      for (const f of o.fuentes) {
        expect(f.titulo.length).toBeGreaterThan(0);
        expect(f.url).toMatch(/^https?:\/\//);
        if (f.fechaConsulta !== null) expect(f.fechaConsulta).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
    expect(catalogo.organismos.some((o) => o.id === 'otros')).toBe(false);
    expect(catalogo.editoresEnOtros).toEqual([]);
  });

  it('las páginas de contenido usan sus ficheros de datos (grafo de importaciones)', () => {
    const porPagina = ficherosDeDatosPorPagina(RAIZ);
    expect(porPagina.get('hucha')?.has('data/sistema/fondo-reserva-series.json')).toBe(true);
    expect(porPagina.get('reformas')?.has('data/normativa/cronologia.json')).toBe(true);
    expect(paginasDeUbicacion('Página «Calcula tu pensión» (Fase 3-A)')).toEqual(['tu-pension']);
  });

  it('la tabla de organismos tiene ids únicos, nombres y expresiones válidas', () => {
    const reglas = reglasDeOrganismos(RAIZ);
    expect(new Set(reglas.map((r) => r.id)).size).toBe(reglas.length);
    for (const r of reglas) {
      expect(r.nombre.length).toBeGreaterThan(0);
      for (const e of r.editores) expect(() => new RegExp(e, 'i')).not.toThrow();
    }
  });

  it('el texto de cada fuente y el nombre de cada organismo son sencillos (fase RF2)', () => {
    const problemas: string[] = [];
    for (const o of catalogo.organismos) {
      for (const t of [o.nombre, ...o.fuentes.map((f) => f.titulo)]) {
        for (const h of fuenteVisibleEn(t)) problemas.push(`${h.nombre}: ${t}`);
      }
    }
    expect(problemas).toEqual([]);
  });

  it('no hay dos fuentes con el mismo texto dentro de un organismo', () => {
    for (const o of catalogo.organismos) {
      const textos = o.fuentes.map((f) => f.titulo);
      expect(new Set(textos).size, o.nombre).toBe(textos.length);
    }
  });

  it('es determinista', () => {
    expect(JSON.stringify(construirCatalogo(RAIZ))).toBe(JSON.stringify(catalogo));
  });
});
