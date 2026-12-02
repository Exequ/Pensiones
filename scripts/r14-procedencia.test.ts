/**
 * Fase R14: procedencia de los ficheros de /data que leen los apartados nuevos de «Cotizantes y
 * pensionistas». Cada fichero tiene fuente, fecha y confianza; las notas citadas llevan cita y
 * ubicación; `datos-r14.ts` importa exactamente los ficheros de `FICHEROS_R14` y los cuerpos no
 * importan /data.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ArchivoDatos, ArchivoTabla } from '../src/engine/esquema-datos.ts';
import { FICHEROS_R14 } from '../src/modules/cotizantes-y-pensionistas/r14/ficheros-r14.ts';

const RAIZ = path.resolve(__dirname, '..');
const leer = (f: string): string => readFileSync(path.join(RAIZ, f), 'utf-8');

describe('fase R14: procedencia', () => {
  it.each(FICHEROS_R14.map((f) => [f]))('%s tiene fuente, fecha de descarga y confianza', (f) => {
    const json: unknown = JSON.parse(leer(f));
    const tabla = ArchivoTabla.safeParse(json);
    if (tabla.success) {
      expect(tabla.data.fetchedAt).toBeTruthy();
      return;
    }
    const archivo = ArchivoDatos.parse(json);
    for (const s of archivo.series ?? []) expect(s.source.url).toMatch(/^https?:/);
    for (const d of archivo.data ?? []) {
      expect(d.source.url).toMatch(/^https?:/);
      expect(d.quote, d.id).toBeTruthy();
      expect(d.location, d.id).toBeTruthy();
    }
  });

  it('datos-r14 importa exactamente los ficheros de la lista', () => {
    const codigo = leer('src/modules/cotizantes-y-pensionistas/r14/datos-r14.ts');
    const importados = [...codigo.matchAll(/from '(?:\.\.\/)+(data\/[^']+?)(?:\?raw)?'/g)]
      .map((m) => m[1] ?? '')
      .filter((f) => f.endsWith('.json'));
    expect(importados.sort()).toEqual([...FICHEROS_R14].sort());
  });

  it('solo datos-r14 importa /data en los apartados de la fase', () => {
    for (const f of ['CuerpoSerieLarga', 'CuerpoNacionalidad', 'CuerpoSustitucion', 'Secciones']) {
      expect(leer(`src/modules/cotizantes-y-pensionistas/r14/${f}.tsx`)).not.toMatch(/data\//);
    }
  });
});
