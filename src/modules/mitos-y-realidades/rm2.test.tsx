/**
 * Fase RM2: revisión de las tarjetas de la hucha, de los cotizantes y del déficit. Los cálculos nuevos
 * se comprueban contra los ficheros de /data leídos aquí por separado, no contra el propio módulo.
 */
import { render } from '@testing-library/react';
import pibJson from '../../../data/macro/pib-ine.json';
import afiliacionJson from '../../../data/sistema/afiliacion-anual.json';
import deficitJson from '../../../data/sistema/deficit-presupuestario-seguridad-social.json';
import ejecucionCsv from '../../../data/sistema/presupuesto-ss-ejecucion.csv?raw';
import fondoCsv from '../../../data/sistema/fondo-reserva-anual.csv?raw';
import pensionistasJson from '../../../data/sistema/pensionistas-pensiones-historico.json';
import relacionJson from '../../../data/sistema/relacion-afiliados-pensiones.json';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { formatearNumero } from '../../engine/formato';
import { ANCLA_PRESTAMOS_PRACTICA } from '../hucha/apartados';
import { datosMitos } from './datos-mitos';
import MitosYRealidades from './Pagina';

interface Serie {
  readonly id: string;
  readonly points: readonly { readonly period: string; readonly value: number }[];
}
const FICHEROS: Readonly<Record<string, { readonly series: readonly Serie[] }>> = {
  'data/macro/pib-ine.json': pibJson,
  'data/sistema/afiliacion-anual.json': afiliacionJson,
  'data/sistema/deficit-presupuestario-seguridad-social.json': deficitJson,
  'data/sistema/pensionistas-pensiones-historico.json': pensionistasJson,
  'data/sistema/relacion-afiliados-pensiones.json': relacionJson,
};
const serie = (fichero: string, id: string): Map<number, number> => {
  const s = FICHEROS[fichero]?.series.find((x) => x.id === id);
  if (!s) throw new Error(`Falta ${id}`);
  return new Map(s.points.map((p) => [Number(p.period), p.value]));
};

/** Importe de la ejecución a fin de año (T4, columna principal) de un concepto. */
function ejecucion(anio: number, tabla: string, concepto: string): number {
  const lineas = ejecucionCsv.split('\n');
  const fila = lineas.find((l) =>
    l.startsWith(`${String(anio)},${String(anio)}-T4,${tabla},${concepto},principal,`),
  );
  if (!fila) throw new Error(`Falta ${concepto} de ${String(anio)}`);
  return Number(fila.split(',')[7]);
}

function pintar() {
  return render(
    <MemoryRouter>
      <MitosYRealidades />
    </MemoryRouter>,
  );
}

describe('fase RM2: cálculos contra los datos', () => {
  it('el peso del MEI en las dotaciones al Fondo coincide con la tabla anual del Fondo', () => {
    const filas = fondoCsv
      .trim()
      .split('\n')
      .slice(1)
      .map((l) => l.split(','));
    const cab = fondoCsv.split('\n')[0]?.split(',') ?? [];
    const col = (n: string) => cab.indexOf(n);
    const conMei = filas.filter((f) => Number(f[col('dotaciones_mei_anuales_meur')]) > 0);
    const mei = conMei.reduce((a, f) => a + Number(f[col('dotaciones_mei_anuales_meur')]), 0);
    const dot = conMei.reduce((a, f) => a + Number(f[col('dotaciones_anuales_meur')]), 0);
    const p = datosMitos().hucha.pesoMei;
    expect(p.desde).toBe(Number(conMei[0]?.[0]));
    expect(p.mei).toBeCloseTo(mei, 6);
    expect(p.dotaciones).toBeCloseTo(dot, 6);
    expect(p.peso).toBeCloseTo(mei / dot, 12);
    expect(p.peso).toBeGreaterThan(0.5);
  });

  it('las transferencias anuales del Estado son la suma de sus cuatro trimestres y no hay disposiciones del Fondo desde entonces', () => {
    const tr = datosMitos().hucha.transferencias;
    const anual = serie(
      'data/sistema/deficit-presupuestario-seguridad-social.json',
      'transferencias-estado-corrientes',
    );
    expect(tr.ultimo.valor).toBeCloseTo(anual.get(tr.ultimo.anio) ?? Number.NaN, 6);
    expect(tr.trimestres).toHaveLength(4);
    expect(tr.trimestres.reduce((a, t) => a + t.valor, 0)).toBeCloseTo(tr.ultimo.valor, 6);
    const h = datosMitos().hucha;
    expect(h.aniosSinDisposiciones.at(-1)).toBe(tr.ultimo.anio);
    expect(h.ultimaDisposicion).not.toBeNull();
  });

  it('cotizaciones menos gasto en pensiones contributivas, contra la ejecución y el PIB', () => {
    const cg = datosMitos().saldo.cotGasto;
    const cot = ejecucion(cg.anio, 'ingresos', '1. COTIZACIONES SOCIALES');
    const gasto =
      ejecucion(cg.anio, 'gastos-cap4', 'SUMA DE PENSIONES') +
      ejecucion(
        cg.anio,
        'gastos-cap4-no-contributivas',
        'COMPL. A MÍNIMOS PENSIONES CONTRIBUTIVAS',
      );
    const pib = serie('data/macro/pib-ine.json', 'pib-corriente').get(cg.anio) ?? Number.NaN;
    expect(cg.cotizaciones).toBeCloseTo(cot, 6);
    expect(cg.gasto).toBeCloseTo(gasto, 6);
    expect(cg.diferencia).toBeCloseTo(cot - gasto, 6);
    expect(cg.diferenciaPib ?? Number.NaN).toBeCloseTo((cot - gasto) / pib, 12);
  });

  it('afiliados necesarios por pensionista = gasto / cotización media, entre pensionistas', () => {
    const c = datosMitos().cotizantes;
    const anio = c.necesaria.anio;
    const cot = ejecucion(anio, 'ingresos', '1. COTIZACIONES SOCIALES');
    const gasto =
      ejecucion(anio, 'gastos-cap4', 'SUMA DE PENSIONES') +
      ejecucion(anio, 'gastos-cap4-no-contributivas', 'COMPL. A MÍNIMOS PENSIONES CONTRIBUTIVAS');
    const afiliados =
      serie('data/sistema/afiliacion-anual.json', 'media-anual-total-sistema').get(anio) ??
      Number.NaN;
    const pensionistas =
      serie('data/sistema/pensionistas-pensiones-historico.json', 'pensionistas').get(anio) ??
      Number.NaN;
    const necesaria = gasto / (cot / afiliados) / pensionistas;
    expect(c.necesaria.necesaria).toBeCloseTo(necesaria, 10);
    expect(c.actual).toBeCloseTo(
      serie(
        'data/sistema/relacion-afiliados-pensiones.json',
        'afiliados-diciembre-por-pensionista',
      ).get(anio) ?? Number.NaN,
      10,
    );
    // La variante sin accidentes de trabajo, cese de actividad ni MEI necesita más afiliados.
    expect(c.necesariaSinOtras?.necesaria ?? 0).toBeGreaterThan(c.necesaria.necesaria);
  });

  it('a fin del año de la declaración, la deuda con el Estado es todo lo prestado: no se ha devuelto nada', () => {
    const p = datosMitos().hucha.prestamos;
    expect(p.devuelto).toBe(0);
    expect(p.antiguos.importe + p.recientes.importe).toBeCloseTo(p.saldoDeclaracion, 6);
    expect(p.sinIntereses).toBe(true);
    expect(p.plazoAnios).not.toBeNull();
    expect(p.primerVencimiento).toBeGreaterThan(p.anioDeclaracion);
    expect(p.saldo.aniosNegativos).toBe(p.saldo.anios);
  });
});

