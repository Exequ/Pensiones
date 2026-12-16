/**
 * Voz impersonal (fase RV2, `scripts/lib/meta-texto.ts`): el detector con sus muestras (las frases que se
 * quitaron, que deben marcarse, y las que se conservan) y los literales de texto del código y de los
 * contenidos JSON que alimentan las páginas. Las rutas renderizadas se recorren en
 * `src/app/voz-rutas.test.tsx`.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import {
  EXCEPCIONES_META_TEXTO,
  type ExcepcionMetaTexto,
  EXCEPCIONES_TEMPORALES,
  PATRONES_META_TEXTO,
  excepcionesDe,
  metaTextoEn,
} from './lib/meta-texto.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');

/** Frases de lenguaje interno que se quitaron en la fase RV2 (y variantes): deben seguir marcándose. */
const FRASES_QUITADAS: readonly string[] = [
  'Decisión del usuario: se muestra la lectura estricta.',
  'Contador de gasto, idea del usuario.',
  'Se añadió a petición del propietario de la web.',
  'Se muestra así, como se pidió.',
  'Se incorporó en la fase RM de la web.',
  'Cambio de la Fase 5-B2 del proyecto.',
  'Esta lectura se cerró en la fase RS2.',
  'Cambio revisado en el PR anterior.',
  'Lo trató el coordinador del trabajo.',
  'Redactado con Claude.',
  'Se comentó en el chat de trabajo.',
  'Resuelto en una consulta actuarial.',
  'Pendiente de revisar por el actuario.',
  'Nota interna: ver el cálculo.',
  'Se ha decidido mostrar la lectura estricta.',
  'Hemos optado por la lectura de la Seguridad Social.',
  'Se muestra la lectura provisional hasta que se resuelva.',
  'No hemos podido contrastar la cifra.',
  'Se muestra así para no confundir.',
  'Conviene aclarar que la cifra es bruta.',
  'Queremos dejar claro que es una estimación.',
  'Propuesta de redacción: la pensión sube.',
  'Trabajo en un hilo aparte.',
  'Pendiente de la revisión técnica del autor de la web.',
  'Reproducción local por el autor de todos los casos: no, todavía no.',
  'Las secciones se publicarán por fases.',
  'Los casos van en el orden del LEEME de la salida.',
];

/** Frases que se conservan: trato de «tú», modelos, normas y lecturas con su alternativa. */
const FRASES_CONSERVADAS: readonly string[] = [
  'Tu pensión: si cotizas más años, la base reguladora sube.',
  'Según el cálculo de la web (modelo M7), quien se jubila hoy cobrará más de lo que cotizó.',
  'Se aplica la interpretación estricta; con la amplia, la pensión sería mayor.',
  'La opción que aplica el cálculo mientras no se elige otra.',
  'La fase de acumulación termina en la jubilación.',
  'La opción por defecto es la lectura ordinaria.',
  'Los usuarios de la Seguridad Social consultan su vida laboral.',
];

describe('detector de voz impersonal (fase RV2)', () => {
  it('marca cada frase que se quitó, también en mayúsculas', () => {
    for (const frase of FRASES_QUITADAS) {
      expect(metaTextoEn(frase).length, frase).toBeGreaterThan(0);
      expect(metaTextoEn(frase.toUpperCase()).length, frase.toUpperCase()).toBeGreaterThan(0);
    }
  });

  it('cada patrón tiene al menos una frase de muestra que marca', () => {
    for (const { nombre } of PATRONES_META_TEXTO) {
      const marcadas = FRASES_QUITADAS.filter((f) =>
        metaTextoEn(f).some((h) => h.nombre === nombre),
      );
      expect(marcadas.length, `el patrón «${nombre}» no tiene ninguna muestra`).toBeGreaterThan(0);
    }
  });

  it('no marca el trato de «tú», los modelos ni las lecturas con su alternativa', () => {
    for (const frase of FRASES_CONSERVADAS) {
      expect(
        metaTextoEn(frase).map((h) => h.contexto),
        frase,
      ).toEqual([]);
    }
  });

  it('una excepción justificada exime solo el fragmento que declara', () => {
    const frase = 'La norma dice «a petición del interesado» en su texto.';
    expect(metaTextoEn(frase).length).toBeGreaterThan(0);
    expect(
      metaTextoEn(frase, [{ fragmento: 'a peticion del interesado', motivo: 'cita de una norma' }]),
    ).toEqual([]);
    expect(
      metaTextoEn('Se añadió a petición del propietario.', [
        { fragmento: 'otra cosa', motivo: 'x' },
      ]).length,
    ).toBeGreaterThan(0);
  });

  it('las excepciones llevan motivo; las temporales, ámbito y «pendiente de RV2b»', () => {
    for (const e of [...EXCEPCIONES_META_TEXTO, ...EXCEPCIONES_TEMPORALES]) {
      expect(e.motivo.length).toBeGreaterThan(20);
      expect(e.fragmento).toBe(e.fragmento.toLowerCase());
    }
    for (const e of EXCEPCIONES_TEMPORALES) {
      expect(e.pendiente).toBe('RV2b');
      expect(e.ambito).toMatch(/^(\/|src\/|data\/)/);
    }
  });
});

