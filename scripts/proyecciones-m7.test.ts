/**
 * Fase R13: las salidas de M7 publicadas en /data coinciden con los CSV de la ejecución del modelo
 * (modelos/m7, de solo lectura). Cada JSON guarda la ruta y la huella del CSV de origen; esta prueba
 * comprueba la huella y, celda a celda, que cada columna del JSON es la del CSV.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ArchivoSalidaM7 } from '../src/engine/esquema-datos.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const CARPETA = path.join(RAIZ, 'data/proyecciones');
/** Columnas que el JSON renombra (ids en minúsculas). */
const ORIGEN_COLUMNA: Readonly<Record<string, string>> = { e_r: 'e_R' };

function leerCsv(texto: string): { cabecera: string[]; filas: string[][] } {
  // Los CSV de M7 no llevan comas dentro de los campos entrecomillados salvo en textos: se separan
  // con un lector sencillo que respeta las comillas.
  const lineas = texto
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => l !== '');
  const partir = (linea: string): string[] => {
    const celdas: string[] = [];
    let actual = '';
    let entreComillas = false;
    for (const c of linea) {
      if (c === '"') entreComillas = !entreComillas;
      else if (c === ',' && !entreComillas) {
        celdas.push(actual);
        actual = '';
      } else actual += c;
    }
    celdas.push(actual);
    return celdas;
  };
  const [primera, ...resto] = lineas;
  return { cabecera: partir(primera ?? ''), filas: resto.map(partir) };
}

const ficheros = readdirSync(CARPETA).filter((f) => /^m7b?-.*\.json$/.test(f));

describe('salidas de M7 en /data', () => {
  it('están los ocho ficheros', () => {
    expect(ficheros.sort()).toEqual([
      'm7-contraste-fdea.json',
      'm7-contraste-tema9.json',
      'm7-no-cotizado.json',
      'm7-resultados.json',
      'm7-resumen.json',
      'm7-variantes.json',
      'm7b-resumen.json',
      'm7b-sensibilidad-g.json',
    ]);
  });

  for (const fichero of ficheros) {
    describe(fichero, () => {
      const archivo = ArchivoSalidaM7.parse(
        JSON.parse(readFileSync(path.join(CARPETA, fichero), 'utf8')),
      );
      const bruto = readFileSync(path.join(RAIZ, archivo.origen.csv));

      it('la huella del CSV de origen es la anotada', () => {
        expect(createHash('sha256').update(bruto).digest('hex')).toBe(archivo.origen.sha256);
      });

      it('confianza baja y proyección de modelo', () => {
        expect(archivo.confidence).toBe('baja');
        expect(archivo.naturaleza).toBe('proyeccion-de-modelo');
      });

      it('cada celda coincide con la del CSV', () => {
        const csv = leerCsv(bruto.toString('utf8'));
        expect(archivo.filas).toHaveLength(csv.filas.length);
        archivo.columnas.forEach((columna, j) => {
          const k = csv.cabecera.indexOf(ORIGEN_COLUMNA[columna.id] ?? columna.id);
          expect(k, `columna ${columna.id}`).toBeGreaterThanOrEqual(0);
          archivo.filas.forEach((fila, i) => {
            const esperado = csv.filas[i]?.[k];
            const valor = fila[j];
            if (typeof valor === 'number') expect(valor).toBeCloseTo(Number(esperado), 12);
            else expect(valor).toBe(esperado);
          });
        });
      });
    });
  }
});

