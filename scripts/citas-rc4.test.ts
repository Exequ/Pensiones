/**
 * Fase RC4: citas normativas de las 73 normas que RC2 dejó sin texto en `data-raw/`.
 *  1. Los 73 XML descargados (`data-raw/boe/LEEME-rc4.txt`) existen y su SHA-256 coincide.
 *  2. El comprobador (`scripts/etl/comprobar_citas_rc4.py`) no encuentra ninguna cita que falte ni ninguna
 *     ubicación que no coincida con el encabezado del texto oficial.
 *  3. Cada corrección consta en el texto oficial: revalorización de 2004 y 2005 (art. 2.1), tipos de cotización
 *     de 2014 y 2015 (art. 4.1), prórroga de 2020 (art. 7.2 del RDL 18/2019), anexo único de cinco normas y
 *     disposiciones adicionales del IPREM.
 *  4. Ningún dato de esas normas conserva una ubicación genérica («Artículo sobre el IPREM»…).
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = path.resolve(import.meta.dirname, '..');
const leer = (ruta: string) => readFileSync(path.join(RAIZ, ruta), 'utf8');
const normaEspacios = (t: string) => t.replace(/\s+/g, ' ').trim();

function textoXml(id: string): string {
  const xml = leer(`data-raw/boe/${id}.xml`);
  const cuerpo = xml.slice(Math.max(0, xml.indexOf('</analisis>')));
  const sinEtiquetas = cuerpo
    .replace(/<\/(p|tr|h\d)>/g, '\n')
    .replace(/<\/t[dh]>/g, ' | ')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n)));
  return normaEspacios(sinEtiquetas);
}

function tras(texto: string, encabezado: string, largo = 900): string {
  const i = texto.indexOf(encabezado);
  expect(i, `no consta el encabezado «${encabezado}»`).toBeGreaterThanOrEqual(0);
  return texto.slice(i, i + largo);
}

interface Dato {
  id: string;
  location: string;
  quote?: string;
  source: { docId?: string };
}
const datosDe = (fichero: string): Dato[] =>
  (JSON.parse(leer(`data/parametros/${fichero}.json`)) as { data: Dato[] }).data;
const ubicacionDe = (fichero: string, id: string, docId: string): string | undefined =>
  datosDe(fichero).find((d) => d.id === id && d.source.docId === docId)?.location;

const leeme = leer('data-raw/boe/LEEME-rc4.txt');
const entradas = [...leeme.matchAll(/^(BOE-A-[\d-]+\.xml)\n[\s\S]*?SHA-256: ([0-9a-f]{64})/gm)];

describe('ficheros descargados en la fase RC4', () => {
  it('son 73 y el SHA-256 de cada uno coincide', () => {
    expect(entradas).toHaveLength(73);
    for (const [, nombre, sha] of entradas) {
      const bytes = readFileSync(path.join(RAIZ, 'data-raw/boe', nombre ?? ''));
      expect(createHash('sha256').update(bytes).digest('hex'), nombre).toBe(sha);
    }
  });
});

describe('comprobador de citas de la fase RC4', () => {
  it('todas las citas constan en el texto oficial y ninguna ubicación discrepa', () => {
    const r = spawnSync('python3', ['-I', 'scripts/etl/comprobar_citas_rc4.py'], {
      cwd: RAIZ,
      encoding: 'utf8',
    });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toMatch(/^73 normas, \d+ citas de datos; ubicación: \{'exacta': \d+/);
    expect(r.stdout).toContain('Apartado que no coincide: 0');
    expect(r.stdout).toContain('Título de la fuente distinto del del BOE: 0');
  });

  it('las ubicaciones de /data coinciden con las de entradas/ubicaciones_rc4.json', () => {
    const r = spawnSync('python3', ['-I', 'scripts/etl/ubicaciones_rc4.py', '--comprobar'], {
      cwd: RAIZ,
      encoding: 'utf8',
    });
    expect(r.status, r.stdout + r.stderr).toBe(0);
  });
});

describe('correcciones de la fase RC4', () => {
  it('la revalorización de 2004 y de 2005 está en el artículo 2.1, no en el 3.1', () => {
    const t4 = textoXml('BOE-A-2004-507');
    expect(tras(t4, 'Artículo 2. Importe de la revalorización.')).toContain(
      'causadas con anterioridad al 1 de enero de 2004 y no concurrentes con otras, se revalorizarán el dos por ciento',
    );
    const t5 = textoXml('BOE-A-2004-21839');
    expect(tras(t5, 'Artículo 2. Importe de la revalorización.')).toContain(
      'causadas con anterioridad al 1 de enero de 2005 y no concurrentes con otras, se revalorizarán el dos por ciento',
    );
    expect(ubicacionDe('revalorizacion-general', '2004', 'BOE-A-2004-507')).toBe('Artículo 2.1');
    expect(ubicacionDe('revalorizacion-general', '2005', 'BOE-A-2004-21839')).toBe('Artículo 2.1');
  });

  it('el tipo de cotización de 2014 y de 2015 consta en el apartado 1 del artículo 4, no en una letra a)', () => {
    for (const [id, docId] of [
      ['2014', 'BOE-A-2014-1051'],
      ['2015', 'BOE-A-2015-847'],
    ] as const) {
      const a4 = tras(textoXml(docId), 'Artículo 4. Tipos de cotización.', 400);
      expect(a4).toContain('1. Para las contingencias comunes, el 28,30 por 100');
      expect(a4).not.toMatch(/\ba\) Para las contingencias comunes/);
      expect(ubicacionDe('tipo-cc-empresa', id, docId)).toBe('Artículo 4.1');
      expect(ubicacionDe('tipo-cc-trabajador', id, docId)).toBe('Artículo 4.1');
    }
  });

  it('la prórroga de la base máxima de 2020 está en el artículo 7.2 del RDL 18/2019', () => {
    const a7 = tras(
      textoXml('BOE-A-2019-18611'),
      'Artículo 7. Medidas en materia de Seguridad Social relativas',
      6000,
    );
    expect(a7).toContain(
      '2. Las cuantías del tope máximo y de la base máxima de cotización en el sistema de Seguridad Social serán las establecidas en el artículo 3 del Real Decreto-ley 28/2018',
    );
    expect(ubicacionDe('base-maxima-rg', '2020', 'BOE-A-2019-18611')).toBe(
      'Artículo 7.2 (remite al artículo 3 del RDL 28/2018)',
    );
  });

  it('cinco normas tienen un único anexo, sin numerar, y los datos lo llaman «Anexo»', () => {
    for (const docId of [
      'BOE-A-2009-21052',
      'BOE-A-2013-13763',
      'BOE-A-2014-13680',
      'BOE-A-2015-14272',
      'BOE-A-2020-501',
    ]) {
      const xml = leer(`data-raw/boe/${docId}.xml`);
      const anexos = [
        ...xml.matchAll(/<p[^>]*class="anexo(?:_num)?"[^>]*>\s*ANEXO([^<]*)<\/p>/g),
      ].map((m) => (m[1] ?? '').trim());
      expect(anexos, docId).toEqual(['']);
      for (const fichero of [
        'pension-minima-jubilacion',
        'pension-minima-incapacidad',
        'pension-minima-viudedad',
        'pension-minima-orfandad-familiares',
      ]) {
        const propios = datosDe(fichero).filter((d) => d.source.docId === docId);
        expect(propios.length, `${fichero} ${docId}`).toBeGreaterThan(0);
        for (const d of propios) {
          expect(d.location, d.id).toBe(
            'Anexo (cuadro de cuantías mínimas de las pensiones contributivas)',
          );
        }
      }
    }
  });

  it('el IPREM de cada ley de presupuestos consta en la disposición adicional que dicen los datos', () => {
    const casos: [string, string, string, string][] = [
      ['BOE-A-2004-21688', '2005', 'Disposición adicional decimosexta', 'para 2005'],
      ['BOE-A-2005-21525', '2006', 'Disposición adicional vigésima segunda', 'para 2006'],
      ['BOE-A-2006-22865', '2007', 'Disposición adicional trigésima primera', 'para 2007'],
      ['BOE-A-2008-20744', '2009', 'Disposición adicional vigésima octava', 'para 2009'],
      ['BOE-A-2009-20765', '2010', 'Disposición adicional decimonovena', 'para 2010'],
      ['BOE-A-2010-19703', '2011', 'Disposición adicional decimoctava', 'para 2011'],
      ['BOE-A-2013-13616', '2014', 'Disposición adicional octogésima', 'para 2014'],
      ['BOE-A-2014-13612', '2015', 'Disposición adicional octogésima cuarta', 'para 2015'],
      ['BOE-A-2015-11644', '2016', 'Disposición adicional octogésima cuarta', 'para 2016'],
    ];
    for (const [docId, anio, da, para] of casos) {
      const ordinal = da.replace('Disposición adicional ', '');
      const rotulo = new RegExp(
        `${ordinal}\\. Determinación del indicador público de renta de efectos múltiples \\(IPREM\\) ${para}\\.`,
        'i',
      );
      expect(rotulo.test(textoXml(docId)), `${docId}: ${da}`).toBe(true);
      for (const f of ['iprem-diario', 'iprem-mensual', 'iprem-anual']) {
        expect(ubicacionDe(f, anio, docId), `${f} ${anio}`).toBe(da);
      }
    }
  });

  it('el IPREM de 2008 está en el artículo 1 del RDL 1/2008 y el de 2004 en el artículo 2 del RDL 3/2004', () => {
    expect(tras(textoXml('BOE-A-2008-977'), 'Artículo 1.', 300)).toContain('disposición adicional');
    expect(ubicacionDe('iprem-mensual', '2008', 'BOE-A-2008-977')).toBe('Artículo 1');
    expect(tras(textoXml('BOE-A-2004-12010'), 'Artículo 2.', 200)).toContain('indicador público');
    expect(ubicacionDe('iprem-mensual', '2004', 'BOE-A-2004-12010')).toBe('Artículo 2');
  });
});

describe('vigencia parcial de 2004', () => {
  const t = textoXml('BOE-A-2004-12010');

  it('el RDL 3/2004 eleva el SMI a 490,80 euros/mes del 1 de julio al 31 de diciembre de 2004', () => {
    const a4 = tras(t, 'Artículo 4. Nueva cuantía del salario mínimo interprofesional.', 2600);
    expect(a4).toContain('queda fijado en 16,36 euros/día, 490,80 euros/mes');
    expect(a4).toContain('se aplicarán desde el 1 de julio hasta el 31 de diciembre de 2004');
  });

  it('el IPREM de 2004 rige entre el 1 de julio y el 31 de diciembre de 2004', () => {
    expect(tras(t, 'Artículo 2. Establecimiento de un indicador público', 1600)).toContain(
      'entre el 1 de julio y el 31 de diciembre de 2004, el IPREM tendrá las siguientes cuantías',
    );
  });

  it('los datos de 2004 de SMI e IPREM lo dicen en su nota', () => {
    // Fase RA5: el valor del año es el vigente a 31 de diciembre; la nota da el del primer semestre.
    for (const [f, valor, antes] of [
      ['smi-mensual', 490.8, '460,50 euros/mes'],
      ['smi-diario', 16.36, '15,35 euros/día'],
    ] as const) {
      const d = datosDe(f).find((x) => x.id === '2004') as
        { value?: number; notes?: string; quote?: string } | undefined;
      expect(d?.value, f).toBe(valor);
      expect(t, f).toContain(d?.quote ?? '?');
      expect(d?.notes, f).toContain('Valor vigente a 31 de diciembre');
      expect(d?.notes, f).toContain(`Del 1 de enero al 30 de junio de 2004 rigieron ${antes}`);
      expect(ubicacionDe(f, '2004', 'BOE-A-2004-12010'), f).toBe('Artículo 4.1.a)');
    }
    for (const f of ['iprem-diario', 'iprem-mensual', 'iprem-anual']) {
      const d = datosDe(f).find((x) => x.id === '2004') as { notes?: string } | undefined;
      expect(d?.notes, f).toContain('Rige solo del 1 de julio al 31 de diciembre de 2004');
    }
  });
});

describe('ubicaciones genéricas', () => {
  it('ningún dato de las 73 normas conserva una ubicación sin número', () => {
    const ids = new Set(entradas.map((e) => (e[1] ?? '').replace('.xml', '')));
    const ficheros = [
      'base-maxima-rg',
      'base-minima-rg',
      'iprem-anual',
      'iprem-diario',
      'iprem-mensual',
      'limite-ingresos-complementos-minimos',
      'pension-maxima',
      'pension-minima-incapacidad',
      'pension-minima-jubilacion',
      'pension-minima-orfandad-familiares',
      'pension-minima-viudedad',
      'pnc-importe-anual',
      'revalorizacion-general',
      'smi-diario',
      'smi-mensual',
      'tipo-cc-empresa',
      'tipo-cc-trabajador',
    ];
    let comprobados = 0;
    for (const f of ficheros) {
      for (const d of datosDe(f)) {
        if (d.source.docId && ids.has(d.source.docId)) {
          comprobados += 1;
          expect(d.location, `${f} ${d.id}`).not.toMatch(
            /^(Artículo|Disposición) (sobre|o anexo|de )/i,
          );
        }
      }
    }
    expect(comprobados).toBeGreaterThan(500);
  });
});
