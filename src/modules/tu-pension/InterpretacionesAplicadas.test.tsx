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
import { tramoVacio, type TramoFormulario } from './tramos';

afterEach(cleanup);

const deps: Dependencias = {
  fabricaMotor: crearMotorDelRepositorio,
  leerReferencia: leerReferenciaDeRepositorio,
  catalogo: catalogoPorDefecto(),
};

const tramo = (desde: string, hasta: string, importe: string): TramoFormulario => {
  const [desdeAnio = '', dm = ''] = desde.split('-');
  const [hastaAnio = '', hm = ''] = hasta.split('-');
  return {
    ...tramoVacio(),
    desdeMes: String(Number(dm)),
    desdeAnio,
    hastaMes: String(Number(hm)),
    hastaAnio,
    referencia: 'importe',
    importe,
  };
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

  describe('meses exentos de los autónomos en la demora (fase RA6)', () => {
    /** Caso de oro 21: 40 años cotizados y dos años en alta y exento, con el IPC constante. */
    const CASO_21: FormularioTuPension = {
      ...FORMULARIO_BASE,
      regimen: 'autonomos',
      nacimientoMes: '1',
      nacimientoAnio: '1959',
      hechoCausanteMes: '1',
      hechoCausanteAnio: '2026',
      modalidad: 'demorada',
      edadAnios: '67',
      edadMeses: '0',
      tipoCarrera: 'tramos',
      tramos: [tramo('1984-01', '2022-12', '1000'), tramo('2023-01', '2025-12', '2000')],
    };
    const texto = (f: FormularioTuPension) => {
      const r = respuesta(f);
      const { container } = render(
        <InterpretacionesAplicadas lecturas={r.lecturas} modalidad="demorada" />,
      );
      return { r, texto: plano(container.textContent) };
    };
    const sinDemora = (f: FormularioTuPension) =>
      pensionMensual({ ...f, lecturas: { 'jubilacion.mesesExentosDemora': 'no-cuentan' } });

    it('dice cuánto sería si no cuentan para la demora', () => {
      const { r, texto: t } = texto(CASO_21);
      expect(interpretacionesQueCambian(r.lecturas, 'demorada').map((x) => x.id)).toEqual([
        'jubilacion.mesesExentosDemora',
      ]);
      expect(sinDemora(CASO_21)).toBeCloseTo(pensionMensual(CASO_21) / 1.08, 6);
      expect(t).toContain(
        plano(
          `Si la Seguridad Social no cuenta estos meses para la demora, serían ${euros(sinDemora(CASO_21))} al mes.`,
        ),
      );
    });

    it('con el pago único, que la pensión no cambia, avisa de que no se cobraría', () => {
      const f: FormularioTuPension = { ...CASO_21, demoraOpcion: 'tanto-alzado' };
      expect(sinDemora(f)).toBeCloseTo(pensionMensual(f), 6);
      expect(texto(f).texto).toContain(
        plano(`serían ${euros(sinDemora(f))} al mes, con un pago único de ${euros(0)}.`),
      );
    });

    it('no sale en la ordinaria de los autónomos ni en el Régimen General', () => {
      const ordinaria = respuesta({ ...CASO_21, modalidad: 'ordinaria' });
      expect(interpretacionesQueCambian(ordinaria.lecturas, undefined)).toEqual([]);
      const general = respuesta({ ...CASO_21, regimen: 'general' });
      expect(interpretacionesQueCambian(general.lecturas, 'demorada')).toEqual([]);
    });
  });
});