describe('M7b: cohorte de 2001 en /data', () => {
  const resumen = ArchivoSalidaM7.parse(
    JSON.parse(readFileSync(path.join(CARPETA, 'm7b-resumen.json'), 'utf8')),
  );
  const columna = (id: string): number => resumen.columnas.findIndex((c) => c.id === id);
  const celda = (fila: readonly (string | number)[], id: string): string | number => {
    const v = fila[columna(id)];
    if (v === undefined) throw new Error(`Falta la columna ${id}`);
    return v;
  };

  it('usa el LEEME de M7b y el escenario base de M2 a M4', () => {
    expect(resumen.origen.leeme).toBe('modelos/m7/LEEME_m7b.txt');
    const parametro = (id: string): number => {
      const p = resumen.parametros.find((x) => x.id === id);
      if (p === undefined) throw new Error(`Falta el parámetro ${id}`);
      return p.valor;
    };
    expect([
      parametro('anio-nacimiento'),
      parametro('edad-alta'),
      parametro('edad-jubilacion'),
      parametro('anios-cotizados'),
      parametro('crecimiento-real-g'),
      parametro('ipc-escenario'),
    ]).toEqual([2001, 25, 65, 40, 0.01, 0.02]);
  });

  it('el escenario de M7b es el base de m4-escenarios', () => {
    const m4 = JSON.parse(readFileSync(path.join(CARPETA, 'm4-escenarios.json'), 'utf8')) as {
      escenarios: { id: string; g: number; ipc: number }[];
    };
    const base = m4.escenarios.find((e) => e.id === 'base');
    const p = (id: string) => resumen.parametros.find((x) => x.id === id)?.valor;
    expect(base).toBeDefined();
    expect([p('crecimiento-real-g'), p('ipc-escenario')]).toEqual([base?.g, base?.ipc]);
  });

  it('tiene las doce filas, 1961 y 2001, y la de 1961 repite m7-resultados', () => {
    expect(resumen.filas).toHaveLength(12);
    const resultados = ArchivoSalidaM7.parse(
      JSON.parse(readFileSync(path.join(CARPETA, 'm7-resultados.json'), 'utf8')),
    );
    const idx = (id: string) => resultados.columnas.findIndex((c) => c.id === id);
    for (const fila of resumen.filas) {
      const cohorte = celda(fila, 'cohorte');
      expect([1961, 2001]).toContain(cohorte);
      if (cohorte !== 1961) continue;
      for (const tipo of ['imputable', 'total']) {
        const v1 = resultados.filas.find(
          (r) =>
            r[idx('persona')] === celda(fila, 'persona') &&
            r[idx('sexo')] === celda(fila, 'sexo') &&
            r[idx('viudedad')] === 'no' &&
            r[idx('mortalidad')] === 'ine_cohorte' &&
            r[idx('complemento_minimos')] === 'sin' &&
            r[idx('tipo_cotizacion')] === tipo,
        );
        expect(v1).toBeDefined();
        for (const medida of ['mwr_jub_2', 'mwr_apriori_2', 'tir_jub', 'tir_apriori']) {
          expect(celda(fila, `${medida}_${tipo}`)).toBeCloseTo(Number(v1?.[idx(medida)]), 8);
        }
      }
    }
  });

  it('la sensibilidad a g tiene g = 1 % igual a la medida principal de la cohorte de 2001', () => {
    const sens = ArchivoSalidaM7.parse(
      JSON.parse(readFileSync(path.join(CARPETA, 'm7b-sensibilidad-g.json'), 'utf8')),
    );
    const i = (id: string) => sens.columnas.findIndex((c) => c.id === id);
    expect(sens.filas).toHaveLength(36);
    for (const f of sens.filas.filter((x) => x[i('g')] === 0.01)) {
      const r = resumen.filas.find(
        (x) =>
          celda(x, 'cohorte') === 2001 &&
          celda(x, 'persona') === f[i('persona')] &&
          celda(x, 'sexo') === f[i('sexo')],
      );
      expect(r).toBeDefined();
      if (r === undefined) continue;
      const tipo = String(f[i('tipo_cotizacion')]);
      expect(celda(r, `tir_jub_${tipo}`)).toBeCloseTo(Number(f[i('tir_jub')]), 9);
      expect(celda(r, `mwr_jub_2_${tipo}`)).toBeCloseTo(Number(f[i('mwr_jub_2')]), 9);
    }
  });
});

