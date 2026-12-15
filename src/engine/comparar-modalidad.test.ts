/**
 * Comparación de la jubilación anticipada o demorada con la ordinaria y curva por edad (Fase RS).
 * Todo importe sale del motor: cada punto se contrasta con una llamada directa a `motor.jubilacion`.
 */
import { describe, expect, it } from 'vitest';
import {
  compararModalidad,
  compararOpcionesDemora,
  compararParcial,
  compararSinCurva,
  diferenciaFrente,
  efectoTope,
  mesesEntre,
  sumarMesesAFecha,
  type EntornoComparativa,
} from './comparar-modalidad.ts';
import type { EntradaJubilacion } from './fachada.ts';
import { motorDelRepositorio } from './repositorio.ts';
import { carreraSimple } from '../modules/tu-pension/mapeador.ts';

const motor = motorDelRepositorio();
const NACIMIENTO = '1964-06-01';

/** Carrera continua desde 1986-01 a 2.500 euros hasta el mes anterior a la jubilación. */
const entradaPara: EntornoComparativa['entradaPara'] = (fechaJubilacion, modalidad) => {
  const [anio = '', mes = ''] = fechaJubilacion.split('-');
  return {
    carrera: carreraSimple(
      { anio: 1986, mes: 1 },
      { anio: Number(anio), mes: Number(mes) },
      2500,
      0,
      'mitad',
    ),
    nacimiento: NACIMIENTO,
    fechaJubilacion,
    modalidad,
    opciones: { sexo: 'hombre', escenario: { ipc: 0.02 } },
  } satisfies EntradaJubilacion;
};
const entorno: EntornoComparativa = { motor, entradaPara };

describe('fechas auxiliares', () => {
  it('suma y resta meses y cuenta meses entre fechas', () => {
    expect(sumarMesesAFecha('2029-06-01', -12)).toBe('2028-06-01');
    expect(sumarMesesAFecha('2029-11-01', 3)).toBe('2030-02-01');
    expect(mesesEntre('2028-06-01', '2029-06-01')).toBe(12);
    expect(mesesEntre('2029-06-01', '2028-12-01')).toBe(-6);
  });

  it('la diferencia es en euros y en % de la ordinaria', () => {
    expect(diferenciaFrente(2000, 1800)).toEqual({ euros: -200, porcentaje: -10 });
    expect(diferenciaFrente(0, 100).porcentaje).toBeUndefined();
  });
});

describe('motor.fechaEdadOrdinaria', () => {
  it('devuelve la fecha en que se cumple la edad ordinaria con la carrera dada', () => {
    const r = motor.fechaEdadOrdinaria(entradaPara('2031-01-01', 'ordinaria'));
    expect(r).toEqual({ ok: true, fecha: '2029-06-01' });
  });

  it('con carrera corta, la edad ordinaria es la mayor (sin los años cotizados que dan la menor)', () => {
    const corta = {
      ...entradaPara('2035-01-01', 'ordinaria'),
      carrera: [{ desde: '2000-01', hasta: '2034-12', baseMensual: 2000 }],
    };
    const r = motor.fechaEdadOrdinaria(corta);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.fecha).toBe('2031-06-01');
  });
});

