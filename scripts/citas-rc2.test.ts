/**
 * Fase RC2: citas normativas comprobadas en el texto oficial del BOE.
 *  1. Los ficheros descargados en la fase (`data-raw/boe/LEEME-rc2.txt`) existen y su SHA-256 coincide.
 *  2. Cada cita corregida o comprobada consta, con su número de artículo o disposición, en el texto
 *     oficial: RDL 28/2012, Ley 17/2012, RDL 3/2026 (art. 2.1), Ley 3/2017, RDL 3/2021, Ley 23/2013 y las
 *     ubicaciones exactas de los límites de percepción y del IPREM.
 *  3. Los datos y la cronología de /data llevan esas ubicaciones.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = path.resolve(import.meta.dirname, '..');
const leer = (ruta: string) => readFileSync(path.join(RAIZ, ruta), 'utf8');
const normaEspacios = (t: string) => t.replace(/\s+/g, ' ').trim();

/** Texto de un XML del BOE (`diario_boe/xml.php`) sin etiquetas, con los espacios normalizados. */
function textoXml(id: string): string {
  const xml = leer(`data-raw/boe/${id}.xml`);
  const cuerpo = xml.slice(Math.max(0, xml.indexOf('</analisis>')));
  const sinEtiquetas = cuerpo
    .replace(/<\/(p|tr|h\d)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n)));
  return normaEspacios(sinEtiquetas);
}

/** El trozo de texto que sigue a un encabezado (hasta `largo` caracteres). */
function tras(texto: string, encabezado: string, largo = 1500): string {
  const i = texto.indexOf(encabezado);
  expect(i, `no consta el encabezado «${encabezado}»`).toBeGreaterThanOrEqual(0);
  return texto.slice(i, i + largo);
}

describe('ficheros descargados en la fase RC2', () => {
  const leeme = leer('data-raw/boe/LEEME-rc2.txt');
  const entradas = [
    ...leeme.matchAll(/^(BOE-A-[\d-]+\.(?:xml|txt))\n[\s\S]*?SHA-256: ([0-9a-f]{64})/gm),
  ];

  it('hay al menos las 3 normas pedidas y el SHA-256 de cada fichero coincide', () => {
    const nombres = entradas.map((e) => e[1]);
    for (const id of ['BOE-A-2012-14695.xml', 'BOE-A-2012-15651.xml', 'BOE-A-2012-14695.txt']) {
      expect(nombres).toContain(id);
    }
    expect(entradas.length).toBeGreaterThanOrEqual(20);
    for (const [, nombre, sha] of entradas) {
      const bytes = readFileSync(path.join(RAIZ, 'data-raw/boe', nombre ?? ''));
      expect(createHash('sha256').update(bytes).digest('hex'), nombre).toBe(sha);
    }
  });
});

describe('RDL 28/2012 (BOE-A-2012-14695)', () => {
  const t = textoXml('BOE-A-2012-14695');

  it('el artículo segundo deja sin efecto la actualización de 2012 y suspende la revalorización de 2013', () => {
    const a2 = tras(t, 'Artículo segundo. Actualización y revalorización de pensiones.');
    expect(a2).toContain(
      'Uno. Se deja sin efecto para el ejercicio 2012 la actualización de las pensiones',
    );
    expect(a2).toContain('apartado 1.2 del artículo 48');
    expect(a2).toContain(
      'Dos. Se suspende para el ejercicio 2013 la aplicación de lo previsto en el apartado 1.1 del artículo 48',
    );
  });

  it('la disposición adicional segunda fija el uno por ciento de 2013 y el dos por ciento hasta 1.000 euros', () => {
    const da = tras(t, 'Disposición adicional segunda. Incremento de pensiones.', 900);
    expect(da).toContain('se incrementarán en 2013 un uno por ciento');
    expect(da).toContain('cuantía legalmente establecida a 31 de diciembre de 2012');
    expect(da).toContain(
      'que no superen los 1.000 euros mensuales o 14.000 euros en cómputo anual',
    );
    expect(da).toContain('se incrementarán en el dos por ciento');
  });

  it('la entrada en vigor es el día de la publicación (1-12-2012, disposición final tercera)', () => {
    const df = tras(t, 'Disposición final tercera. Entrada en vigor.', 300);
    expect(df).toContain(
      'entrará en vigor el día de su publicación en el «Boletín Oficial del Estado»',
    );
    expect(leer('data-raw/boe/BOE-A-2012-14695.xml')).toContain('<fecha_publicacion>20121201<');
  });

  it('la cronología recoge esos artículos y esa entrada en vigor, con el texto plano descargado', () => {
    const cron = JSON.parse(leer('data/normativa/cronologia.json')) as {
      normas: {
        id: string;
        entradaEnVigor: {
          fecha: string | null;
          base: string;
          cita: string | null;
          ubicacion: string;
        };
        textoDescargado?: string;
        cambios: { articulos: string; evidencia: string }[];
      }[];
    };
    const n = cron.normas.find((x) => x.id === 'rdl-28-2012');
    expect(n?.entradaEnVigor.fecha).toBe('2012-12-01');
    expect(n?.entradaEnVigor.base).toBe('disposicion-final');
    expect(n?.entradaEnVigor.ubicacion).toMatch(/^Disposición final tercera/);
    expect(n?.cambios[0]?.articulos).toBe(
      'Artículo segundo, apartados Uno y Dos; disposición adicional segunda',
    );
    expect(n?.textoDescargado).toBe('data-raw/boe/BOE-A-2012-14695.txt');
    const plano = normaEspacios(leer('data-raw/boe/BOE-A-2012-14695.txt'));
    expect(plano).toContain(normaEspacios(n?.entradaEnVigor.cita ?? '\0'));
    expect(plano).toContain(normaEspacios(n?.cambios[0]?.evidencia ?? '\0'));
  });
});