describe('fase RM2: texto visible de las tarjetas', () => {
  it('la hucha destaca en negrita los meses de gasto y enlaza los préstamos de «La hucha»', () => {
    const t = pintar().container.querySelector('#hucha-vaciada');
    const resumen = t?.querySelector('.mito-resumen');
    const fuerte = resumen?.querySelector('strong');
    const meses = datosMitos().hucha.mesesEjecucion.at(-1);
    expect(fuerte?.textContent).toContain(
      `únicamente ${formatearNumero(meses?.valor ?? 0, { decimales: 1 })} meses de gasto en pensiones contributivas`,
    );
    const texto = resumen?.textContent ?? '';
    expect(texto).toMatch(/^No está vacía, pero cubre muy poco\./);
    expect(texto).toContain('no genera derecho a prestaciones');
    expect(texto).toContain('¿Una cotización adicional que no genera derecho a prestaciones, es');
    expect(texto).toMatch(/no lo cubre el Fondo, sino el Estado/);
    const enlace = [...(resumen?.querySelectorAll('a') ?? [])].find((a) =>
      /La hucha/.test(a.textContent),
    );
    expect(enlace?.getAttribute('href')).toBe('/hucha');
    expect(ANCLA_PRESTAMOS_PRACTICA).toBe('prestamos-en-la-practica');
  });

  it('los cotizantes dan la ratio necesaria tras la apertura, con su desplegable «Cómo se calcula»', () => {
    const t = pintar().container.querySelector('#menos-cotizantes-por-pensionista');
    const parrafos = [...(t?.querySelectorAll('.mito-resumen > p') ?? [])].map(
      (p) => p.textContent,
    );
    expect(parrafos[0]).toMatch(/^En los últimos años, no; en las proyecciones, sí\./);
    const c = datosMitos().cotizantes;
    expect(parrafos[1]).toContain(
      `${formatearNumero(c.necesaria.necesaria, { decimales: 2 })} afiliados por pensionista`,
    );
    expect(parrafos[1]).toContain('cálculo de la web');
    const plegable = t?.querySelector('.mito-resumen details');
    expect(plegable?.querySelector('summary')?.textContent).toBe('Cómo se calcula');
    expect(plegable?.hasAttribute('open')).toBe(false);
  });

  it('el déficit responde en millones de euros al año y en % del PIB; los tres saldos van plegados', () => {
    const t = pintar().container.querySelector('#sistema-en-deficit');
    const resumen = t?.querySelector('.mito-resumen')?.textContent ?? '';
    expect(resumen).toMatch(/^Sí: las cotizaciones no alcanzan/);
    expect(resumen).toContain('millones de euros al año');
    expect(resumen).toContain('del PIB');
    expect(resumen).toContain('cotizaciones menos gasto en pensiones contributivas');
    expect(resumen).not.toMatch(/presupuestario no financiero|déficit contributivo/);
    const detalle = t?.querySelector('.mito-detalle')?.textContent ?? '';
    for (const m of ['Saldo presupuestario no financiero', 'Saldo presupuestario total', 'SEC'])
      expect(detalle).toContain(m);
    const destinos = [...(t?.querySelectorAll('.mito-enlaces a') ?? [])].map((a) =>
      a.getAttribute('href'),
    );
    expect(destinos).toEqual(
      expect.arrayContaining(['/financiacion-y-deficit', '/escala-del-gasto']),
    );
  });
});
