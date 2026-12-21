/**
 * Jubilación parcial y demora con pago único en «Calcula tu pensión» (Fase RS2): la interfaz llama al motor
 * con la entrada correcta, las cifras que se ven son las del motor, lo que falla se dice con su
 * norma y el estado va en el enlace.
 */
import { describe, expect, it } from 'vitest';
import { formatearEuros } from '../../engine/formato';
import { calcularTuPension, type Dependencias } from './calcular';
import { escribirEnlace, leerEnlace, type ContextoEnlace } from './enlace';
import { formularioAEntrada, validarFormulario } from './mapeador';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { FORMULARIO_BASE } from './pruebas';
import { catalogoPorDefecto } from './referencias-datos';
import type { FormularioTuPension } from './tipos';

const deps: Dependencias = {
  fabricaMotor: crearMotorDelRepositorio,
  leerReferencia: leerReferenciaDeRepositorio,
  catalogo: catalogoPorDefecto(),
};

/** Nacido en junio de 1964, carrera simple desde 1986 a 2.500 euros: edad ordinaria a los 65 años. */
const BASE: FormularioTuPension = {
  ...FORMULARIO_BASE,
  nacimientoMes: '6',
  nacimientoAnio: '1964',
  inicioMes: '1',
  inicioAnio: '1986',
  hechoCausanteMes: '6',
  hechoCausanteAnio: '2029',
};
const parcial: FormularioTuPension = {
  ...BASE,
  modalidad: 'parcial',
  edadAnios: '65',
  edadMeses: '0',
  reduccionJornada: '50',
};
const parcialRelevo: FormularioTuPension = {
  ...parcial,
  edadAnios: '63',
  parcialConRelevo: true,
  antiguedadEmpresa: '84',
};
const demorada: FormularioTuPension = {
  ...BASE,
  modalidad: 'demorada',
  edadAnios: '68',
  edadMeses: '0',
};

const euros = (v: number) => formatearEuros(v, { decimales: 2 });

function respuesta(f: FormularioTuPension) {
  const r = calcularTuPension(f, deps);
  if (r.tipo !== 'resultado') throw new Error(`no es un resultado: ${r.tipo}`);
  return r;
}

function pensionDelMotor(f: FormularioTuPension) {
  const m = formularioAEntrada(f, deps.catalogo);
  if (!m.ok) throw new Error('formulario no válido');
  const r = deps.fabricaMotor(m.configuracion).jubilacion(m.entrada);
  if (!r.ok) throw new Error('el motor no calcula el caso');
  return r.detalle;
}

describe('jubilación parcial: entrada y validación', () => {
  it('la entrada lleva la reducción de jornada y, con relevo, antigüedad y primer año', () => {
    const sin = formularioAEntrada(parcial, deps.catalogo);
    const con = formularioAEntrada(parcialRelevo, deps.catalogo);
    if (!sin.ok || !con.ok) throw new Error('formulario no válido');
    expect(sin.entrada.modalidad).toBe('parcial');
    expect(sin.entrada.opciones?.parcial).toEqual({ reduccionJornadaPct: 50, conRelevo: false });
    expect(con.entrada.opciones?.parcial).toMatchObject({
      reduccionJornadaPct: 50,
      conRelevo: true,
      antiguedadEmpresaMeses: 84,
      discapacidad33: false,
      tramoPrimerAnio: true,
    });
  });

  it('exige una reducción entre cero y cien y, con relevo, una antigüedad entera', () => {
    for (const mala of ['', '0', '100', 'abc', '-5']) {
      const e = validarFormulario({ ...parcial, reduccionJornada: mala });
      expect(e.reduccionJornada, mala).toBeDefined();
    }
    expect(validarFormulario(parcial).reduccionJornada).toBeUndefined();
    expect(
      validarFormulario({ ...parcialRelevo, antiguedadEmpresa: '' }).antiguedadEmpresa,
    ).toBeDefined();
    expect(
      validarFormulario({ ...parcial, antiguedadEmpresa: '' }).antiguedadEmpresa,
    ).toBeUndefined();
  });

  it('la demorada pasa la forma de cobrar el complemento al motor', () => {
    for (const opcion of ['porcentaje', 'tanto-alzado', 'mixta'] as const) {
      const m = formularioAEntrada({ ...demorada, demoraOpcion: opcion }, deps.catalogo);
      if (!m.ok) throw new Error('formulario no válido');
      expect(m.entrada.opciones?.demora).toEqual({ opcion });
    }
  });
});