describe('Ley 17/2012 de PGE 2013 (BOE-A-2012-15651)', () => {
  const t = textoXml('BOE-A-2012-15651');

  it('los artículos 39 y 43.Uno recogen el uno por ciento de 2013', () => {
    expect(tras(t, 'Artículo 39. Revalorización de pensiones.', 400)).toContain(
      'experimentarán en 2013 con carácter general un incremento del 1 por ciento',
    );
    expect(
      tras(
        t,
        'Artículo 43. Incremento y modificación de los valores de las pensiones públicas.',
        500,
      ),
    ).toContain(
      'experimentarán en el año 2013 un incremento del 1 por ciento, de conformidad con lo dispuesto en el artículo 39',
    );
  });

  it('el artículo 42.Uno limita el señalamiento inicial a 2.548,12 euros mensuales', () => {
    expect(
      tras(t, 'Artículo 42. Limitación del señalamiento inicial de las pensiones públicas.', 700),
    ).toContain(
      'no podrá superar, durante el año 2013, la cuantía íntegra de 2.548,12 euros mensuales',
    );
  });

  it('el IPREM de 2013 está en una disposición adicional (la octogésima segunda)', () => {
    const i = t.indexOf(
      '[precepto]Octogésima segunda. Determinación del indicador público de renta de efectos múltiples',
    );
    expect(i).toBeGreaterThan(t.indexOf('DISPOSICIONES ADICIONALES'));
    expect(t.slice(i, i + 700)).toContain('El IPREM mensual, 532,51 euros');
  });

  it('el RDL 29/2012 la cita con un número erróneo (27/2012) y el número oficial es el 17/2012', () => {
    const rdl29 = normaEspacios(leer('data-raw/boe/BOE-A-2012-15764.txt'));
    expect(rdl29).toContain(
      'De conformidad con la Ley 27/2012, de 27 de diciembre, de Presupuestos Generales del Estado para el año 2013',
    );
    expect(leer('data-raw/boe/BOE-A-2012-15651.xml')).toContain('<numero_oficial>17/2012<');
  });
});

describe('RDL 3/2026, artículo 2.1 (BOE-A-2026-2548)', () => {
  it('fija el 2,7 por ciento de 2026 y el límite de la cuantía inicial está en el artículo 1', () => {
    const t = normaEspacios(leer('data-raw/boe/BOE-A-2026-2548.txt'));
    const a2 = tras(
      t,
      'Artículo 2. Revalorización de las pensiones y de otras prestaciones públicas.',
      900,
    );
    expect(a2).toContain(
      '1. Las pensiones abonadas por el sistema de la Seguridad Social, en su modalidad contributiva',
    );
    expect(a2).toContain(
      'se revalorizarán en 2026 con carácter general el 2,7 por ciento respecto del importe que tuvieran a 31 de diciembre de 2025',
    );
    expect(
      tras(t, 'Artículo 1. Límite de la cuantía inicial de las pensiones públicas.', 400),
    ).toContain('será de 3.359,60 euros mensuales');
  });
});