describe('compararModalidad', () => {
  it('anticipada voluntaria: los puntos son los del motor y la elegida reduce la pensión', () => {
    const c = compararModalidad(entorno, 'anticipada-voluntaria', '2028-06-01');
    if (!c.ok) throw new Error(c.mensaje);
    const { comparativa: k } = c;
    expect(k.fechaOrdinaria).toBe('2029-06-01');
    expect(k.mesesElegidaDesdeOrdinaria).toBe(-12);
    for (const p of k.puntos) {
      const m = motor.jubilacion(entradaPara(p.fechaJubilacion, p.modalidad));
      if (!m.ok) throw new Error('el motor no calcula el punto');
      expect(p.pensionMensual).toBe(m.detalle.pensionMensual);
    }
    const ord = motor.jubilacion(entradaPara('2029-06-01', 'ordinaria'));
    if (!ord.ok) throw new Error('el motor no calcula la ordinaria');
    expect(k.ordinaria.pensionMensual).toBe(ord.detalle.pensionMensual);
    expect(k.puntos.filter((p) => p.elegido).length).toBe(1);
    expect(k.diferencia?.euros ?? 0).toBeLessThan(0);
    // Cada punto anticipado reduce más que el siguiente más cercano a la ordinaria.
    const anticipados = k.puntos.filter((p) => p.mesesDesdeOrdinaria < 0);
    for (let i = 1; i < anticipados.length; i += 1) {
      expect(anticipados[i]!.pensionMensual).toBeGreaterThan(anticipados[i - 1]!.pensionMensual);
    }
  });

  it('la curva de la voluntaria no pasa del máximo de adelanto que admite el motor', () => {
    const c = compararModalidad(entorno, 'anticipada-voluntaria', '2028-06-01');
    if (!c.ok) throw new Error(c.mensaje);
    const mas = Math.min(...c.comparativa.puntos.map((p) => p.mesesDesdeOrdinaria));
    const motorMas = motor.jubilacion(
      entradaPara(sumarMesesAFecha('2029-06-01', mas - 3), 'anticipada-voluntaria'),
    );
    expect(motorMas.ok && motorMas.detalle.requisitos.find((q) => q.id === 'edad')?.cumple).toBe(
      false,
    );
  });

  it('demorada: la pensión crece con los meses de demora', () => {
    const c = compararModalidad(entorno, 'demorada', '2031-06-01');
    if (!c.ok) throw new Error(c.mensaje);
    const demoras = c.comparativa.puntos.filter((p) => p.mesesDesdeOrdinaria > 0);
    expect(demoras.length).toBeGreaterThan(1);
    expect(c.comparativa.diferencia?.euros ?? 0).toBeGreaterThan(0);
    // El porcentaje adicional se devenga por años completos de demora: se comparan los años completos.
    const completos = demoras.filter((p) => p.mesesDesdeOrdinaria % 12 === 0);
    expect(completos.length).toBeGreaterThan(1);
    for (let i = 1; i < completos.length; i += 1) {
      expect(completos[i]!.pensionMensual).toBeGreaterThan(completos[i - 1]!.pensionMensual);
    }
  });

  it('una jubilación elegida sin derecho no entra en la curva ni da diferencia', () => {
    const c = compararModalidad(entorno, 'anticipada-voluntaria', '2024-06-01');
    if (!c.ok) throw new Error(c.mensaje);
    expect(c.comparativa.puntos.some((p) => p.elegido)).toBe(false);
    expect(c.comparativa.diferencia).toBeUndefined();
  });
});

describe('compararParcial', () => {
  const conParcial = (fecha: string, modalidad: Parameters<typeof entradaPara>[1]) => ({
    ...entradaPara(fecha, modalidad),
    opciones: {
      sexo: 'hombre' as const,
      escenario: { ipc: 0.02 },
      parcial: { reduccionJornadaPct: 50, conRelevo: false },
    },
  });
  const entornoParcial: EntornoComparativa = { motor, entradaPara: conParcial };

  it('da dos puntos, la ordinaria y la parcial, y la parcial es el cincuenta por ciento', () => {
    const c = compararParcial(entornoParcial, '2029-06-01');
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(c.comparativa.puntos.map((p) => p.modalidad)).toEqual(['ordinaria', 'parcial']);
    const ordinaria = c.comparativa.ordinaria.pensionMensual;
    const parcial = c.comparativa.puntos.find((p) => p.modalidad === 'parcial');
    expect(parcial?.pensionMensual).toBeCloseTo(ordinaria / 2, 2);
    expect(c.comparativa.diferencia?.porcentaje).toBeCloseTo(-50, 6);
    const directa = motor.jubilacion(conParcial('2029-06-01', 'parcial'));
    expect(directa.ok && directa.detalle.pensionMensual).toBe(parcial?.pensionMensual);
  });

  it('sin derecho (antes de la edad ordinaria y sin relevo) solo queda la ordinaria', () => {
    const c = compararParcial(entornoParcial, '2028-06-01');
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(c.comparativa.puntos.map((p) => p.modalidad)).toEqual(['ordinaria']);
    expect(c.comparativa.diferencia).toBeUndefined();
  });
});

