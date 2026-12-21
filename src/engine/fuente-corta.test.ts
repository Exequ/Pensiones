import { describe, expect, it } from 'vitest';
import { articulosDe, fuenteCorta, normaCorta, organismoCorto } from './fuente-corta.ts';

const BOE = 'Boletín Oficial del Estado (BOE)';

describe('fuenteCorta: organismo y conjunto de datos', () => {
  it('Eurostat: nombre en español, sin código de serie', () => {
    const f = fuenteCorta({
      title: 'General government expenditure by function (COFOG) (gov_10a_exp)',
      publisher: 'Eurostat',
    });
    expect(f.texto).toBe('Eurostat, gasto de las Administraciones Públicas por función (COFOG)');
    expect(f.origen).toBe('tabla');
  });

  it('INE: sin número de tabla', () => {
    const f = fuenteCorta({
      title: 'Proyecciones de Población: flujos de inmigración exterior (tabla 36776)',
      publisher: 'Instituto Nacional de Estadística (INE)',
    });
    expect(f.texto).toBe(
      'Instituto Nacional de Estadística (INE), proyecciones de población, migraciones',
    );
  });

  it('IPC: sin identificador de serie ni base', () => {
    const f = fuenteCorta({
      title:
        'Índice de Precios de Consumo (IPC). Nacional, índice general (serie IPC290751, base 2025)',
      publisher: 'Instituto Nacional de Estadística (INE)',
    });
    expect(f.texto).toBe(
      'Instituto Nacional de Estadística (INE), Índice de Precios de Consumo (IPC), índice general',
    );
  });

  it('Comisión Europea: Informe sobre el envejecimiento 2024', () => {
    const f = fuenteCorta({
      title:
        'The 2024 Ageing Report: Economic and Budgetary Projections for the EU Member States (2022-2070), Statistical annex: cross-country tables',
      publisher:
        'Comisión Europea (DG ECFIN) y Comité de Política Económica (Grupo de Trabajo sobre Envejecimiento)',
    });
    expect(f.texto).toBe('Comisión Europea, Informe sobre el envejecimiento 2024');
  });

  it('hoja y tabla de una publicación de la Seguridad Social no se muestran', () => {
    const f = fuenteCorta({
      title: 'Pensionistas: serie histórica de pensionistas y pensiones (hoja «Pnes y ptas»)',
      publisher: 'Seguridad Social (Ministerio de Inclusión, Seguridad Social y Migraciones)',
    });
    expect(f.texto).toBe('Seguridad Social, serie histórica de pensionistas y pensiones');
  });

  it('elaboración propia: el modelo, sin «código del modelo y salidas de su ejecución»', () => {
    const f = fuenteCorta({
      title: 'M7 · Cobrado frente a cotizado: código del modelo y salidas de su ejecución',
      publisher: 'Elaboración propia: modelo M7',
    });
    expect(f.texto).toBe('Elaboración propia, modelo de cobrado frente a cotizado (M7)');
  });

  it('sin regla ni norma, limpia rótulos y marca el origen genérico', () => {
    const f = fuenteCorta({
      title: 'Estadística nueva de prueba (tabla 99999), hoja «Datos»',
      publisher: 'Organismo de prueba (siglas)',
    });
    expect(f.origen).toBe('generico');
    expect(f.texto).toBe('Organismo de prueba, Estadística nueva de prueba');
  });
});

