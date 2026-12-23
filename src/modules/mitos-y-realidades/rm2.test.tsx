/**
 * Fase RM2: revisión de las tarjetas de la hucha, de los cotizantes y del déficit. Los cálculos nuevos
 * se comprueban contra los ficheros de /data leídos aquí por separado, no contra el propio módulo.
 */
import { fireEvent, render } from '@testing-library/react';
import pibJson from '../../../data/macro/pib-ine.json';
import afiliacionJson from '../../../data/sistema/afiliacion-anual.json';
import clasesPasivasJson from '../../../data/sistema/clases-pasivas-estado.json';
import esadeJson from '../../../data/sistema/esadeecpol-brecha-contributiva.json';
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
import { PREGUNTA_DEL_USUARIO_MEI } from './textos-usuario';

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
    const mei = ejecucion(anio, 'ingresos-cap1-cap4', 'MECANISMO DE EQUIDAD INTERGENERACIONAL');
    const cese = ejecucion(anio, 'ingresos-cap1-cap4', 'CESE ACTIVIDAD TRABAJADORES AUTÓNOMOS');
    const pensiones = ejecucion(anio, 'gastos-cap4', 'SUMA DE PENSIONES');
    const minimos = ejecucion(
      anio,
      'gastos-cap4-no-contributivas',
      'COMPL. A MÍNIMOS PENSIONES CONTRIBUTIVAS',
    );
    const afiliados =
      serie('data/sistema/afiliacion-anual.json', 'media-anual-total-sistema').get(anio) ??
      Number.NaN;
    const pensionistas =
      serie('data/sistema/pensionistas-pensiones-historico.json', 'pensionistas').get(anio) ??
      Number.NaN;
    const ratio = (cotizaciones: number, gasto: number) =>
      gasto / (cotizaciones / afiliados) / pensionistas;
    // Principal (RA5b): cotizaciones sin MEI ni cese frente a todas las prestaciones que pagan
    // (pensiones, incapacidad temporal y otras), sin cese, complemento a mínimos ni Clases Pasivas.
    const ceseGasto = datosMitos().saldo.ceseGasto;
    const prestaciones =
      pensiones +
      ejecucion(anio, 'gastos-cap4', 'SUMA DE SUBSIDIOS Y OTRAS PRESTACIONES') -
      ceseGasto;
    expect(c.gastoPrestaciones.total).toBeCloseTo(prestaciones, 6);
    expect(c.necesaria.necesaria).toBeCloseTo(ratio(cot - mei - cese, prestaciones), 10);
    expect(c.cotizacionesConDerecho).toBeCloseTo(cot - mei - cese, 6);
    // Variantes del desplegable: con el complemento a mínimos y, además, con el MEI y el cese.
    expect(c.necesariaConMinimos.necesaria).toBeCloseTo(
      ratio(cot - mei - cese, prestaciones + minimos),
      10,
    );
    expect(c.necesariaTodas.necesaria).toBeCloseTo(
      ratio(cot, prestaciones + minimos + ceseGasto),
      10,
    );
    // La ratio que hubo usa la misma media anual de afiliados: su cociente con la necesaria es la
    // parte de las prestaciones que cubren las cotizaciones (la brecha sin Clases Pasivas).
    expect(c.actual).toBeCloseTo(afiliados / pensionistas, 10);
    expect(c.actual / c.necesaria.necesaria).toBeCloseTo((cot - mei - cese) / prestaciones, 10);
    const br = datosMitos().saldo.brecha;
    expect(c.gastoPrestaciones.total - c.cotizacionesConDerecho).toBeCloseTo(
      br.brechaSeguridadSocial,
      6,
    );
  });

  it('brecha contributiva: Seguridad Social (ejecución) y Clases Pasivas (IGAE), contra los datos', () => {
    const b = datosMitos().saldo.brecha;
    const a = b.anio;
    const cot = ejecucion(a, 'ingresos', '1. COTIZACIONES SOCIALES');
    const mei = ejecucion(a, 'ingresos-cap1-cap4', 'MECANISMO DE EQUIDAD INTERGENERACIONAL');
    const ceseCot = ejecucion(a, 'ingresos-cap1-cap4', 'CESE ACTIVIDAD TRABAJADORES AUTÓNOMOS');
    const pensiones = ejecucion(a, 'gastos-cap4', 'SUMA DE PENSIONES');
    const it_ = ejecucion(a, 'gastos-cap4', 'INCAPACIDAD TEMPORAL');
    const subsidios = ejecucion(a, 'gastos-cap4', 'SUMA DE SUBSIDIOS Y OTRAS PRESTACIONES');
    const ceseGasto =
      ejecucion(a, 'gastos-cap4', 'PRESTACIÓN + CUOTAS CESE ACTIVIDAD (*)') +
      ejecucion(a, 'gastos-cap4', 'PRESTACIÓN + CUOTAS CESE ACTIVIDAD DERIVADO DANA 2024');
    const cp = (id: string) => {
      const x = clasesPasivasJson.data.find((y) => y.id === id);
      if (!x || x.period !== String(a)) throw new Error(`Falta ${id}`);
      return x.value;
    };
    const pensionesCp = cp('pensiones-clases-pasivas-2025');
    const cuota = cp('cuota-derechos-pasivos-2025');
    const gasto = pensiones + pensionesCp + it_ + (subsidios - it_ - ceseGasto);
    const ingresos = cot - mei - ceseCot + cuota;
    const pib = serie('data/macro/pib-ine.json', 'pib-corriente').get(a) ?? Number.NaN;
    expect(b.gasto).toBeCloseTo(gasto, 6);
    expect(b.ingresos).toBeCloseTo(ingresos, 6);
    expect(b.brecha).toBeCloseTo(gasto - ingresos, 6);
    expect(b.brechaPib).toBeCloseTo((gasto - ingresos) / pib, 12);
    expect(b.brechaSeguridadSocial + b.brechaClasesPasivas).toBeCloseTo(b.brecha, 6);
    expect(b.brechaClasesPasivas).toBeCloseTo(pensionesCp - cuota, 6);
    // La cifra de EsadeEcPol es la del dato, no la de la web.
    const esade = datosMitos().saldo.esade.brechaMillones.valor;
    expect(esade).toBe(
      esadeJson.data.find((x) => x.id === 'brecha-2025-millones')?.value ?? Number.NaN,
    );
  });

  it('transferencias del Estado: gasto no contributivo, resto y brecha de la Seguridad Social', () => {
    const s = datosMitos().saldo;
    const a = s.brecha.anio;
    const total = ejecucion(a, 'gastos-cap4-no-contributivas', 'TOTAL');
    const minimos = ejecucion(
      a,
      'gastos-cap4-no-contributivas',
      'COMPL. A MÍNIMOS PENSIONES CONTRIBUTIVAS',
    );
    const tr =
      serie(
        'data/sistema/deficit-presupuestario-seguridad-social.json',
        'transferencias-estado-corrientes',
      ).get(a) ?? Number.NaN;
    expect(s.reparto.transferencias).toBeCloseTo(tr, 6);
    expect(s.reparto.gastoNoContributivo).toBeCloseTo(total, 6);
    expect(s.reparto.restantes).toBeCloseTo(tr - total, 6);
    expect(s.noContributivo.complementoMinimos).toBeCloseTo(minimos, 6);
    expect(
      s.noContributivo.complementoMinimos +
        s.noContributivo.pensionesNoContributivas +
        s.noContributivo.resto,
    ).toBeCloseTo(total, 6);
  });

  it('fase RM: el resto de la brecha que no cubren las transferencias cuadra con la ejecución', () => {
    const s = datosMitos().saldo;
    const a = s.brecha.anio;
    const e = (tabla: string, concepto: string) => ejecucion(a, tabla, concepto);
    const r = s.restoBrecha;
    expect(r.restoSinCubrir).toBeCloseTo(s.brecha.brechaSeguridadSocial - s.reparto.restantes, 6);
    expect(r.prestamoEstado).toBeCloseTo(e('ingresos', '9. PASIVOS FINANCIEROS'), 6);
    const gestion =
      e('gastos', '1. GASTOS DE PERSONAL') +
      e('gastos', '2. GASTOS CORRIENTES BIENES Y SERVICIOS') +
      e('gastos', '3. GASTOS FINANCIEROS') +
      e('gastos', 'SUMA DE OPERACIONES DE CAPITAL');
    expect(r.gastosGestion).toBeCloseTo(gestion, 6);
    expect(r.deficitTotal).toBeCloseTo(
      e('gastos', 'TOTAL GASTOS') - e('ingresos', 'TOTAL INGRESOS'),
      6,
    );
    // Identidad contable: las partidas suman el resto sin cubrir.
    expect(Math.abs(r.descuadre)).toBeLessThan(1e-6);
    expect(r.prestamoEstado + r.otrosIngresosNetos + r.deficitTotal - r.gastosGestion).toBeCloseTo(
      r.restoSinCubrir,
      6,
    );
    // Ese año el Fondo de Reserva no tuvo disposiciones.
    expect(s.disposicionFondoUltimo).toEqual({ anio: a, valor: 0 });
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
    const respuesta = t?.querySelector('.mito-respuesta');
    const fuerte = respuesta?.querySelector('strong.mito-enfasis');
    const meses = datosMitos().hucha.mesesEjecucion.at(-1);
    expect(fuerte?.textContent).toContain(
      `únicamente ${formatearNumero(meses?.valor ?? 0, { decimales: 1 })} meses de gasto en pensiones contributivas`,
    );
    const texto = resumen?.textContent ?? '';
    expect(respuesta?.textContent).toMatch(/^No está vacía, pero cubre muy poco\./);
    expect(texto).toContain('no genera derecho a prestaciones');
    // Fase RM2b: la pregunta del usuario, literal, en el recuadro de la palabra «cotización».
    const boton = resumen?.querySelector('button.palabra-nota-boton');
    expect(boton?.textContent).toBe('cotización');
    expect(boton?.getAttribute('aria-expanded')).toBe('false');
    const caja = resumen?.querySelector(
      `#${CSS.escape(boton?.getAttribute('aria-controls') ?? '')}`,
    );
    expect(caja?.textContent).toBe(PREGUNTA_DEL_USUARIO_MEI);
    expect(caja?.hasAttribute('hidden')).toBe(true);
    expect(PREGUNTA_DEL_USUARIO_MEI).toBe(
      '¿Una cotización adicional que no genera derecho a prestaciones, se puede considerar realmente una cotización, o se parece más a un impuesto?',
    );
    // Ya no es un párrafo propio.
    const parrafos = [...(resumen?.querySelectorAll(':scope > p') ?? [])];
    expect(parrafos.some((p) => p.textContent.startsWith('¿'))).toBe(false);
    expect(texto).toMatch(/no lo cubre el Fondo, sino el Estado/);
    const enlace = [...(resumen?.querySelectorAll('a') ?? [])].find((a) =>
      /La hucha/.test(a.textContent),
    );
    expect(enlace?.getAttribute('href')).toBe('/hucha');
    expect(ANCLA_PRESTAMOS_PRACTICA).toBe('prestamos-en-la-practica');
  });

  it('los cotizantes dan la ratio necesaria tras la apertura, con su desplegable «Cómo se calcula»', () => {
    const t = pintar().container.querySelector('#menos-cotizantes-por-pensionista');
    const parrafos = [...(t?.querySelectorAll('.mito-respuesta, .mito-resumen > p') ?? [])].map(
      (p) => p.textContent,
    );
    expect(parrafos[0]).toMatch(/^En los últimos años, no; en las proyecciones, sí\./);
    const c = datosMitos().cotizantes;
    expect(parrafos[2]).toContain(
      `${formatearNumero(c.necesaria.necesaria, { decimales: 2 })} afiliados por pensionista`,
    );
    expect(parrafos[2]).toContain('cálculo de la web');
    const plegable = t?.querySelector('.mito-resumen details');
    expect(plegable?.querySelector('summary')?.textContent).toBe('Cómo se calcula');
    expect(plegable?.hasAttribute('open')).toBe(false);
  });

  it('el déficit responde con la brecha contributiva, EsadeEcPol y las transferencias; los tres saldos van plegados', () => {
    const t = pintar().container.querySelector('#sistema-en-deficit');
    const parrafos = [...(t?.querySelectorAll('.mito-respuesta, .mito-resumen > p') ?? [])].map(
      (p) => p.textContent,
    );
    const resumen = parrafos.join(' ');
    const b = datosMitos().saldo.brecha;
    expect(parrafos[0]).toMatch(/^Sí: las cotizaciones no alcanzan/);
    expect(parrafos[1]).toContain('brecha contributiva');
    expect(parrafos[1]?.replace(/\s/g, ' ')).toContain(
      `${formatearNumero(b.brecha, { decimales: 0 })} millones de euros al año`,
    );
    expect(parrafos[1]).toContain('del PIB');
    expect(parrafos[1]).toContain('cálculo de la web');
    expect(parrafos[1]).toContain('Según EsadeEcPol');
    expect(parrafos[2]).toContain('transferencias corrientes del Estado');
    expect(parrafos[2]).toContain('gasto no contributivo');
    expect(parrafos[2]).toContain('Clases Pasivas');
    expect(resumen).not.toMatch(/presupuestario no financiero|déficit contributivo/);
    // Fase RM: el préstamo del Estado solo aparece en la línea de cómo se cubre el resto de la brecha,
    // y no se suma a las transferencias.
    expect(`${parrafos[1] ?? ''} ${parrafos[2] ?? ''}`).not.toMatch(/préstamo/);
    const rb = datosMitos().saldo.restoBrecha;
    expect(parrafos[3]?.replace(/\s/g, ' ')).toContain(
      `Los ${formatearNumero(rb.restoSinCubrir, { decimales: 0 })} millones de euros restantes`,
    );
    expect(parrafos[3]?.replace(/\s/g, ' ')).toContain(
      `préstamo del Estado del año (${formatearNumero(rb.prestamoEstado, { decimales: 0 })} millones de euros)`,
    );
    expect(parrafos[3]).toContain('tesorería');
    expect(parrafos[3]).toContain('gastos de gestión');
    expect(parrafos[3]).toContain('Fondo de Reserva no aportó nada');
    const detalle = t?.querySelector('.mito-detalle')?.textContent ?? '';
    for (const m of [
      'Saldo presupuestario no financiero',
      'Saldo presupuestario total',
      'SEC',
      'Variante de perímetro estrecho',
      'No entran',
    ])
      expect(detalle).toContain(m);
    const destinos = [...(t?.querySelectorAll('.mito-enlaces a') ?? [])].map((a) =>
      a.getAttribute('href'),
    );
    expect(destinos).toEqual(
      expect.arrayContaining(['/financiacion-y-deficit', '/escala-del-gasto']),
    );
  });
});

describe('fase RM2b: recuadro de la palabra «cotización»', () => {
  it('se abre y se cierra al pulsar y se cierra con Escape (el paso del ratón lo resuelve el CSS)', () => {
    const t = pintar().container.querySelector('#hucha-vaciada');
    const boton = t?.querySelector<HTMLButtonElement>('button.palabra-nota-boton');
    const caja = t?.querySelector(`#${CSS.escape(boton?.getAttribute('aria-controls') ?? '')}`);
    if (!boton || !caja) throw new Error('Falta el recuadro');
    expect(boton.parentElement?.classList.contains('palabra-nota')).toBe(true);
    fireEvent.click(boton);
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(caja.hasAttribute('hidden')).toBe(false);
    fireEvent.keyDown(boton, { key: 'Escape' });
    expect(caja.hasAttribute('hidden')).toBe(true);
    fireEvent.click(boton);
    fireEvent.click(boton);
    expect(caja.hasAttribute('hidden')).toBe(true);
  });
});
