/**
 * Frases «meta» (fase RL): ninguna cadena de texto de la web declara la postura de la propia web («esta
 * web no la adopta ni la discute», «no se elige ninguno como el correcto», «sin veredicto»…). La lista
 * de patrones, sus excepciones y la guía para ampliarla están en `scripts/lib/frases-meta.ts`.
 * Las rutas renderizadas se recorren en `src/app/voz-rutas.test.tsx`; aquí, el detector con sus
 * muestras (las frases que se quitaron y las que se conservan) y los literales de texto del código y
 * de los contenidos que alimentan las páginas.
 *
 * Relativización vacía (fase RV, `scripts/lib/relativizacion.ts`): el detector con sus muestras y los
 * literales de «Mitos y realidades» (código del módulo y catálogo de afirmaciones), plegado incluido.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { EXCEPCIONES_FRASES_META, PATRONES_FRASES_META, frasesMetaEn } from './lib/frases-meta.ts';
import { PATRONES_RELATIVIZACION, relativizacionEn } from './lib/relativizacion.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');

/** Frases que se quitaron en la fase RL (y variantes): cada una debe seguir marcándose si reaparece. */
const FRASES_QUITADAS: readonly string[] = [
  'Esta página no valora las afirmaciones ni toma partido por ninguna postura.',
  'Es la lectura de los autores, bajo sus hipótesis de mejor estimación, y esta web no la adopta ni la discute.',
  'se muestra el indicador de los autores, atribuido a ellos, y no se elige ninguno como el correcto.',
  'Esta tarjeta recoge un indicador y la lectura de unos autores, sin adoptarla.',
  'se muestran las tres referencias y no se elige ninguna.',
  'Es la lectura de ese organismo, no un dato de esta web.',
  'Se muestran las dos, lado a lado, sin elegir una.',
  'sin escoger ninguna como la correcta.',
  'Se muestran a la vez todas las definiciones que la web ya explica, sin elegir una.',
  'Esta página explica cómo funciona la norma; no valora si es adecuada ni recomienda ninguna decisión personal.',
  'No contiene proyecciones ni valora las cifras.',
  'con el texto normativo enlazado y sin valorarlas.',
  'La tabla describe cada mecanismo tal como lo recoge la fuente; no valora si funciona.',
  'el gráfico no los valora.',
  'La tabla no dice cómo afecta cada valor a la pensión de una persona ni valora el calendario.',
  'Ninguna opción se presenta como la correcta.',
  'El simulador no recomienda ninguna; la elegida al principio es la que ya usa el valor inicial.',
  'Esta página describe cómo están hechos los modelos; no defiende sus resultados.',
  'Las reformas se describen por lo que dice la norma, sin dictar veredicto.',
  'Catálogo de afirmaciones: datos y definiciones, sin veredicto.',
  'La fuente no concilia las dos cifras y esta página no atribuye la diferencia a ninguna causa.',
  'La web no corrige ninguna de las dos fuentes.',
  'por lo que esta web no afirma que coincida con la del Sistema.',
  'donde el documento no lo dice, la celda lo indica y la web no lo supone.',
  'Los textos no toman partido: no es un consejo ni una recomendación.',
  // Variantes con otro sujeto o con otro verbo, para que cada patrón tenga su muestra.
  'La lectura de los autores no se adopta ni se discute en esta tarjeta.',
  'La tabla tampoco recomienda ninguna.',
  'Ni opinamos ni valoramos las cifras: no elegimos ninguna.',
  // Fase RT: lo que la web ha comprobado o no de una cifra ajena se dice por el contenido de la cifra.
  'Esta web no ha comprobado cómo la construyen, por lo que no la compara con el cociente de afiliados por pensión.',
];

/** Frases que se conservan: atribución, avisos de datos, hipótesis y etiquetas. No deben marcarse. */
const FRASES_CONSERVADAS: readonly string[] = [
  'Según los autores, el indicador baja aunque sube la relación entre cotizantes y pensionistas.',
  'Según la OCDE, la brecha entre el gasto en pensiones y las cotizaciones se ampliará.',
  'Los metadatos consultados no detallan qué regímenes entran en la medida, por lo que no consta que coincida con la del Sistema.',
  'Pendiente de revisión: la afirmación no se ha podido verificar todavía con una fuente consultada.',
  'No dice si lo que muestra la tarjeta coincide o no con las fuentes: indica solo que esa revisión no ha terminado.',
  'La tabla no dice cuánto de cada año corresponde a cada finalidad.',
  'El gráfico no dice cómo se financia la diferencia.',
  'Las definiciones se muestran lado a lado, con su criterio y su perímetro.',
  'No hay serie comparable antes de 2002: ruptura de serie.',
  'Supuestos ilustrativos, no son datos observados.',
  'La opción que aplica el cálculo mientras no se elige otra.',
  'El motor no elige en silencio: deja la duda como una lectura abierta.',
  'El Tribunal indica que ingresos del MEI están en la reserva; no afirma que esa partida explique toda la diferencia.',
  'La tabla no indica qué cambio es más probable ni si alguno llegará a aplicarse.',
  'Las listas de términos de veredicto y de valoración que usan las pruebas.',
  'Cálculo de esta web que expresa el valor del Fondo de Reserva en meses de gasto.',
];