describe('jubilación parcial: resultado = motor', () => {
  it('sin relevo, la pensión de la cabecera y el tamaño de la reducción son los del motor', () => {
    const r = respuesta(parcial);
    const d = pensionDelMotor(parcial);
    const mensual = r.modelo.cifras.find((c) => c.etiqueta.startsWith('Pensión mensual'));
    expect(mensual?.valor).toContain(euros(d.pensionMensual));
    expect(r.modalidad?.modalidad).toBe('parcial');
    expect(r.modalidad?.incumplidos).toEqual([]);
    const completa = pensionDelMotor({ ...BASE, hechoCausanteMes: '6', hechoCausanteAnio: '2029' });
    expect(d.pensionMensual).toBeCloseTo(completa.pensionMensual / 2, 2);
    const cifras = r.modalidad?.aplicado.map((c) => c.etiqueta) ?? [];
    expect(cifras.join('|')).toMatch(/Reducción de la jornada/);
    expect(cifras.join('|')).toMatch(/jornada completa/);
  });

  it('no dibuja una curva por edad y compara con la ordinaria', () => {
    const r = respuesta(parcial);
    expect(r.modalidad?.curva).toBeUndefined();
    expect(r.modalidad?.efecto?.filas.length).toBe(2);
  });

  it('con relevo anticipa respecto de la edad ordinaria y lo dice entre las cifras aplicadas', () => {
    const r = respuesta(parcialRelevo);
    expect(r.modalidad?.incumplidos).toEqual([]);
    expect((r.modalidad?.aplicado ?? []).map((c) => c.etiqueta).join('|')).toMatch(/Adelanto/);
    expect(r.modelo.pasos.some((p) => p.id === 'parcial')).toBe(true);
  });

  it('lo que falla se dice con su norma', () => {
    const sinEdad = respuesta({ ...parcial, edadAnios: '63' });
    expect(sinEdad.modelo.estado).toBe('no-causa-derecho');
    expect(sinEdad.modalidad?.incumplidos.join(' ')).toMatch(/art\. 215/);
    const sinAntiguedad = respuesta({ ...parcialRelevo, antiguedadEmpresa: '12' });
    expect(sinAntiguedad.modalidad?.incumplidos.join(' ')).toMatch(/antigüedad en la empresa/);
    const poca = respuesta({ ...parcial, reduccionJornada: '10' });
    expect(poca.modalidad?.incumplidos.join(' ')).toMatch(/reducción de jornada/i);
  });

  it('las dos lecturas de la parcial están en la comparación del panel y no cambian por defecto', () => {
    const r = respuesta(parcial);
    const ids = r.lecturas.map((l) => l.id);
    expect(ids).toContain('jubilacion.maximaEnParcial');
    expect(ids).toContain('jubilacion.minimaParcial');
  });
});

