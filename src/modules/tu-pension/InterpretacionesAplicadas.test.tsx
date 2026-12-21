/**
 * Interpretaciones de la norma junto al resultado (fase RV3). Solo las pendientes que cambian el
 * importe de la persona, con la que se aplica y lo que daría la otra, calculado con el motor. Sin
 * selector, sin estados y sin lecturas decididas ni provisionales.
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { formatearEuros } from '../../engine/formato';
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

/** Nacido en junio de 1964, carrera simple desde 1986; dos años de demora en la activa. */
const ACTIVA: FormularioTuPension = {
  ...FORMULARIO_BASE,
  nacimientoMes: '6',
  nacimientoAnio: '1964',
  inicioMes: '1',
  inicioAnio: '1986',
  hechoCausanteMes: '6',
  hechoCausanteAnio: '2029',
  modalidad: 'activa',
  edadAnios: '67',
  edadMeses: '0',
};

const BASE_ID = 'jubilacion.baseActiva';
const euros = (v: number) => formatearEuros(v, { decimales: 2 });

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

describe('interpretaciones que cambian el importe (fase RV3)', () => {
  it('en la activa con demora, la base de la activa cambia la pensión: se aplica una y se da el importe con la otra', () => {
    const r = respuesta(ACTIVA);
    const filas = interpretacionesQueCambian(r.lecturas, 'activa');
    expect(filas.map((f) => f.id)).toEqual([BASE_ID]);
    const fila = filas[0]!;
    expect(fila.aplicada).toBe('Con el complemento por demora');
    expect(fila.otras.map((o) => o.etiqueta)).toEqual(['Sin el complemento por demora']);
    // El importe de la otra interpretación es el del motor con esa lectura elegida.
    const conOtra = pensionMensual({
      ...ACTIVA,
      lecturas: { [BASE_ID]: 'sin-complemento-demora' },
    });
    expect(fila.otras[0]?.importe).toBeCloseTo(conOtra, 2);
    expect(conOtra).not.toBeCloseTo(pensionMensual(ACTIVA), 2);
  });

  it('con la otra interpretación elegida (enlace antiguo), se aplica esa y la alternativa es la de por defecto', () => {
    const r = respuesta({ ...ACTIVA, lecturas: { [BASE_ID]: 'sin-complemento-demora' } });
    const fila = interpretacionesQueCambian(r.lecturas, 'activa')[0]!;
    expect(fila.aplicada).toBe('Sin el complemento por demora');
    expect(fila.otras.map((o) => o.etiqueta)).toEqual(['Con el complemento por demora']);
    expect(fila.otras[0]?.importe).toBeCloseTo(pensionMensual(ACTIVA), 2);
  });

  it('nunca salen lecturas decididas ni provisionales, ni las de otra modalidad', () => {
    const r = respuesta(ACTIVA);
    const todas = interpretacionesQueCambian(r.lecturas, 'activa');
    for (const f of todas) {
      expect(r.lecturas.find((l) => l.id === f.id)?.estado).toBe('pendiente');
    }
    // Sin modalidad (jubilación ordinaria) no se muestra la de la activa ni las de la parcial.
    expect(interpretacionesQueCambian(r.lecturas, undefined)).toEqual([]);
    expect(interpretacionesQueCambian(r.lecturas, 'parcial').map((f) => f.id)).not.toContain(
      BASE_ID,
    );
  });

  it('sin dependencia del resultado no se pinta nada (jubilación ordinaria)', () => {
    const r = respuesta({ ...FORMULARIO_BASE });
    expect(interpretacionesQueCambian(r.lecturas, undefined)).toEqual([]);
    const { container } = render(<InterpretacionesAplicadas lecturas={r.lecturas} />);
    expect(container.textContent).toBe('');
  });

  it('el texto dice qué se aplica y cuánto sería con la otra, sin estados ni controles', () => {
    const r = respuesta(ACTIVA);
    const { container } = render(
      <InterpretacionesAplicadas lecturas={r.lecturas} modalidad="activa" />,
    );
    const conOtra = pensionMensual({
      ...ACTIVA,
      lecturas: { [BASE_ID]: 'sin-complemento-demora' },
    });
    const plano = (t: string) => t.replace(/\s+/g, ' ');
    const texto = plano(container.textContent);
    expect(texto).toContain('Pensión de la que se parte en la jubilación activa.');
    expect(texto).toContain('Se aplica «Con el complemento por demora».');
    expect(texto).toContain(
      plano(`Con «Sin el complemento por demora», la pensión mensual sería ${euros(conOtra)}.`),
    );
    expect(container.querySelector('input, select, button')).toBeNull();
    expect(texto).not.toMatch(/Estado|Pendiente|Provisional|Decidida/);
  });
});