describe('detector de frases «meta»', () => {
  it('marca cada frase que se quitó en la fase RL, con todas las variantes de tilde y mayúscula', () => {
    for (const frase of FRASES_QUITADAS) {
      expect(frasesMetaEn(frase).length, frase).toBeGreaterThan(0);
      expect(frasesMetaEn(frase.toUpperCase()).length, frase.toUpperCase()).toBeGreaterThan(0);
    }
  });

  it('cada patrón de la lista tiene al menos una frase quitada que solo él (o él también) marca', () => {
    for (const { nombre } of PATRONES_FRASES_META) {
      const marcadas = FRASES_QUITADAS.filter((f) =>
        frasesMetaEn(f).some((h) => h.nombre === nombre),
      );
      expect(marcadas.length, `el patrón «${nombre}» no tiene ninguna muestra`).toBeGreaterThan(0);
    }
  });

  it('no marca la atribución «Según X», los avisos de datos, las hipótesis ni las etiquetas', () => {
    for (const frase of FRASES_CONSERVADAS) {
      expect(
        frasesMetaEn(frase).map((h) => h.contexto),
        frase,
      ).toEqual([]);
    }
  });

  it('una excepción justificada exime solo el fragmento que declara', () => {
    const frase = 'El título oficial de la norma dice «sin tomar partido» en su artículo.';
    expect(frasesMetaEn(frase).length).toBeGreaterThan(0);
    const exenta = frasesMetaEn(frase, [
      { fragmento: 'dice «sin tomar partido» en su articulo', motivo: 'cita literal de una norma' },
    ]);
    expect(exenta).toEqual([]);
    expect(
      frasesMetaEn('Esta web no la adopta.', [{ fragmento: 'otra cosa', motivo: 'x' }]).length,
    ).toBe(1);
  });

  it('las excepciones declaradas llevan motivo; hoy no hay ninguna', () => {
    for (const e of EXCEPCIONES_FRASES_META) {
      expect(e.motivo.length).toBeGreaterThan(20);
      expect(e.fragmento).toBe(e.fragmento.toLowerCase());
    }
    expect(EXCEPCIONES_FRASES_META).toEqual([]);
  });
});

/** Ficheros de código que pintan texto: todo `src/` salvo pruebas, datos de prueba y el laboratorio de diseño. */
function ficherosDeCodigo(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = path.join(dir, nombre);
    if (statSync(ruta).isDirectory()) {
      return /\/(design-lab|test)$/.test(ruta) ? [] : ficherosDeCodigo(ruta);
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

/** Cadenas de un JSON de contenido. */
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
    if (statSync(ruta).isDirectory()) return ficherosJson(ruta);
    return ruta.endsWith('.json') ? [ruta] : [];
  });
}

describe('textos del código y de los contenidos', () => {
  it('ninguna cadena de texto de la web declara la postura de la propia web', () => {
    const hallazgos: string[] = [];
    for (const f of ficherosDeCodigo(path.join(RAIZ, 'src'))) {
      for (const { linea, texto } of literalesDe(f)) {
        for (const h of frasesMetaEn(texto, [], 25))
          hallazgos.push(`${path.relative(RAIZ, f)}:${String(linea)} ${h.nombre}: …${h.contexto}…`);
      }
    }
    expect(hallazgos).toEqual([]);
  });

  it('ni los contenidos JSON que alimentan las páginas (definiciones y catálogo de afirmaciones)', () => {
    const hallazgos: string[] = [];
    const ficheros = [
      ...ficherosJson(path.join(RAIZ, 'src/contenido/definiciones')),
      path.join(RAIZ, 'data/mitos/afirmaciones-circulantes.json'),
    ];
    for (const f of ficheros) {
      for (const texto of cadenasDeJson(f)) {
        for (const h of frasesMetaEn(texto, [], 25))
          hallazgos.push(`${path.relative(RAIZ, f)} ${h.nombre}: …${h.contexto}…`);
      }
    }
    expect(hallazgos).toEqual([]);
  });
});