describe('demora con pago único: resultado = motor', () => {
  it('muestra las tres formas con la elegida señalada y las cifras del motor', () => {
    const r = respuesta({ ...demorada, demoraOpcion: 'tanto-alzado' });
    const filas = r.modalidad?.opcionesDemora?.filas ?? [];
    expect(filas.length).toBe(3);
    expect(filas.filter((f) => f.forma.includes('elegida')).map((f) => f.forma)).toEqual([
      'Tanto alzado (elegida)',
    ]);
    const unico = pensionDelMotor({ ...demorada, demoraOpcion: 'tanto-alzado' });
    expect(unico.pagoUnicoDemora).toBeGreaterThan(0);
    expect(filas[1]?.pagoUnico).toBe(euros(unico.pagoUnicoDemora));
    expect(filas[1]?.pension).toContain(euros(unico.pensionMensual));
    const porcentaje = pensionDelMotor({ ...demorada, demoraOpcion: 'porcentaje' });
    expect(filas[0]?.pension).toContain(euros(porcentaje.pensionMensual));
    expect(filas[0]?.pagoUnico).toBe('—');
  });

  it('la cabecera cambia con la forma elegida', () => {
    const p = respuesta({ ...demorada, demoraOpcion: 'porcentaje' });
    const t = respuesta({ ...demorada, demoraOpcion: 'tanto-alzado' });
    const cifra = (r: typeof p) =>
      r.modelo.cifras.find((c) => c.etiqueta.startsWith('Pensión mensual'))?.valor;
    expect(cifra(p)).toContain(euros(pensionDelMotor({ ...demorada }).pensionMensual));
    expect(cifra(t)).not.toBe(cifra(p));
    expect(t.modalidad?.aplicado.map((c) => c.etiqueta).join('|')).toMatch(/tanto alzado/);
  });

  it('la combinada no está disponible con menos de dos años de demora y lo explica', () => {
    const r = respuesta({ ...demorada, edadAnios: '66', edadMeses: '0' });
    const mixta = r.modalidad?.opcionesDemora?.filas[2];
    expect(mixta?.pension).toMatch(/^No disponible/);
  });

  it('con la combinada muestra la nota de la lectura propia', () => {
    const r = respuesta({ ...demorada, edadAnios: '68', demoraOpcion: 'mixta' });
    expect(r.modalidad?.opcionesDemora?.lectura).toBeTruthy();
  });
});

describe('enlace compartible de las modalidades nuevas', () => {
  const contexto: ContextoEnlace = {
    defecto: {
      ...FORMULARIO_BASE,
      nacimientoMes: '',
      nacimientoAnio: '',
      hechoCausanteMes: '',
      hechoCausanteAnio: '',
      inicioMes: '',
      inicioAnio: '',
    },
    definicionesMedia: ['media-cotizacion-rg'],
    personas: [],
  };

  it('la parcial se escribe y se vuelve a leer igual', () => {
    for (const f of [parcial, { ...parcialRelevo, parcialDiscapacidad: true }]) {
      const b = escribirEnlace(f);
      expect(b).toMatch(/mod=par/);
      const r = leerEnlace(b, contexto);
      expect(r?.avisos).toEqual([]);
      expect(r?.formulario).toMatchObject({
        modalidad: 'parcial',
        reduccionJornada: f.reduccionJornada,
        parcialConRelevo: f.parcialConRelevo,
        antiguedadEmpresa: f.antiguedadEmpresa,
        parcialDiscapacidad: f.parcialDiscapacidad,
      });
    }
  });

  it('la demora lleva la forma de cobrar el complemento', () => {
    for (const [opcion, codigo] of [
      ['porcentaje', 'p'],
      ['tanto-alzado', 't'],
      ['mixta', 'm'],
    ] as const) {
      const b = escribirEnlace({ ...demorada, demoraOpcion: opcion });
      expect(b).toContain(`dop=${codigo}`);
      expect(leerEnlace(b, contexto)?.formulario.demoraOpcion).toBe(opcion);
    }
  });

  it('los enlaces anteriores no cambian y los valores no válidos se ignoran con aviso', () => {
    expect(escribirEnlace({ ...BASE })).not.toMatch(/dop=|red=|rel=|ant=|dis=/);
    expect(
      escribirEnlace({
        ...BASE,
        modalidad: 'anticipada-voluntaria',
        edadAnios: '64',
        edadMeses: '0',
      }),
    ).not.toMatch(/dop=|red=|rel=/);
    const mala = leerEnlace(escribirEnlace(parcial).replace('red=50', 'red=zz'), contexto);
    expect(mala?.avisos.length).toBeGreaterThan(0);
    const fuera = leerEnlace(`${escribirEnlace(demorada)}&red=50`, contexto);
    expect(fuera?.avisos.join(' ')).toMatch(/reducción de jornada/);
    const dop = leerEnlace(escribirEnlace(demorada).replace('dop=p', 'dop=q'), contexto);
    expect(dop?.avisos.length).toBeGreaterThan(0);
  });
});