describe('otras citas corregidas', () => {
  it('Ley 3/2017: el IPREM está en la disposición adicional centésima séptima', () => {
    const t = textoXml('BOE-A-2017-7387');
    expect(
      tras(
        t,
        'Disposición adicional centésima séptima. Determinación del indicador público de renta de efectos múltiples',
        700,
      ),
    ).toContain('El IPREM mensual, 537,84 euros');
  });

  it('RDL 3/2021: el artículo 1 reescribe el artículo 60 del TRLGSS y el 2 la DA 18.ª de Clases Pasivas', () => {
    const t = textoXml('BOE-A-2021-1529');
    expect(
      tras(
        t,
        'Artículo 1. Modificación del texto refundido de la Ley General de la Seguridad Social',
        700,
      ),
    ).toContain('Uno. Se da nueva redacción al artículo 60');
    expect(
      tras(
        t,
        'Artículo 2. Modificación del texto refundido de la Ley de Clases Pasivas del Estado',
        800,
      ),
    ).toContain('Se da nueva redacción a la disposición adicional decimoctava');
  });

  it('Ley 23/2013: la aplicación desde 2019 está en la disposición final quinta, apartado 2', () => {
    const t = textoXml('BOE-A-2013-13617');
    const df = tras(t, 'Disposición final quinta. Entrada en vigor.', 500);
    expect(df).toContain(
      '2. El factor de sostenibilidad se aplicará a las pensiones de jubilación del sistema de la Seguridad Social que se causen a partir del 1 de enero de 2019',
    );
  });

  it('RDL 28/2018 (art. 1.1), RD 46/2021 (art. 3.2) y RDL 20/2011 (anexo I) fijan los límites de percepción', () => {
    expect(
      tras(
        textoXml('BOE-A-2018-17992'),
        'Artículo 1. Normas sobre determinación y revalorización de pensiones',
        3000,
      ),
    ).toContain(
      'El límite máximo establecido para la percepción de pensiones públicas para 2019 será de 2.659,41 euros mensuales',
    );
    expect(
      tras(textoXml('BOE-A-2021-1135'), 'Artículo 3. Importe de la revalorización.', 800),
    ).toContain(
      '2. El importe de la pensión, una vez revalorizada, estará limitado a la cantidad de 2.707,49 euros',
    );
    const rdl20 = textoXml('BOE-A-2011-20638');
    expect(rdl20.indexOf('Límite máximo de percepción de pensión pública')).toBeGreaterThan(
      rdl20.lastIndexOf('ANEXO I'),
    );
  });
});

describe('las ubicaciones de /data coinciden con el texto oficial', () => {
  type Dato = { id: string; location?: string; source: { docId?: string } };
  const dato = (fichero: string, id: string): Dato => {
    const d = JSON.parse(leer(`data/parametros/${fichero}.json`)) as { data: Dato[] };
    const x = d.data.find((e) => e.id === id);
    expect(x, `${fichero}#${id}`).toBeDefined();
    return x as Dato;
  };

  it.each([
    ['iprem-diario', '2013', 'BOE-A-2012-15651', 'Disposición adicional octogésima segunda'],
    ['iprem-mensual', '2013', 'BOE-A-2012-15651', 'Disposición adicional octogésima segunda'],
    ['iprem-anual', '2013', 'BOE-A-2012-15651', 'Disposición adicional octogésima segunda'],
    ['iprem-diario', '2017', 'BOE-A-2017-7387', 'Disposición adicional centésima séptima'],
    ['iprem-mensual', '2017', 'BOE-A-2017-7387', 'Disposición adicional centésima séptima'],
    ['iprem-anual', '2017', 'BOE-A-2017-7387', 'Disposición adicional centésima séptima'],
    ['pension-maxima', '2013', 'BOE-A-2012-15651', 'Artículo 42.Uno'],
    ['pension-maxima', '2019', 'BOE-A-2018-17992', 'Artículo 1.1'],
    ['pension-maxima', '2021', 'BOE-A-2021-1135', 'Artículo 3.2'],
    ['pension-maxima', '2026', 'BOE-A-2026-2548', 'Artículo 1'],
    ['pension-maxima', '2012', 'BOE-A-2011-20638', 'Anexo I'],
    ['pnc-importe-anual', '2012', 'BOE-A-2011-20638', 'Anexo I'],
    ['pnc-importe-anual', '2019', 'BOE-A-2018-17992', 'Anexo I'],
    ['revalorizacion-general', '2019', 'BOE-A-2018-17992', 'Artículo 1.1'],
    ['revalorizacion-general', '2026', 'BOE-A-2026-2548', 'Artículo 2.1'],
  ])('%s %s', (fichero, id, docId, ubicacion) => {
    const d = dato(fichero, id);
    expect(d.source.docId).toBe(docId);
    expect(d.location).toBe(ubicacion);
  });

  it('el dato de 2013 explica con precisión qué dispuso el RDL 28/2012', () => {
    const notas = (dato('revalorizacion-general', '2013') as Dato & { notes: string }).notes;
    expect(notas).toContain('art. 2.Uno');
    expect(notas).toContain('art. 2.Dos');
    expect(notas).toContain('disp. adic. 2.ª');
    expect(notas).toContain('arts. 39 y 43.Uno');
  });
});
