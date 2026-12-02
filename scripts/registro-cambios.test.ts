/**
 * «Registro de cambios» (fase R15): el fichero editable cumple su esquema, cada página citada existe
 * en el enrutador, los textos están escritos para quien visita la web (sin nombres internos de
 * fases ni de ficheros) y la fecha de cada entrada coincide con la de la fusión de las solicitudes
 * de cambio que cita (fecha del commit de fusión en `main`, en UTC, según `git log`).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RegistroCambios } from '../src/engine/registro-cambios.ts';
import { SECCIONES } from '../src/modules/secciones.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const registro = RegistroCambios.parse(
  JSON.parse(
    readFileSync(path.join(RAIZ, 'src/contenido/registro-cambios/registro-cambios.json'), 'utf8'),
  ),
);

/** Fecha (UTC) de cada commit cuyo título termina en «(#N)»: los de fusión de las solicitudes. */
function fechasDeFusion(): Map<number, string> {
  const salida = execFileSync(
    'git',
    ['log', '--format=%cd%x09%s', '--date=format-local:%Y-%m-%d', 'HEAD'],
    { cwd: RAIZ, encoding: 'utf8', env: { ...process.env, TZ: 'UTC' } },
  );
  const fechas = new Map<number, string>();
  for (const linea of salida.split('\n')) {
    const m = /^(\d{4}-\d{2}-\d{2})\t.*\(#(\d+)\)$/.exec(linea);
    if (m?.[1] && m[2] && !fechas.has(Number(m[2]))) fechas.set(Number(m[2]), m[1]);
  }
  return fechas;
}

describe('registro de cambios', () => {
  it('cada página citada existe en el enrutador', () => {
    const app = readFileSync(path.join(RAIZ, 'src/App.tsx'), 'utf8');
    const rutas = new Set([
      '/',
      ...SECCIONES.map((s) => `/${s.slug}`),
      ...[...app.matchAll(/path="([a-z-]+)"/g)].map((m) => `/${m[1] ?? ''}`),
    ]);
    for (const e of registro.entradas)
      for (const p of e.paginas) expect(rutas.has(p), `${e.fecha}: ${p}`).toBe(true);
  });

  it('los textos son para quien visita la web: sin fases, ficheros, herramientas ni cifras', () => {
    for (const e of registro.entradas) {
      expect(e.texto).not.toMatch(/\bfases?\b|\b(R\d+[a-z]?|RC|RL|RA|RI|M\d)\b/);
      expect(e.texto).not.toMatch(/\.(json|ts|tsx|md|py)\b|\/data|docs\/|scripts\//);
      expect(e.texto).not.toMatch(/claude|github|commit|repositorio/i);
      expect(e.texto).not.toMatch(/(^|\s)PR(\s|$)/);
      expect(e.texto).not.toMatch(/\d/);
    }
  });

  it('la fecha de cada entrada coincide con la de la fusión de sus solicitudes de cambio', () => {
    const fechas = fechasDeFusion();
    expect(fechas.size).toBeGreaterThan(0);
    for (const e of registro.entradas) {
      for (const pr of e.prs ?? []) {
        expect(fechas.get(pr), `entrada del ${e.fecha}: solicitud ${String(pr)}`).toBe(e.fecha);
      }
    }
  });

  it('las entradas van de la más reciente a la más antigua en el fichero', () => {
    const fechas = registro.entradas.map((e) => e.fecha);
    expect([...fechas].sort().reverse()).toEqual(fechas);
  });
});
