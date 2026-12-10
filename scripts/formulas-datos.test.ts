/**
 * Fase R5: las fórmulas estructuradas de `normativa/prestaciones.json` son coherentes con los datos
 * de `parametros/`: cada cifra coincide con el dato referenciado y aparece en el texto original de
 * la fórmula, cada símbolo de la expresión está en la leyenda y al revés, y la leyenda no lleva cifras
 * escritas a mano.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ArchivoDatos, ArchivoPrestaciones } from '../src/engine/esquema-datos.ts';
import { formatearDuracion, formatearNumero, formatearPorcentaje } from '../src/engine/formato.ts';
import {
  comprobarFormula,
  referenciasUsadas,
  resolverFormula,
  simbolosUsados,
  type ValorReferencia,
} from '../src/engine/formulas.ts';
import { validarFormulas } from './lib/validar-datos.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const leer = (ruta: string): unknown => JSON.parse(readFileSync(path.join(RAIZ, ruta), 'utf8'));
const prestaciones = ArchivoPrestaciones.parse(leer('data/normativa/prestaciones.json'));
const conFormula = prestaciones.prestaciones.filter(
  (p) => p.calculo.formulaEstructurada !== undefined,
);

const cache = new Map<string, ReturnType<typeof ArchivoDatos.parse>>();
function dato(fichero: string, id: string): ValorReferencia | undefined {
  if (!cache.has(fichero)) {
    cache.set(fichero, ArchivoDatos.parse(leer(`data/parametros/${fichero}.json`)));
  }
  const d = cache.get(fichero)?.data?.find((x) => x.id === id);
  return d && typeof d.value === 'number'
    ? { valor: d.value, unidad: d.unit, periodo: d.period }
    : undefined;
}
function elementos(fichero: string) {
  dato(fichero, '');
  return cache.get(fichero)?.data ?? [];
}
const resolver = (ref: { fichero: string; id: string }) => dato(ref.fichero, ref.id);
const sinEspaciosDuros = (t: string) => t.replaceAll(String.fromCharCode(160), ' ');

describe('fórmulas estructuradas de las prestaciones', () => {
  it('hay fórmula estructurada en la jubilación ordinaria, en la gran incapacidad y en las modalidades con fórmula cerrada y cifras en los parámetros', () => {
    expect(conFormula.map((p) => p.id).sort()).toEqual([
      'incapacidad-permanente',
      'jubilacion-anticipada-involuntaria',
      'jubilacion-anticipada-voluntaria',
      'jubilacion-demorada',
      'jubilacion-ordinaria',
      'jubilacion-parcial',
    ]);
  });

  it('las prestaciones sin fórmula cerrada en la norma no llevan fórmula estructurada', () => {
    for (const id of [
      // Sus cifras (cantidades y porcentajes de la jubilación activa y de la flexible) no constan en
      // `data/parametros`: no se estructura una fórmula que no pueda referenciarlas.
      'jubilacion-activa',
      'jubilacion-flexible',
      'viudedad',
      'orfandad',
      'favor-de-familiares',
      'pnc-jubilacion',
      'pnc-incapacidad',
    ]) {
      const p = prestaciones.prestaciones.find((x) => x.id === id);
      expect(p?.calculo.formulaEstructurada, id).toBeUndefined();
    }
  });

  it.each(conFormula.map((p) => [p.id, p] as const))(
    '%s: el texto original de la fórmula se conserva y la estructurada no lo sustituye',
    (_id, p) => {
      expect(p.calculo.formula.length).toBeGreaterThan(40);
      expect(p.calculo.articulos.length).toBeGreaterThan(0);
    },
  );

  it.each(conFormula.map((p) => [p.id, p] as const))(
    '%s: cada símbolo de la expresión está en la leyenda y al revés; cada cifra apunta a un dato numérico',
    (_id, p) => {
      const f = p.calculo.formulaEstructurada;
      if (!f) throw new Error('sin fórmula');
      expect(comprobarFormula(f, resolver, (fichero, id) => dato(fichero, id))).toEqual([]);
      expect([...simbolosUsados(f)].sort()).toEqual(f.simbolos.map((s) => s.id).sort());
    },
  );

  it.each(conFormula.map((p) => [p.id, p] as const))(
    '%s: cada cifra de la fórmula coincide con el dato referenciado y consta en el texto original',
    (_id, p) => {
      const f = p.calculo.formulaEstructurada;
      if (!f) throw new Error('sin fórmula');
      const resuelta = resolverFormula(f, resolver, {
        anioVigente: 2026,
        resolverSerie: (fichero, id) => dato(fichero, id),
      });
      const nodos = referenciasUsadas(f);
      expect(resuelta.cifras).toHaveLength(nodos.length);
      for (const [i, nodo] of nodos.entries()) {
        const d = dato(nodo.ref.fichero, nodo.ref.id);
        if (!d) throw new Error(`Sin dato ${nodo.ref.fichero}#${nodo.ref.id}`);
        const esperado =
          nodo.como === 'porcentaje'
            ? formatearPorcentaje(d.valor / 100, { maxDecimales: 2 })
            : nodo.como === 'duracion'
              ? formatearDuracion(d.valor)
              : formatearNumero(d.valor);
        expect(resuelta.cifras[i]?.texto).toBe(esperado);
        expect(resuelta.cifras[i]?.valor).toBe(d.valor);
        // La cifra consta también en el texto original de la fórmula (trazabilidad), con o sin ceros
        // decimales finales («0,5 %» o «0,50 %»).
        const original = sinEspaciosDuros(p.calculo.formula);
        const variantes = [
          esperado,
          ...(nodo.como === 'porcentaje'
            ? [formatearPorcentaje(d.valor / 100, { decimales: 2 })]
            : []),
        ].map(sinEspaciosDuros);
        expect(
          variantes.some((v) => original.includes(v)),
          `${esperado} en el texto de ${p.id}`,
        ).toBe(true);
      }
    },
  );

  it.each(conFormula.map((p) => [p.id, p] as const))(
    '%s: el texto de la leyenda y las notas no llevan cifras escritas a mano',
    (_id, p) => {
      const f = p.calculo.formulaEstructurada;
      if (!f) throw new Error('sin fórmula');
      const textos = [
        f.titulo,
        ...(f.notas ?? []),
        ...f.simbolos.flatMap((s) => [s.nombre, s.significado, s.notacion, s.unidad ?? '']),
        ...referenciasUsadas(f).map((n) => n.etiqueta ?? ''),
      ];
      for (const t of textos) expect(t, t).not.toMatch(/\d/);
    },
  );

  it('las fórmulas de las modalidades usan solo cifras de parámetros de la propia modalidad', () => {
    const permitidos: Record<string, string[]> = {
      'jubilacion-anticipada-voluntaria': [],
      'jubilacion-anticipada-involuntaria': ['jubilacion-anticipada-reglas'],
      'jubilacion-demorada': ['jubilacion-demora-reglas'],
      'jubilacion-parcial': [],
    };
    for (const [id, ficheros] of Object.entries(permitidos)) {
      const f = conFormula.find((p) => p.id === id)?.calculo.formulaEstructurada;
      if (!f) throw new Error(`sin fórmula ${id}`);
      for (const n of referenciasUsadas(f))
        expect(ficheros, `${id}: ${n.ref.fichero}`).toContain(n.ref.fichero);
    }
  });

  it('el calendario transitorio de las cifras que lo tienen sale de la misma serie anual', () => {
    const jub = conFormula.find((p) => p.id === 'jubilacion-ordinaria')?.calculo
      .formulaEstructurada;
    if (!jub) throw new Error('sin fórmula');
    const resuelta = resolverFormula(jub, resolver, {
      anioVigente: 2026,
      resolverSerie: (fichero, id) => dato(fichero, id),
    });
    const conTransitorio = resuelta.cifras.filter((c) => c.transitorio !== undefined);
    expect(conTransitorio).toHaveLength(2);
    for (const c of conTransitorio) {
      const t = dato(c.referencia.fichero, '2026');
      expect(c.transitorio?.texto).toBe(formatearNumero(t?.valor ?? Number.NaN));
      expect(c.transitorio?.periodo).toBe('2026');
    }
  });
});

describe('leyenda de las cifras del mismo año (RA3, B1)', () => {
  const jub = conFormula.find((p) => p.id === 'jubilacion-ordinaria')?.calculo.formulaEstructurada;
  const valor = (fichero: string, id: string): number => {
    const d = dato(fichero, id);
    if (!d) throw new Error(`Sin dato ${fichero}#${id}`);
    return d.valor;
  };
  const resolverJub = (anio: number) => {
    if (!jub) throw new Error('sin fórmula');
    return resolverFormula(jub, resolver, {
      anioVigente: anio,
      resolverSerie: (fichero, id) => dato(fichero, id),
    });
  };

  it('todas las cifras salen del mismo año: periodo, bases que cuentan y divisor, y los de la plena aplicación', () => {
    const l = resolverJub(2026).leyendaDelAnio;
    if (!l) throw new Error('sin leyenda del año');
    const pagas = valor('complemento-brecha-genero-reglas', 'pagas-anuales');
    const bases = (d: number) => formatearNumero(Math.round((d * 12) / pagas));
    const n = (f: string, id: string) => formatearNumero(valor(f, id));
    expect(l.valores).toBe(
      `Valores de 2026: periodo de ${n('periodo-calculo-base-reguladora', '2026')} meses, de los que cuentan las ` +
        `${bases(valor('divisor-base-reguladora', '2026'))} bases de mayor importe, y divisor ${n('divisor-base-reguladora', '2026')}; ` +
        `desde 2037, ${n('periodo-calculo-base-reguladora', '2037')}, ${bases(valor('divisor-base-reguladora', '2037'))} y ` +
        `${n('divisor-base-reguladora', '2037')}.`,
    );
    // las cifras de la plena aplicación son las del texto de la norma: 348 meses, 324 bases y divisor 378
    expect(l.valores.endsWith('desde 2037, 348, 324 y 378.')).toBe(true);
  });

  it('la opción de la disposición transitoria sale de las series de la opción y llega al último año disponible', () => {
    const l = resolverJub(2026).leyendaDelAnio;
    const ultimo = Math.max(
      ...elementos('opcion-25-anos-aplicable')
        .filter((d) => d.value === 1)
        .map((d) => Number(d.id)),
    );
    expect(l?.opcion).toBe(
      `Hasta ${ultimo}, si resulta más favorable, se aplica además el cálculo anterior (DT 4.ª.7): ` +
        `los últimos ${formatearDuracion(valor('opcion-25-anos-ventana', '2026'))} con divisor ${formatearNumero(valor('opcion-25-anos-divisor', '2026'))} en 2026, y ` +
        `${formatearDuracion(valor('opcion-25-anos-ventana', String(ultimo)))} con divisor ${formatearNumero(valor('opcion-25-anos-divisor', String(ultimo)))} en ${ultimo}.`,
    );
    expect(ultimo).toBe(2043);
  });

  it('sin año de los datos o sin la serie no hay leyenda: no se inventa ninguna cifra', () => {
    if (!jub) throw new Error('sin fórmula');
    expect(resolverFormula(jub, resolver).leyendaDelAnio).toBeUndefined();
  });

  it('la fórmula del complemento de la gran incapacidad muestra el mínimo del 45 % de la pensión sin el complemento', () => {
    const g = conFormula.find((p) => p.id === 'incapacidad-permanente')?.calculo
      .formulaEstructurada;
    if (!g) throw new Error('sin fórmula');
    const r = resolverFormula(g, resolver, { anioVigente: 2026 });
    const minimo = r.cifras.find(
      (c) => c.referencia.id === 'gran-incapacidad-complemento-minimo-pct',
    );
    expect(minimo?.texto).toBe(
      formatearPorcentaje(
        valor('incapacidad-permanente-reglas', 'gran-incapacidad-complemento-minimo-pct') / 100,
        { maxDecimales: 2 },
      ),
    );
    expect(r.simbolos.find((s) => s.id === 'ultima-base')?.significado).toContain(
      'correspondiente a la contingencia de la que derive la situación de incapacidad permanente',
    );
  });
});

describe('validate:data comprueba las fórmulas', () => {
  const directorio = path.join(RAIZ, 'data');
  const relativo = 'data/normativa/prestaciones.json';
  const original: unknown = leer(relativo);

  it('los datos actuales no dan errores', async () => {
    expect(await validarFormulas(original, relativo, directorio)).toEqual([]);
  });

  it('señala una referencia a un dato que no existe y un símbolo sin leyenda', async () => {
    const roto = structuredClone(original) as {
      prestaciones: { id: string; calculo: { formulaEstructurada?: { simbolos: unknown[] } } }[];
    };
    const jub = roto.prestaciones.find((p) => p.id === 'jubilacion-ordinaria');
    const f = jub?.calculo.formulaEstructurada as unknown as {
      ecuaciones: { derecha: { denominador: { ref: { id: string } } } }[];
      simbolos: { id: string }[];
    };
    f.ecuaciones[0]!.derecha.denominador.ref.id = 'no-existe';
    f.simbolos = f.simbolos.filter((s) => s.id !== 'porcentaje');
    const errores = (await validarFormulas(roto, relativo, directorio)).map((e) => e.mensaje);
    expect(errores.join('|')).toMatch(/divisor-base-reguladora#no-existe/);
    expect(errores.join('|')).toMatch(/«porcentaje» de la fórmula no está en la leyenda/);
  });
});
