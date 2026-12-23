/**
 * Fase MT2: la revalorización consolidada y los datos de las tarjetas 8 y 13 de «Mitos y realidades» se
 * reproducen byte a byte desde data-raw/ y coinciden con las series ya publicadas donde se solapan.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ArchivoDatos } from '../src/engine/esquema-datos.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const salida = mkdtempSync(path.join(tmpdir(), 'mt2-'));
const leer = (ruta: string) =>
  ArchivoDatos.parse(JSON.parse(readFileSync(path.join(RAIZ, 'data', ruta), 'utf8')));
const ultimo = (ruta: string, id: string): number => {
  const punto = leer(ruta)
    .series?.find((s) => s.id === id)
    ?.points.at(-1);
  if (punto === undefined) throw new Error(`Falta ${ruta}#${id}`);
  return punto.value;
};

afterAll(() => {
  rmSync(salida, { recursive: true, force: true });
});

describe('datos de la fase MT2', () => {
  it.each([
    [
      'mt2_actuarial.py',
      [
        'parametros/revalorizacion-consolidada.json',
        'normativa/revalorizacion-2018-compensacion.json',
        'normativa/revalorizacion-2013-tramos.json',
        'internacional/eurostat-renta-mediana-mayores.json',
        'internacional/eurostat-pobreza-sensibilidad.json',
        'internacional/medidas-pobreza-mayores.json',
        'demografia/ine-ecv-pobreza-escalas.json',
        'demografia/ine-ecv-vivienda-propia-sin-padres.json',
      ],
    ],
    ['r11_garvey.py', ['sistema/garvey-balance-actuarial.json']],
  ])('%s reproduce sus ficheros byte a byte', (script, ficheros) => {
    const r = spawnSync('python3', ['-I', path.join(RAIZ, 'scripts/etl', script)], {
      cwd: RAIZ,
      env: { ...process.env, SALIDA_MT2: salida },
      encoding: 'utf8',
    });
    expect(r.status, r.stderr).toBe(0);
    for (const f of ficheros)
      expect(readFileSync(path.join(salida, f), 'utf8'), f).toBe(
        readFileSync(path.join(RAIZ, 'data', f), 'utf8'),
      );
  });

  it('las huellas del LEEME son las de los ficheros', () => {
    const carpeta = path.join(RAIZ, 'data-raw/mt2');
    const leeme = readFileSync(path.join(carpeta, 'LEEME.txt'), 'utf8');
    for (const f of [
      'eurostat-ilc_di03.json',
      'eurostat-ilc_li02.json',
      'eurostat-ilc_li45.json',
      'eurostat-glosario-arope.html',
      'eurostat-glosario-riesgo-pobreza.html',
      'eurostat-glosario-renta-equivalente.html',
      'ine-ecv-escalas.csv',
      'icae-wp-2105-garvey-et-al.pdf',
      'ideas-garvey-2023.html',
      '../boe/BOE-A-2018-9268.xml',
    ]) {
      const huella = createHash('sha256')
        .update(readFileSync(path.join(carpeta, f)))
        .digest('hex');
      expect(leeme, f).toContain(`SHA-256: ${huella}`);
    }
  });

  it('la tarjeta 13 toma del documento de 2021 solo lo que no figura en el artículo de 2023 (fase MT3)', () => {
    const datos = leer('sistema/garvey-balance-actuarial.json').data ?? [];
    const valor = (id: string) => Number(datos.find((d) => d.id === id)?.value);
    expect(
      datos.filter((d) => !d.source.title.includes('Public Money & Management')).map((d) => d.id),
    ).toEqual([
      'criterio-solvencia',
      'solvencia-2018-revalorizacion-0-25',
      'solvencia-2018-revalorizacion-0-5',
      'solvencia-2018-revalorizacion-1',
      'solvencia-2018-revalorizacion-2',
    ]);
    for (const anio of ['2014', '2018'])
      expect(valor(`activos-${anio}`) / valor(`compromisos-${anio}`)).toBeCloseTo(
        valor(`indicador-solvencia-${anio}`),
        4,
      );
    for (const total of ['activos', 'compromisos'])
      expect(((valor(`${total}-2018`) / valor(`${total}-2014`)) ** (1 / 4) - 1) * 100).toBeCloseTo(
        valor(`crecimiento-${total}`),
        2,
      );
  });

  it('la serie consolidada solo cambia 2018 y 2021 respecto a la subida inicial', () => {
    const general = leer('parametros/revalorizacion-general.json').data ?? [];
    const consolidada = leer('parametros/revalorizacion-consolidada.json').data ?? [];
    expect(consolidada.map((d) => d.period)).toEqual(general.map((d) => d.period));
    const distintos = consolidada.filter((d, i) => d.value !== general[i]?.value);
    expect(distintos.map((d) => [d.period, d.value])).toEqual([
      ['2018', 1.7],
      ['2021', 2.5],
    ]);
  });

  it('con la escala de Eurostat, los microdatos dan las tasas publicadas, a una décima como mucho', () => {
    for (const umbral of [50, 60])
      for (const grupo of ['total', 'menos18', 'ge65', 'ge75'])
        expect(
          Math.abs(
            ultimo(
              'demografia/ine-ecv-pobreza-escalas.json',
              `riesgo-pobreza-ocde-modificada-${String(umbral)}-${grupo}`,
            ) -
              ultimo(
                'internacional/eurostat-pobreza-sensibilidad.json',
                `riesgo-pobreza-${String(umbral)}-${grupo}-es`,
              ),
          ),
          `${String(umbral)} ${grupo}`,
        ).toBeLessThanOrEqual(0.1);
  });

  it('el umbral del 60 % da las mismas tasas que la serie de Eurostat que ya se publicaba', () => {
    for (const grupo of ['ge65', 'total'])
      expect(
        ultimo('internacional/eurostat-pobreza-sensibilidad.json', `riesgo-pobreza-60-${grupo}-es`),
      ).toBe(ultimo('internacional/eurostat-pobreza-edad.json', `riesgo-pobreza-${grupo}-es`));
  });
});
