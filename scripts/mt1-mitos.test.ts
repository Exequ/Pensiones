/**
 * Fase MT1: los datos de las tarjetas 8 y 11 de «Mitos y realidades» se reproducen byte a byte desde
 * data-raw/ y coinciden con las series ya publicadas donde se solapan.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ArchivoDatos } from '../src/engine/esquema-datos.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const salida = mkdtempSync(path.join(tmpdir(), 'mt1-'));
const FICHEROS = [
  'demografia/ine-ecv-pobreza-grupos-edad.json',
  'demografia/ine-ecv-vivienda-propia-edad.json',
  'internacional/eurostat-pobreza-tramos-mayores.json',
  'normativa/revalorizacion-2021-compensacion.json',
  'sistema/pension-y-salario-medios.json',
];
const leer = (ruta: string) =>
  ArchivoDatos.parse(JSON.parse(readFileSync(path.join(RAIZ, 'data', ruta), 'utf8')));
const puntos = (ruta: string, id: string) => {
  const serie = leer(ruta).series?.find((s) => s.id === id);
  expect(serie, `${ruta}#${id}`).toBeDefined();
  return new Map(serie?.points.map((p) => [p.period, p.value]));
};

afterAll(() => {
  rmSync(salida, { recursive: true, force: true });
});

describe('datos de la fase MT1', () => {
  it('el ETL reproduce los ficheros byte a byte', () => {
    const r = spawnSync('python3', ['-I', path.join(RAIZ, 'scripts/etl/mt1_mitos.py')], {
      cwd: RAIZ,
      env: { ...process.env, SALIDA_MT1: salida },
      encoding: 'utf8',
    });
    expect(r.status, r.stderr).toBe(0);
    for (const f of FICHEROS)
      expect(readFileSync(path.join(salida, f), 'utf8'), f).toBe(
        readFileSync(path.join(RAIZ, 'data', f), 'utf8'),
      );
  });

  it('las huellas del LEEME son las de los ficheros', () => {
    const carpeta = path.join(RAIZ, 'data-raw/mt1');
    const leeme = readFileSync(path.join(carpeta, 'LEEME.txt'), 'utf8');
    for (const f of [
      'bde-be2421.csv',
      'bde-a2421.pdf',
      'ine-etcl14396.json',
      'ine-ecv-9994.json',
      'ine-ecv-agregado.csv',
    ]) {
      const huella = createHash('sha256')
        .update(readFileSync(path.join(carpeta, f)))
        .digest('hex');
      expect(leeme, f).toContain(`SHA-256: ${huella}`);
    }
  });

  it.each([
    ['ge65-sin-alquiler', 'demografia/ine-ecv-pobreza-edad.json'],
    ['total-sin-alquiler', 'demografia/ine-ecv-pobreza-edad.json'],
    ['ge65-con-alquiler', 'demografia/ine-ecv-pobreza-edad.json'],
  ])('riesgo de pobreza %s: igual que la serie que ya se publicaba', (id, publicada) => {
    expect(puntos('demografia/ine-ecv-pobreza-grupos-edad.json', `riesgo-pobreza-${id}`)).toEqual(
      puntos(publicada, `riesgo-pobreza-${id}`),
    );
  });

  it('el IPC medio coincide con el índice medio anual del motor desde su primer año', () => {
    const medio = puntos('sistema/pension-y-salario-medios.json', 'ipc-medio');
    for (const d of leer('parametros/ipc-indice-medio-anual.json').data ?? [])
      expect(medio.get(d.period), d.period).toBeCloseTo(Number(d.value), 2);
  });

  it('años completos desde 2000 y sin huecos en las tres medias', () => {
    const anios = Array.from({ length: 26 }, (_, i) => String(2000 + i));
    for (const id of ['pension-media-en-vigor', 'salario-medio', 'ipc-medio'])
      expect([...puntos('sistema/pension-y-salario-medios.json', id).keys()], id).toEqual(anios);
  });

  it('la revalorización inicial más la diferencia abonada dan el porcentaje compensado de 2021', () => {
    const de = (ruta: string, id: string) =>
      Number(leer(ruta).data?.find((d) => d.id === id)?.value);
    const norma = 'normativa/revalorizacion-2021-compensacion.json';
    expect(
      de('parametros/revalorizacion-general.json', '2021') + de(norma, 'diferencia-2021'),
    ).toBeCloseTo(de(norma, 'ipc-medio-compensado-2021'), 10);
    expect(de('parametros/revalorizacion-general.json', '2022')).toBe(
      de(norma, 'ipc-medio-compensado-2021'),
    );
  });
});