describe('M7 · dinero no cotizado (fase RN) en /data', () => {
  const nc = ArchivoSalidaM7.parse(
    JSON.parse(readFileSync(path.join(CARPETA, 'm7-no-cotizado.json'), 'utf8')),
  );
  const resultados = ArchivoSalidaM7.parse(
    JSON.parse(readFileSync(path.join(CARPETA, 'm7-resultados.json'), 'utf8')),
  );
  const col = (a: ArchivoSalidaM7, id: string): number => a.columnas.findIndex((c) => c.id === id);
  const valor = (a: ArchivoSalidaM7, fila: readonly (string | number)[], id: string) => {
    const v = fila[col(a, id)];
    if (v === undefined) throw new Error(`Falta la columna ${id}`);
    return v;
  };

  it('usa el LEEME propio y el importe de la pensión no contributiva del año de los euros', () => {
    expect(nc.origen.leeme).toBe('modelos/m7/LEEME_m7_no_cotizado.txt');
    const p = (id: string) => nc.parametros.find((x) => x.id === id)?.valor;
    expect(p('anio-nacimiento')).toBe(1961);
    expect(p('pnc-anio')).toBe(p('anio-euros'));
    const pnc = JSON.parse(
      readFileSync(path.join(RAIZ, 'data/parametros/pnc-importe-anual.json'), 'utf8'),
    ) as { data: { id: string; value: number }[] };
    expect(p('pnc-importe-anual')).toBe(
      pnc.data.find((d) => d.id === String(p('pnc-anio')))?.value,
    );
  });

  it('tiene treinta y seis filas y cada una repite lo cobrado y lo cotizado de m7-resultados', () => {
    expect(nc.filas).toHaveLength(36);
    for (const fila of nc.filas) {
      const tipo = valor(nc, fila, 'tipo_cotizacion');
      const n = valor(nc, fila, 'descuento');
      const v1 = resultados.filas.find(
        (r) =>
          r[col(resultados, 'persona')] === valor(nc, fila, 'persona') &&
          r[col(resultados, 'sexo')] === valor(nc, fila, 'sexo') &&
          r[col(resultados, 'viudedad')] === 'no' &&
          r[col(resultados, 'mortalidad')] === 'ine_cohorte' &&
          r[col(resultados, 'complemento_minimos')] === 'sin' &&
          r[col(resultados, 'tipo_cotizacion')] === tipo,
      );
      expect(v1).toBeDefined();
      if (v1 === undefined) continue;
      const cobrado = Number(valor(resultados, v1, `vp_jub_${String(n)}`));
      const cotizado = Number(valor(resultados, v1, `vc_jub_${String(n)}`));
      expect(Number(valor(nc, fila, 'cobrado'))).toBeCloseTo(cobrado, 6);
      expect(Number(valor(nc, fila, 'cotizado'))).toBeCloseTo(cotizado, 6);
      expect(Number(valor(nc, fila, 'no_cotizado'))).toBeCloseTo(cobrado - cotizado, 3);
      expect(Number(valor(nc, fila, 'pnc_valor_actual'))).toBeCloseTo(
        Number(valor(nc, fila, 'pnc_importe_anual')) * Number(valor(nc, fila, 'factor_renta')),
        3,
      );
    }
  });

  it('la pensión máxima recibe más no cotizado que la PNC con el tipo imputable y la base mínima, menos', () => {
    for (const fila of nc.filas) {
      if (valor(nc, fila, 'tipo_cotizacion') !== 'imputable') continue;
      const sobre = Number(valor(nc, fila, 'no_cotizado_sobre_pnc'));
      if (valor(nc, fila, 'persona') === 'C') expect(sobre).toBeGreaterThan(1);
      if (valor(nc, fila, 'persona') === 'A') expect(sobre).toBeLessThan(1);
    }
  });
});