describe('fuenteCorta: normas', () => {
  it('el texto refundido se nombra sin la fórmula del título del BOE', () => {
    const f = fuenteCorta({
      title:
        'Real Decreto Legislativo 8/2015, de 30 de octubre, por el que se aprueba el texto refundido de la Ley General de la Seguridad Social (texto consolidado)',
      publisher: BOE,
    });
    expect(f.texto).toBe(
      'Real Decreto Legislativo 8/2015, texto refundido de la Ley General de la Seguridad Social',
    );
    expect(f.origen).toBe('norma');
  });

  it('las versiones y los artículos de un mismo texto dan el mismo nombre', () => {
    const base =
      'Real Decreto Legislativo 8/2015, texto refundido de la Ley General de la Seguridad Social';
    for (const title of [
      'Real Decreto Legislativo 8/2015, texto refundido de la Ley General de la Seguridad Social (texto consolidado, última actualización publicada el 21/10/2026)',
      'Real Decreto Legislativo 8/2015, de 30 de octubre, texto refundido de la Ley General de la Seguridad Social, art. 214 (texto consolidado; última versión publicada el 24/12/2024)',
      'Real Decreto Legislativo 8/2015, TRLGSS: artículo 209, texto original (en vigor del 02/01/2016 al 31/12/2025)',
    ]) {
      expect(normaCorta(title), title).toBe(base);
    }
  });

  it('revalorización, SMI y presupuestos: nombre y año', () => {
    expect(
      normaCorta(
        'Real Decreto 1058/2022, de 27 de diciembre, sobre revalorización de las pensiones del sistema de la Seguridad Social, de las pensiones de Clases Pasivas y de otras prestaciones sociales públicas para el ejercicio 2023.',
      ),
    ).toBe('Real Decreto 1058/2022, revalorización de las pensiones para 2023');
    expect(
      normaCorta(
        'Real Decreto 87/2025, de 11 de febrero, por el que se fija el salario mínimo interprofesional para 2025.',
      ),
    ).toBe('Real Decreto 87/2025, salario mínimo interprofesional (SMI) para 2025');
    expect(
      normaCorta(
        'Ley 11/2020, de 30 de diciembre, de Presupuestos Generales del Estado para el año 2021.',
      ),
    ).toBe('Ley 11/2020, Presupuestos Generales del Estado para 2021');
  });

  it('una orden de cotización, con y sin número', () => {
    expect(
      normaCorta(
        'Orden PJC/297/2026, de 30 de marzo, por la que se desarrollan las normas legales de cotización a la Seguridad Social, desempleo, protección por cese de actividad, Fondo de Garantía Salarial y formación profesional para el ejercicio 2026.',
      ),
    ).toBe('Orden PJC/297/2026, normas de cotización a la Seguridad Social para 2026');
    expect(
      normaCorta(
        'Orden de 27 de enero de 1988 por la que se desarrollan las normas básicas de cotización a la Seguridad Social, Desempleo, Fondo de Garantía Salarial y Formación Profesional, contenidas en el Real Decreto 1683/1987, de 30 de diciembre.',
      ),
    ).toBe('Orden de 27 de enero de 1988, normas de cotización a la Seguridad Social');
  });

  it('un título que no es una norma no se trata como tal', () => {
    expect(normaCorta('Pensions at a Glance 2025: OECD and G20 Indicators')).toBeUndefined();
  });

  it('una norma nueva con título larguísimo se acota (y la prueba de /data la marcaría)', () => {
    const largo =
      'Real Decreto-ley 99/2030, de 1 de enero, por el que se adoptan medidas muy variadas en materia económica, tributaria, de transporte, de empleo, de vivienda, de Seguridad Social y de otras muchas cosas más';
    const n = normaCorta(largo) ?? '';
    expect(n.length).toBeLessThanOrEqual(140);
  });
});

describe('organismoCorto', () => {
  it('quita el detalle entre paréntesis cuando no hay regla', () => {
    expect(
      organismoCorto('Seguridad Social (Ministerio de Inclusión, Seguridad Social y Migraciones)'),
    ).toBe('Seguridad Social');
    expect(organismoCorto('Organismo raro (con detalle)')).toBe('Organismo raro');
  });
});

describe('articulosDe: solo artículos de normas, sin páginas ni tablas', () => {
  const BOE = 'Boletín Oficial del Estado (BOE)';
  it('conserva el artículo y quita las páginas del PDF y del BOE', () => {
    expect(
      articulosDe(BOE, 'Artículo 4.Uno, segundo párrafo; página 47 del PDF (BOE, pág. 45116)'),
    ).toEqual(['Artículo 4.Uno, segundo párrafo']);
    expect(articulosDe(BOE, 'art. 205.1.b) TRLGSS')).toEqual(['art. 205.1.b) TRLGSS']);
    expect(articulosDe(BOE, 'art. 205 TRLGSS; art. 31 Decreto 3158/1966; art. 205 TRLGSS')).toEqual(
      ['art. 205 TRLGSS', 'art. 31 Decreto 3158/1966'],
    );
  });

  it('quita las aclaraciones entre paréntesis y la vigencia, y no parte por el «;» de un paréntesis', () => {
    expect(
      articulosDe(
        BOE,
        'art. 209.1.b TRLGSS (art. único.23 RDL 2/2023; en vigor), en vigor desde 01/01/2026; DT 7.ª TRLGSS',
      ),
    ).toEqual(['art. 209.1.b TRLGSS', 'DT 7.ª TRLGSS']);
    expect(
      articulosDe(BOE, 'art. 31 Decreto 3158/1966 (redacción del RD 1795/2003), apartado 1'),
    ).toEqual(['art. 31 Decreto 3158/1966, apartado 1']);
  });

  it('descarta anexos, cuadros, tablas y páginas', () => {
    expect(articulosDe(BOE, 'Cuadro I.3 (página 19 del PDF), columna «01-01-20»')).toEqual([]);
    expect(articulosDe(BOE, 'Anexo I (Viudedad) del RD 241/2026')).toEqual([]);
    expect(articulosDe(BOE, 'art. 3, tabla de coeficientes')).toEqual([]);
  });

  it('solo para normas: una publicación de otro organismo no lleva artículos', () => {
    expect(articulosDe('Eurostat', 'art. 3')).toEqual([]);
    expect(articulosDe(BOE, undefined)).toEqual([]);
  });
});