describe('compararSinCurva con la jubilación activa y la flexible (Fase RS3)', () => {
  const conOpciones =
    (extra: object) => (fecha: string, modalidad: Parameters<typeof entradaPara>[1]) => ({
      ...entradaPara(fecha, modalidad),
      opciones: { sexo: 'hombre' as const, escenario: { ipc: 0.02 }, ...extra },
    });

  it('la activa con dos años de demora da dos puntos y el cincuenta y cinco por ciento de la demorada', () => {
    const entradaActiva = conOpciones({
      activa: { mesesEnActiva: 0, autonomoConTrabajador: false },
    });
    const c = compararSinCurva({ motor, entradaPara: entradaActiva }, 'activa', '2031-06-01');
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(c.comparativa.puntos.map((p) => p.modalidad)).toEqual(['ordinaria', 'activa']);
    const directa = motor.jubilacion(entradaActiva('2031-06-01', 'activa'));
    const activa = c.comparativa.puntos.find((p) => p.modalidad === 'activa');
    expect(directa.ok && directa.detalle.pensionMensual).toBe(activa?.pensionMensual);
    const demorada = motor.jubilacion({
      ...entradaPara('2031-06-01', 'demorada'),
      opciones: { sexo: 'hombre', escenario: { ipc: 0.02 }, aplicarMinimos: false },
    });
    expect(demorada.ok && demorada.detalle.pensionMensual * 0.55).toBeCloseTo(
      activa?.pensionMensual ?? 0,
      2,
    );
  });

  it('la flexible con jornada del cincuenta por ciento es la mitad de la ordinaria', () => {
    const entradaFlexible = conOpciones({
      flexible: { cuentaPropia: false, jornadaPct: 50, mesesHastaInicio: 0 },
    });
    const c = compararSinCurva({ motor, entradaPara: entradaFlexible }, 'flexible', '2029-06-01');
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    const flexible = c.comparativa.puntos.find((p) => p.modalidad === 'flexible');
    expect(flexible?.pensionMensual).toBeCloseTo(c.comparativa.ordinaria.pensionMensual / 2, 2);
    expect(c.comparativa.diferencia?.porcentaje).toBeCloseTo(-50, 6);
  });
});

describe('compararOpcionesDemora', () => {
  const entrada = entradaPara('2032-06-01', 'demorada');

  it('calcula las tres formas con el motor y cada cifra coincide con la llamada directa', () => {
    const r = compararOpcionesDemora(motor, entrada);
    expect(r.map((o) => o.opcion)).toEqual(['porcentaje', 'tanto-alzado', 'mixta']);
    for (const o of r) {
      const directa = motor.jubilacion({
        ...entrada,
        opciones: { ...entrada.opciones, demora: { opcion: o.opcion } },
      });
      expect(o.ok).toBe(true);
      if (!o.ok || !directa.ok) continue;
      expect(o.pensionMensual).toBe(directa.detalle.pensionMensual);
      expect(o.pagoUnico).toBe(directa.detalle.pagoUnicoDemora);
    }
    const [porcentaje, tantoAlzado, mixta] = r;
    expect(porcentaje?.ok && porcentaje.pagoUnico).toBe(0);
    expect(tantoAlzado?.ok && tantoAlzado.pagoUnico).toBeGreaterThan(0);
    expect(mixta?.ok && mixta.pagoUnico).toBeGreaterThan(0);
  });

  it('la combinada no está disponible con menos de dos años y lo dice', () => {
    const r = compararOpcionesDemora(motor, entradaPara('2030-06-01', 'demorada'));
    const mixta = r[2];
    expect(mixta?.ok).toBe(false);
    if (mixta && !mixta.ok) expect(mixta.mensaje.length).toBeGreaterThan(5);
    expect(r[0]?.ok).toBe(true);
  });
});

describe('efectoTope', () => {
  const entrada: EntradaJubilacion = {
    ...entradaPara('2029-06-01', 'ordinaria'),
    carrera: [{ desde: '1986-01', hasta: '2029-05', baseMensual: 20000 }],
  };

  it('con la pensión limitada, da la pensión con y sin el límite del motor', () => {
    const con = motor.jubilacion(entrada);
    if (!con.ok) throw new Error('no calcula');
    expect(con.detalle.estado).toBe('maxima');
    const e = efectoTope(motor, entrada, con.detalle);
    const sin = motor.jubilacion({
      ...entrada,
      opciones: { ...entrada.opciones, aplicarPensionMaxima: false },
    });
    if (!sin.ok) throw new Error('no calcula');
    expect(e?.sinLimite).toBe(sin.detalle.pensionMensual);
    expect(e?.conLimite).toBe(con.detalle.pensionMensual);
    expect(e?.diferencia).toBeGreaterThan(0);
  });

  it('sin limitación no hay efecto', () => {
    const r = motor.jubilacion(entradaPara('2029-06-01', 'ordinaria'));
    if (!r.ok) throw new Error('no calcula');
    expect(efectoTope(motor, entradaPara('2029-06-01', 'ordinaria'), r.detalle)).toBeUndefined();
  });
});
