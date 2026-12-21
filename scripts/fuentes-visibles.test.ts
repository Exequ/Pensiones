/**
 * Fuentes sencillas (fase RF1, `scripts/lib/fuentes-visibles.ts`): el detector con sus muestras y todas las
 * fuentes de `/data` pasadas por el formateador común (`src/engine/fuente-corta.ts`). Las rutas
 * renderizadas se recorren en `src/app/voz-rutas.test.tsx`.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { articulosDe, fuenteCorta } from '../src/engine/fuente-corta.ts';
import {
  EXCEPCIONES_FUENTES_VISIBLES,
  EXCEPCIONES_TEMPORALES_FUENTES,
  MAX_CARACTERES_FUENTE,
  PATRONES_FUENTE_DETALLADA,
  fuenteVisibleEn,
} from './lib/fuentes-visibles.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');

/** Textos de fuente detallados que se quitaron en la fase RF1: deben seguir marcándose. */
const DETALLADOS: readonly string[] = [
  'General government expenditure by function (COFOG) (gov_10a_exp)',
  'Gross domestic product (GDP) and main components (nama_10_gdp), B1GQ, precios corrientes',
  'Índice de Precios de Consumo (IPC). Nacional, índice general (serie IPC290751, base 2025)',
  'Estadística de Migraciones (tabla 24282)',
  'Estadística Continua de Población, tabla 59585',
  'Pensionistas: serie histórica de pensionistas y pensiones (hoja «Pnes y ptas»)',
  'Anexo al informe económico-financiero (Cuadro I.3: evolución de las bases)',
  'Fondo de Reserva: informes anuales (tabla «Reserve Fund general performance»)',
  'Informe, gráfico 3.2',
  'Informe del Tribunal de Cuentas, pág. 45',
  'Boletín de Estadísticas Laborales: PEN-31 cuantías máxima y mínima',
  'Real Decreto Legislativo 8/2015 (BOE-A-2015-11724)',
  `Informe ${'muy '.repeat(40)}largo`,
  'Pensions at a Glance: flujo SDMX DSD_PAG@DF_PAG',
  'Tabla 29 del documento',
  'Texto cortado…',
];

/** Textos que se conservan: nombre del organismo y del conjunto de datos, también con «tablas de mortalidad». */
const CORTOS: readonly string[] = [
  'Eurostat, gasto de las Administraciones Públicas por función (COFOG)',
  'Instituto Nacional de Estadística (INE), proyecciones de población',
  'Comisión Europea, Informe sobre el envejecimiento 2024',
  'Real Decreto Legislativo 8/2015, texto refundido de la Ley General de la Seguridad Social',
  'Instituto Nacional de Estadística (INE), tablas de mortalidad',
  'Seguridad Social, pensiones contributivas en vigor',
  'Elaboración propia, modelo de cobrado frente a cotizado (M7)',
];

describe('detector de fuentes detalladas (fase RF1)', () => {
  it('marca cada texto detallado que se quitó', () => {
    for (const texto of DETALLADOS) {
      expect(fuenteVisibleEn(texto).length, texto).toBeGreaterThan(0);
    }
  });

  it('cada patrón tiene al menos una muestra que marca', () => {
    for (const { nombre } of PATRONES_FUENTE_DETALLADA) {
      const marcadas = DETALLADOS.filter((t) =>
        fuenteVisibleEn(t).some((h) => h.nombre === nombre),
      );
      expect(marcadas.length, `el patrón «${nombre}» no tiene ninguna muestra`).toBeGreaterThan(0);
    }
  });

  it('el límite de longitud es de 140 caracteres', () => {
    expect(MAX_CARACTERES_FUENTE).toBe(140);
    expect(fuenteVisibleEn('x'.repeat(140))).toEqual([]);
    expect(fuenteVisibleEn('x'.repeat(141)).length).toBe(1);
  });

  it('no marca el organismo y el conjunto de datos en forma corta', () => {
    for (const texto of CORTOS) expect(fuenteVisibleEn(texto), texto).toEqual([]);
  });

  it('una excepción justificada exime solo el fragmento que declara', () => {
    const exencion = [
      {
        fragmento: 'Tabla 29 de la Comisión',
        motivo: 'Título literal de una publicación de prueba.',
      },
    ];
    const texto = 'Organismo, Tabla 29 de la Comisión';
    expect(fuenteVisibleEn(texto, []).length).toBeGreaterThan(0);
    expect(fuenteVisibleEn(texto, exencion)).toEqual([]);
    expect(fuenteVisibleEn(`${texto}, tabla 12`, exencion).length).toBeGreaterThan(0);
  });

  it('las excepciones llevan motivo; las temporales, ámbito y «pendiente de RF2»', () => {
    for (const e of [...EXCEPCIONES_FUENTES_VISIBLES, ...EXCEPCIONES_TEMPORALES_FUENTES]) {
      expect(e.motivo.length).toBeGreaterThan(20);
    }
    for (const e of EXCEPCIONES_TEMPORALES_FUENTES) {
      expect(e.pendiente).toBe('RF2');
      expect(e.ambito).toMatch(/^\//);
    }
  });
});

interface FuenteDeDatos {
  readonly title: string;
  readonly publisher: string;
}

/** Pares (organismo, ubicación) de todos los datos de `/data` que llevan `location`. */
const UBICACIONES = new Map<string, { publisher: string; location: string }>();

function ficherosJson(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = path.join(dir, nombre);
    if (statSync(ruta).isDirectory()) return ficherosJson(ruta);
    return ruta.endsWith('.json') ? [ruta] : [];
  });
}

