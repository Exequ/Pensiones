/**
 * Fase RT8: los datos de renta y pobreza por edad (data/sin-publicar/renta-por-edad/) se reproducen
 * byte a byte desde las descargas de data-raw/rt8/, coinciden con las series ya publicadas donde se
 * solapan y ninguna página ni recuento los usa.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ficherosDeDatos } from './lib/catalogo-fuentes.ts';
import { leerEntradasMetodologia } from './lib/entradas-metodologia.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const CARPETA = path.join(RAIZ, 'data/sin-publicar/renta-por-edad');
const salida = mkdtempSync(path.join(tmpdir(), 'rt8-'));

afterAll(() => {
  rmSync(salida, { recursive: true, force: true });
});

interface Fichero {
  series: { id: string; points: { period: string; value: number }[] }[];
}

const valores = (ruta: string, id: string) => {
  const d = JSON.parse(readFileSync(path.join(RAIZ, ruta), 'utf8')) as Fichero;
  const serie = d.series.find((s) => s.id === id);
  expect(serie, `${ruta}#${id}`).toBeDefined();
  return new Map(serie?.points.map((p) => [p.period, p.value]));
};

describe('datos de renta por edad (RT8)', () => {
  it('el ETL reproduce los ficheros byte a byte sin descargar nada', () => {
    const r = spawnSync('python3', ['-I', path.join(RAIZ, 'scripts/etl/rt8_renta_edad.py')], {
      cwd: RAIZ,
      env: { ...process.env, MODO: 'local', SALIDA_RT8: salida },
      encoding: 'utf8',
    });
    expect(r.status, r.stderr).toBe(0);
    const ficheros = readdirSync(CARPETA).sort();
    expect(readdirSync(salida).sort()).toEqual(ficheros);
    for (const f of ficheros)
      expect(readFileSync(path.join(salida, f), 'utf8'), f).toBe(
        readFileSync(path.join(CARPETA, f), 'utf8'),
      );
  });

  it.each([
    [
      'internacional/eurostat-pobreza-edad',
      'riesgo-pobreza-ge65-es',
      'eurostat-pobreza-edad-detalle',
      'pobreza-60-mediana-ge65-es',
    ],
    [
      'internacional/eurostat-pobreza-edad',
      'riesgo-pobreza-total-ue27',
      'eurostat-pobreza-edad-detalle',
      'pobreza-60-mediana-total-ue27',
    ],
    [
      'demografia/ine-ecv-pobreza-edad',
      'riesgo-pobreza-ge65-sin-alquiler',
      'ine-pobreza-edad-detalle',
      'pobreza-60-mediana-ge65',
    ],
    [
      'demografia/ine-ecv-pobreza-edad',
      'riesgo-pobreza-ge65-con-alquiler',
      'ine-pobreza-edad-detalle',
      'pobreza-60-mediana-alquiler-ge65',
    ],
  ])('coincide con la serie publicada %s#%s', (publicado, idPublicado, nuevo, idNuevo) => {
    const antes = valores(`data/${publicado}.json`, idPublicado);
    const ahora = valores(`data/sin-publicar/renta-por-edad/${nuevo}.json`, idNuevo);
    for (const [periodo, valor] of antes) expect(ahora.get(periodo), periodo).toBe(valor);
  });

  it('no entra en la página «Fuentes» ni en los recuentos de «Metodología»', () => {
    expect(ficherosDeDatos(RAIZ).filter((f) => f.includes('sin-publicar'))).toEqual([]);
    expect(
      leerEntradasMetodologia(RAIZ).ficherosData.filter((f) => f.includes('sin-publicar')),
    ).toEqual([]);
  });
});