/** Frases de relativización vacía que se quitaron en la fase RV (y variantes): deben seguir marcándose. */
const FRASES_RELATIVIZACION: readonly string[] = [
  'Con los datos de la web no se puede comparar lo cotizado con lo cobrado del conjunto de los jubilados.',
  'Qué no se puede concluir con los datos',
  'No se puede concluir que el sistema sea sostenible.',
  'Los datos consultados no permiten reconciliar las tres cifras partida a partida.',
  'Los datos consultados no permiten descomponer la diferencia entre ellos.',
  'No se ha comprobado; con los datos disponibles, no se sabe qué parte corresponde a cada causa.',
  'No hay cifras oficiales de lo que cobra cada jubilado frente a lo que cotizó.',
  'La OCDE no es una fuente oficial del Sistema.',
  'Esta web no ha calculado ese cociente para el conjunto de los jubilados.',
  'La tarjeta no contiene ninguna cifra sobre ese punto.',
  'La edad de salida del mercado laboral por sexo no está en los datos de la web.',
  'Una descomposición por causas no hay en los datos.',
  'Confianza baja: el contraste del modelo con un cálculo publicado no cuadra del todo.',
];

/** Frases que se conservan: hechos, límites con contenido, atribución y avisos de una lectura concreta. */
const FRASES_DIRECTAS: readonly string[] = [
  'En promedio, sí. Según el cálculo de la web (modelo M7), quien se jubila hoy cobrará más de lo que cotizó.',
  'Según Devesa et al. (2025), el cociente del conjunto de las altas es de 1,61.',
  'Cada fuente delimita el gasto de forma distinta; cada delimitación se define arriba y debajo.',
  'No hay serie comparable antes de 2002: ruptura de serie.',
  'Por eso las salidas del modelo tienen confianza baja.',
  'Lectura de la norma: confianza media.',
  'Los datos son de personas mayores, cobren o no una pensión.',
  'Antes de 2011, la comparación no recoge la paga por desviación del IPC, que no consta en las fuentes consultadas.',
  'Son candidatos no verificados: que las series relacionadas difieran no demuestra que sean su causa.',
];

describe('detector de relativización vacía (fase RV)', () => {
  it('marca cada frase que se quitó, también en mayúsculas', () => {
    for (const frase of FRASES_RELATIVIZACION) {
      expect(relativizacionEn(frase).length, frase).toBeGreaterThan(0);
      expect(relativizacionEn(frase.toUpperCase()).length, frase.toUpperCase()).toBeGreaterThan(0);
    }
  });

  it('cada patrón tiene al menos una frase de muestra que marca', () => {
    for (const { nombre } of PATRONES_RELATIVIZACION) {
      const marcadas = FRASES_RELATIVIZACION.filter((f) =>
        relativizacionEn(f).some((h) => h.nombre === nombre),
      );
      expect(marcadas.length, `el patrón «${nombre}» no tiene ninguna muestra`).toBeGreaterThan(0);
    }
  });

  it('no marca las conclusiones directas, la atribución ni los avisos de una lectura concreta', () => {
    for (const frase of FRASES_DIRECTAS) {
      expect(
        relativizacionEn(frase).map((h) => h.contexto),
        frase,
      ).toEqual([]);
    }
  });
});

describe('«Mitos y realidades» sin relativización vacía, plegado incluido (fase RV)', () => {
  it('ningún literal de texto del módulo', () => {
    const hallazgos: string[] = [];
    for (const f of ficherosDeCodigo(path.join(RAIZ, 'src/modules/mitos-y-realidades'))) {
      for (const { linea, texto } of literalesDe(f)) {
        for (const h of relativizacionEn(texto, 25))
          hallazgos.push(`${path.relative(RAIZ, f)}:${String(linea)} ${h.nombre}: …${h.contexto}…`);
      }
    }
    expect(hallazgos).toEqual([]);
  });

  it('ninguna cadena del catálogo de afirmaciones', () => {
    const ruta = path.join(RAIZ, 'data/mitos/afirmaciones-circulantes.json');
    const hallazgos = cadenasDeJson(ruta).flatMap((texto) =>
      relativizacionEn(texto, 25).map((h) => `${h.nombre}: …${h.contexto}…`),
    );
    expect(hallazgos).toEqual([]);
  });
});
