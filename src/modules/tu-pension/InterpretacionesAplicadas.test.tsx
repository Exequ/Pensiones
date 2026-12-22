/**
 * Interpretaciones de la norma junto al resultado (fases RV3 y RA5). Solo las que llevan aviso y
 * cambian el importe de la persona, con la que se aplica y lo que daría la otra, calculado con el
 * motor. Sin selector, sin estados y sin las lecturas que no llevan aviso.
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { formatearEuros } from '../../engine/formato';
import { lecturaPorId } from '../../engine/lecturas';
import { calcularTuPension, type Dependencias } from './calcular';
import { InterpretacionesAplicadas } from './InterpretacionesAplicadas';
import { interpretacionesQueCambian } from './interpretaciones-aplicadas';
import { formularioAEntrada } from './mapeador';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { FORMULARIO_BASE } from './pruebas';
import { catalogoPorDefecto } from './referencias-datos';
import type { FormularioTuPension } from './tipos';

afterEach(cleanup);

const deps: Dependencias = {
  fabricaMotor: crearMotorDelRepositorio,
  leerReferencia: leerReferenciaDeRepositorio,
  catalogo: catalogoPorDefecto(),
};

/** Nacido en junio de 1964, carrera simple desde 1986. */
const COMUN: FormularioTuPension = {
  ...FORMULARIO_BASE,
  nacimientoMes: '6',
  nacimientoAnio: '1964',
  inicioMes: '1',
  inicioAnio: '1986',
};
/** Dos años de demora en la activa. */
const ACTIVA: FormularioTuPension = {
  ...COMUN,
  hechoCausanteMes: '6',
  hechoCausanteAnio: '2029',
  modalidad: 'activa',
  edadAnios: '67',
  edadMeses: '0',
};
/** Primer alta en 2010: el periodo de cálculo empieza antes. */
const ALTA_TARDIA: FormularioTuPension = {
  ...COMUN,
  inicioAnio: '2010',
  hechoCausanteMes: '6',
  hechoCausanteAnio: '2031',
  aplicarMinimos: false,
};

const LAGUNAS = 'jubilacion.lagunasAnterioresAlPrimerAlta';
const euros = (v: number) => formatearEuros(v, { decimales: 2 });
const plano = (t: string) => t.replace(/\s+/g, ' ');

function respuesta(f: FormularioTuPension) {
  const r = calcularTuPension(f, deps);
  if (r.tipo !== 'resultado') throw new Error(`no es un resultado: ${r.tipo}`);
  return r;
}

function pensionMensual(f: FormularioTuPension): number {
  const m = formularioAEntrada(f, deps.catalogo);
  if (!m.ok) throw new Error('formulario no válido');
  const r = deps.fabricaMotor(m.configuracion).jubilacion(m.entrada);
  if (!r.ok) throw new Error('el motor no calcula el caso');
  return r.detalle.pensionMensual;
}

describe('interpretaciones que cambian el importe (fases RV3 y RA5)', () => {
  it('con meses del periodo de cálculo anteriores al primer alta: se aplica una y se da el importe con la otra', () => {
    const r = respuesta(ALTA_TARDIA);
    const filas = interpretacionesQueCambian(r.lecturas, undefined);
    expect(filas.map((f) => f.id)).toEqual([LAGUNAS]);
    const fila = filas[0]!;
    expect(fila.aplicada).toBe('Rellenarlos');
    const conOtra = pensionMensual({ ...ALTA_TARDIA, lecturas: { [LAGUNAS]: 'ignorar' } });
    expect(fila.otras).toEqual([{ etiqueta: 'Ignorarlos', importe: conOtra }]);
    expect(conOtra).toBeLessThan(pensionMensual(ALTA_TARDIA));
  });

  it('con la otra interpretación elegida (enlace antiguo), se aplica esa y la alternativa es la de por defecto', () => {
    const r = respuesta({ ...ALTA_TARDIA, lecturas: { [LAGUNAS]: 'ignorar' } });
    const fila = interpretacionesQueCambian(r.lecturas, undefined)[0]!;
    expect(fila.aplicada).toBe('Ignorarlos');
    expect(fila.otras.map((o) => o.etiqueta)).toEqual(['Rellenarlos']);
    expect(fila.otras[0]?.importe).toBeCloseTo(pensionMensual(ALTA_TARDIA), 2);
  });

  it('la base de la activa cambia el importe, pero no lleva aviso (fase RA5)', () => {
    const r = respuesta(ACTIVA);
    expect(r.lecturas.find((l) => l.id === 'jubilacion.baseActiva')?.afectaAlResultado).toBe(true);
    expect(interpretacionesQueCambian(r.lecturas, 'activa')).toEqual([]);
  });

  it('solo salen lecturas con aviso, y las de la parcial solo en la parcial', () => {
    const r = respuesta(ALTA_TARDIA);
    for (const f of interpretacionesQueCambian(r.lecturas, undefined)) {
      expect(lecturaPorId(f.id)?.aviso, f.id).toBe(true);
    }
    const parcial = r.lecturas.map((l) =>
      l.id === 'jubilacion.maximaEnParcial'
        ? { ...l, alternativas: [{ valor: 'x', etiqueta: 'x', importe: 1 }] }
        : l,
    );
    const ids = (m?: 'parcial') => interpretacionesQueCambian(parcial, m).map((f) => f.id);
    expect(ids()).not.toContain('jubilacion.maximaEnParcial');
    expect(ids('parcial')).toContain('jubilacion.maximaEnParcial');
  });

  it('sin dependencia del resultado no se pinta nada (jubilación ordinaria)', () => {
    const r = respuesta({ ...FORMULARIO_BASE });
    expect(interpretacionesQueCambian(r.lecturas, undefined)).toEqual([]);
    const { container } = render(<InterpretacionesAplicadas lecturas={r.lecturas} />);
    expect(container.textContent).toBe('');
  });

  it('el texto dice qué se aplica y cuánto sería con la otra, sin estados ni controles', () => {
    const r = respuesta(ALTA_TARDIA);
    const { container } = render(<InterpretacionesAplicadas lecturas={r.lecturas} />);
    const conOtra = pensionMensual({ ...ALTA_TARDIA, lecturas: { [LAGUNAS]: 'ignorar' } });
    const texto = plano(container.textContent);
    expect(texto).toContain('Meses sin cotización anteriores al primer alta.');
    expect(texto).toContain('Se aplica «Rellenarlos».');
    expect(texto).toContain(plano(`Con «Ignorarlos», la pensión mensual sería ${euros(conOtra)}.`));
    expect(container.querySelector('input, select, button')).toBeNull();
    expect(texto).not.toMatch(/Estado|Pendiente|Provisional|Decidida/);
  });
});