/** Pares (título, organismo) distintos de todos los `source` de `/data` y de `docs/claims*.json`. */
function fuentesDeData(): Map<string, FuenteDeDatos> {
  const pares = new Map<string, FuenteDeDatos>();
  const recorrer = (v: unknown): void => {
    if (Array.isArray(v)) {
      v.forEach(recorrer);
    } else if (v !== null && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      const s = o['source'];
      if (
        s !== null &&
        typeof s === 'object' &&
        typeof (s as FuenteDeDatos).title === 'string' &&
        typeof (s as FuenteDeDatos).publisher === 'string'
      ) {
        const { title, publisher } = s as FuenteDeDatos;
        pares.set(`${title}|${publisher}`, { title, publisher });
        if (typeof o['location'] === 'string') {
          UBICACIONES.set(`${publisher}|${o['location']}`, { publisher, location: o['location'] });
        }
      }
      Object.values(o).forEach(recorrer);
    }
  };
  // También las fuentes de las afirmaciones (`docs/claims*.json`), que recoge el catálogo de «Fuentes».
  for (const f of ['docs/claims-web.json', 'docs/claims.json']) {
    recorrer(JSON.parse(readFileSync(path.join(RAIZ, f), 'utf8')) as unknown);
  }
  for (const f of ficherosJson(path.join(RAIZ, 'data'))) {
    recorrer(JSON.parse(readFileSync(f, 'utf8')) as unknown);
  }
  return pares;
}

describe('todas las fuentes de /data en forma corta (fase RF1)', () => {
  const pares = fuentesDeData();

  it('hay fuentes que comprobar', () => {
    expect(pares.size).toBeGreaterThan(300);
  });

  it('ninguna supera el límite ni lleva rótulos detallados ni queda cortada', () => {
    const fallos: string[] = [];
    for (const f of pares.values()) {
      const corta = fuenteCorta(f);
      for (const h of fuenteVisibleEn(corta.texto))
        fallos.push(`${h.nombre}: ${corta.texto}  ← ${f.title.slice(0, 90)}`);
    }
    expect(fallos).toEqual([]);
  });

  it('los artículos que se muestran de cada ubicación de /data no llevan rótulos ni páginas', () => {
    expect(UBICACIONES.size).toBeGreaterThan(100);
    const fallos: string[] = [];
    for (const { publisher, location } of UBICACIONES.values()) {
      for (const a of articulosDe(publisher, location)) {
        for (const h of fuenteVisibleEn(a)) fallos.push(`${h.nombre}: ${a}`);
      }
    }
    expect(fallos).toEqual([]);
  });

  it('ninguna se resuelve con el recurso genérico: cada fuente nueva lleva su regla', () => {
    const sinRegla = [...pares.values()]
      .filter((f) => fuenteCorta(f).origen === 'generico')
      .map((f) => `${f.publisher} | ${f.title}`);
    expect(sinRegla).toEqual([]);
  });

  it('el texto corto de cada fuente empieza por el organismo o es el nombre de una norma', () => {
    for (const f of pares.values()) {
      const c = fuenteCorta(f);
      if (c.origen === 'norma') continue;
      expect(c.texto.startsWith(c.organismo) || c.texto === c.titulo, c.texto).toBe(true);
    }
  });

  it('el título completo y el organismo siguen en /data sin tocar', () => {
    for (const f of pares.values()) {
      expect(f.title.length).toBeGreaterThan(0);
      expect(f.publisher.length).toBeGreaterThan(0);
    }
  });
});