/** Ficheros de código que pintan texto: todo `src/` salvo pruebas, datos de prueba y el laboratorio de diseño. */
function ficherosDeCodigo(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = path.join(dir, nombre);
    if (statSync(ruta).isDirectory()) {
      return /\/(design-lab|test|registro-cambios)$/.test(ruta) ? [] : ficherosDeCodigo(ruta);
    }
    return /\.(ts|tsx)$/.test(ruta) && !/\.test\.|\.d\.ts$/.test(ruta) ? [ruta] : [];
  });
}

function literalesDe(ruta: string): { linea: number; texto: string }[] {
  const fuente = ts.createSourceFile(
    ruta,
    readFileSync(ruta, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ruta.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const salida: { linea: number; texto: string }[] = [];
  const visitar = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return;
    if (ts.isNewExpression(n) && n.expression.getText() === 'Error') return;
    let texto: string | undefined;
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) texto = n.text;
    else if (ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) texto = n.text;
    else if (ts.isJsxText(n)) texto = n.text;
    if (texto !== undefined && texto.trim() !== '')
      salida.push({ linea: fuente.getLineAndCharacterOfPosition(n.getStart()).line + 1, texto });
    ts.forEachChild(n, visitar);
  };
  visitar(fuente);
  return salida;
}

function cadenasDeJson(ruta: string): string[] {
  const salida: string[] = [];
  const recorrer = (v: unknown): void => {
    if (typeof v === 'string') salida.push(v);
    else if (Array.isArray(v)) v.forEach(recorrer);
    else if (v !== null && typeof v === 'object') Object.values(v).forEach(recorrer);
  };
  recorrer(JSON.parse(readFileSync(ruta, 'utf8')) as unknown);
  return salida;
}

function ficherosJson(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = path.join(dir, nombre);
    if (statSync(ruta).isDirectory())
      return /registro-cambios$/.test(ruta) ? [] : ficherosJson(ruta);
    return ruta.endsWith('.json') ? [ruta] : [];
  });
}

const USADAS = new Set<ExcepcionMetaTexto>();

describe('textos del código y de los contenidos sin lenguaje interno (fase RV2)', () => {
  it('ningún literal de texto de src/', () => {
    const hallazgos: string[] = [];
    for (const f of ficherosDeCodigo(path.join(RAIZ, 'src'))) {
      const rel = path.relative(RAIZ, f);
      for (const { linea, texto } of literalesDe(f)) {
        for (const h of metaTextoEn(texto, excepcionesDe(rel), 25, USADAS))
          hallazgos.push(`${rel}:${String(linea)} ${h.nombre}: …${h.contexto}…`);
      }
    }
    expect(hallazgos).toEqual([]);
  });

  it('ni los contenidos JSON de src/contenido ni el catálogo de afirmaciones de «Mitos»', () => {
    const hallazgos: string[] = [];
    const ficheros = [
      ...ficherosJson(path.join(RAIZ, 'src/contenido')),
      path.join(RAIZ, 'data/mitos/afirmaciones-circulantes.json'),
    ];
    for (const f of ficheros) {
      const rel = path.relative(RAIZ, f);
      for (const texto of cadenasDeJson(f)) {
        for (const h of metaTextoEn(texto, excepcionesDe(rel), 25, USADAS))
          hallazgos.push(`${rel} ${h.nombre}: …${h.contexto}…`);
      }
    }
    expect(hallazgos).toEqual([]);
  });
});

describe('excepciones temporales «pendiente de RV2b»', () => {
  it('cada una de código o de contenido se sigue usando; si ya no, se retira', () => {
    const sinUso = EXCEPCIONES_TEMPORALES.filter(
      (e) => !e.ambito.startsWith('/') && !USADAS.has(e),
    ).map((e) => `${e.ambito}: ${e.fragmento}`);
    expect(sinUso).toEqual([]);
  });
});
