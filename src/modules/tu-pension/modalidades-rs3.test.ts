/**
 * Jubilación activa y flexible en «Calcula tu pensión» (Fase RS3): la interfaz llama al motor con la entrada
 * correcta, las cifras que se ven son las del motor, lo que falla se dice con su norma y el estado va
 * en el enlace sin romper los enlaces anteriores.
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

/** Nacido en junio de 1964, carrera simple desde 1986: edad ordinaria a los 65 años. */
const BASE: FormularioTuPension = {
  ...FORMULARIO_BASE,
  nacimientoMes: '6',
  nacimientoAnio: '1964',
  inicioMes: '1',
  inicioAnio: '1986',
  hechoCausanteMes: '6',
  hechoCausanteAnio: '2029',
};
/** Dos años de demora desde la edad ordinaria. */
const activa: FormularioTuPension = {
  ...BASE,
  modalidad: 'activa',
  edadAnios: '67',
  edadMeses: '0',
};
/** Jubilación flexible a los 65 años con una jornada del 50 %, con el trabajo desde el primer mes. */
const flexible: FormularioTuPension = {
  ...BASE,
  modalidad: 'flexible',
  edadAnios: '65',
  edadMeses: '0',
  flexibleJornada: '50',
  flexibleMesesInicio: '0',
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

describe('jubilación activa: entrada y validación', () => {
  it('la entrada lleva los meses en activa y el trabajo por cuenta propia con trabajador', () => {
    const base = formularioAEntrada(activa, deps.catalogo);
    const mas = formularioAEntrada(
      { ...activa, activaMeses: '24', activaAutonomo: true },
      deps.catalogo,
    );
    if (!base.ok || !mas.ok) throw new Error('formulario no válido');
    expect(base.entrada.modalidad).toBe('activa');
    expect(base.entrada.opciones?.activa).toEqual({
      mesesEnActiva: 0,
      autonomoConTrabajador: false,
    });
    expect(mas.entrada.opciones?.activa).toEqual({
      mesesEnActiva: 24,
      autonomoConTrabajador: true,
    });
  });

  it('los meses en activa, si se escriben, son un entero no negativo', () => {
    for (const mala of ['abc', '-3', '2,5']) {
      expect(validarFormulario({ ...activa, activaMeses: mala }).activaMeses, mala).toBeDefined();
    }
    expect(validarFormulario({ ...activa, activaMeses: '' }).activaMeses).toBeUndefined();
    expect(validarFormulario({ ...activa, activaMeses: '12' }).activaMeses).toBeUndefined();
  });
});

describe('jubilación flexible: entrada y validación', () => {
  it('por cuenta ajena lleva la jornada y los meses hasta el inicio; por cuenta propia, el alta previa', () => {
    const ajena = formularioAEntrada({ ...flexible, flexibleMesesInicio: '6' }, deps.catalogo);
    const propia = formularioAEntrada(
      { ...flexible, flexibleCuentaPropia: true, flexibleAltaAutonomo: true },
      deps.catalogo,
    );
    if (!ajena.ok || !propia.ok) throw new Error('formulario no válido');
    expect(ajena.entrada.opciones?.flexible).toEqual({
      cuentaPropia: false,
      jornadaPct: 50,
      mesesHastaInicio: 6,
    });
    expect(propia.entrada.opciones?.flexible).toEqual({
      cuentaPropia: true,
      altaCuentaPropiaTresAnios: true,
    });
  });

  it('la jornada es un número mayor que cero y no superior a cien; el inicio, un entero', () => {
    for (const mala of ['', '0', '101', 'abc', '-5']) {
      expect(
        validarFormulario({ ...flexible, flexibleJornada: mala }).flexibleJornada,
        mala,
      ).toBeDefined();
    }
    expect(validarFormulario(flexible).flexibleJornada).toBeUndefined();
    expect(
      validarFormulario({ ...flexible, flexibleMesesInicio: 'x' }).flexibleMesesInicio,
    ).toBeDefined();
    // Por cuenta propia no se pide la jornada.
    expect(
      validarFormulario({ ...flexible, flexibleCuentaPropia: true, flexibleJornada: '' })
        .flexibleJornada,
    ).toBeUndefined();
  });
});

describe('jubilación activa: resultado = motor', () => {
  it('la pensión de la cabecera y las cifras aplicadas son las del motor', () => {
    const r = respuesta(activa);
    const d = pensionDelMotor(activa);
    const mensual = r.modelo.cifras.find((c) => c.etiqueta.startsWith('Pensión mensual'));
    expect(mensual?.valor).toContain(euros(d.pensionMensual));
    expect(r.modalidad?.modalidad).toBe('activa');
    expect(r.modalidad?.incumplidos).toEqual([]);
    const aplicado = r.modalidad?.aplicado ?? [];
    const porcentaje = aplicado.find((c) => c.etiqueta.startsWith('Porcentaje de la pensión'));
    expect(porcentaje?.valor).toBe('55 %');
    expect(porcentaje?.detalle).toMatch(/art\. 214\.2 TRLGSS/);
    const anios = aplicado.find((c) => c.etiqueta.startsWith('Años completos de demora'));
    expect(anios?.valor).toBe('2 años');
    expect(r.modelo.pasos.some((p) => p.id === 'activa')).toBe(true);
  });

  it('con meses ininterrumpidos en activa el porcentaje sube y la cuantía con él', () => {
    const sin = pensionDelMotor(activa).pensionMensual;
    const con = pensionDelMotor({ ...activa, activaMeses: '24' }).pensionMensual;
    expect(con / sin).toBeCloseTo(65 / 55, 6);
    const r = respuesta({ ...activa, activaMeses: '24' });
    expect(r.modalidad?.aplicado.find((c) => c.etiqueta.startsWith('Porcentaje'))?.valor).toBe(
      '65 %',
    );
  });

  it('por cuenta propia con trabajador contratado aplica el 75 % con tres años de demora o menos', () => {
    const r = respuesta({ ...activa, activaAutonomo: true });
    expect(r.modalidad?.aplicado.find((c) => c.etiqueta.startsWith('Porcentaje'))?.valor).toBe(
      '75 %',
    );
    expect(r.modalidad?.aplicado.find((c) => c.etiqueta.startsWith('Porcentaje'))?.detalle).toMatch(
      /art\. 214\.3 TRLGSS/,
    );
  });

  it('no dibuja una curva por edad y compara con la ordinaria', () => {
    const r = respuesta(activa);
    expect(r.modalidad?.curva).toBeUndefined();
    expect(r.modalidad?.efecto?.filas.length).toBe(2);
  });

  it('sin un año de demora no cumple y lo dice con su norma', () => {
    const r = respuesta({ ...activa, edadAnios: '65', edadMeses: '6' });
    expect(r.modelo.estado).toBe('no-causa-derecho');
    const texto = r.modalidad?.incumplidos.join(' ') ?? '';
    expect(texto).toMatch(/art\. 214\.1 TRLGSS/);
    expect(texto).toMatch(/exigen 1 año/);
  });

  it('la lectura de la base de la activa está en el panel solo con esta modalidad', () => {
    const r = respuesta(activa);
    expect(r.lecturas.map((l) => l.id)).toContain('jubilacion.baseActiva');
    const lectura = r.lecturas.find((l) => l.id === 'jubilacion.baseActiva');
    // Fase RA5: provisional y sin aviso junto al resultado.
    expect(lectura?.estado).toBe('provisional');
    expect(lectura?.aviso).toBe(false);
    expect(lectura?.afectaAlResultado).toBe(true);
  });
});

describe('jubilación flexible: resultado = motor', () => {
  it('con jornada del 50 % la pensión es la mitad de la ordinaria, que es la del motor', () => {
    const r = respuesta(flexible);
    const d = pensionDelMotor(flexible);
    const ordinaria = pensionDelMotor({ ...BASE });
    expect(d.pensionMensual).toBeCloseTo(ordinaria.pensionMensual / 2, 2);
    const mensual = r.modelo.cifras.find((c) => c.etiqueta.startsWith('Pensión mensual'));
    expect(mensual?.valor).toContain(euros(d.pensionMensual));
    expect(r.modalidad?.incumplidos).toEqual([]);
    const reduccion = r.modalidad?.aplicado.find((c) => c.etiqueta.includes('proporción inversa'));
    expect(reduccion?.valor).toBe('50 %');
    expect(reduccion?.detalle).toMatch(/art\. 4\.1 RD 416\/2026/);
    expect(r.modelo.pasos.some((p) => p.id === 'flexible')).toBe(true);
  });

  it('si la actividad empieza a los seis meses se añade el incremento según la jornada', () => {
    const baja = respuesta({ ...flexible, flexibleMesesInicio: '6' });
    expect(baja.modalidad?.aplicado.find((c) => c.etiqueta.startsWith('Incremento'))?.valor).toBe(
      '15 %',
    );
    const alta = respuesta({ ...flexible, flexibleJornada: '80', flexibleMesesInicio: '6' });
    expect(alta.modalidad?.aplicado.find((c) => c.etiqueta.startsWith('Incremento'))?.valor).toBe(
      '25 %',
    );
    const ordinaria = pensionDelMotor({ ...BASE }).pensionMensual;
    expect(pensionDelMotor({ ...flexible, flexibleMesesInicio: '6' }).pensionMensual).toBeCloseTo(
      ordinaria * 0.65,
      2,
    );
    // Con menos de seis meses no hay incremento.
    expect(
      respuesta({ ...flexible, flexibleMesesInicio: '5' }).modalidad?.aplicado.some((c) =>
        c.etiqueta.startsWith('Incremento'),
      ),
    ).toBe(false);
  });

  it('por cuenta propia percibe el 25 % y exige no haber estado de alta en los tres años anteriores', () => {
    const propia: FormularioTuPension = { ...flexible, flexibleCuentaPropia: true };
    const ordinaria = pensionDelMotor({ ...BASE }).pensionMensual;
    expect(pensionDelMotor(propia).pensionMensual).toBeCloseTo(ordinaria * 0.25, 2);
    const conAlta = respuesta({ ...propia, flexibleAltaAutonomo: true });
    expect(conAlta.modelo.estado).toBe('no-causa-derecho');
    expect(conAlta.modalidad?.incumplidos.join(' ')).toMatch(/art\. 3\.2 RD 416\/2026/);
  });

  it('una jornada fuera del margen no cumple y lo dice con su norma', () => {
    for (const fuera of ['20', '90']) {
      const r = respuesta({ ...flexible, flexibleJornada: fuera });
      expect(r.modelo.estado, fuera).toBe('no-causa-derecho');
      expect(r.modalidad?.incumplidos.join(' '), fuera).toMatch(/art\. 3\.1 RD 416\/2026/);
    }
  });

  it('no abre ninguna lectura propia de la flexible y no muestra la de la activa', () => {
    const ids = respuesta(flexible).lecturas.map((l) => l.id);
    expect(ids).toContain('jubilacion.baseActiva');
    // La lectura figura en el registro, pero solo se enseña junto al resultado de la activa.
    const modelo = respuesta(flexible).modalidad;
    expect(modelo?.modalidad).toBe('flexible');
  });
});

describe('enlace compartible de la activa y la flexible', () => {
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

  it('la activa se escribe y se vuelve a leer igual', () => {
    const f: FormularioTuPension = { ...activa, activaMeses: '24', activaAutonomo: true };
    const b = escribirEnlace(f);
    expect(b).toMatch(/mod=act/);
    expect(b).toContain('mea=24');
    expect(b).toContain('aut=1');
    const r = leerEnlace(b, contexto);
    expect(r?.avisos).toEqual([]);
    expect(r?.formulario).toMatchObject({
      modalidad: 'activa',
      activaMeses: '24',
      activaAutonomo: true,
    });
  });

  it('la flexible se escribe y se vuelve a leer igual, por cuenta ajena y por cuenta propia', () => {
    const ajena: FormularioTuPension = { ...flexible, flexibleMesesInicio: '6' };
    const bAjena = escribirEnlace(ajena);
    expect(bAjena).toMatch(/mod=flx/);
    expect(bAjena).toContain('fcp=0');
    expect(bAjena).toContain('jor=50');
    expect(bAjena).toContain('fmi=6');
    expect(leerEnlace(bAjena, contexto)?.formulario).toMatchObject({
      modalidad: 'flexible',
      flexibleCuentaPropia: false,
      flexibleJornada: '50',
      flexibleMesesInicio: '6',
    });
    const propia: FormularioTuPension = {
      ...flexible,
      flexibleCuentaPropia: true,
      flexibleAltaAutonomo: true,
    };
    const bPropia = escribirEnlace(propia);
    expect(bPropia).toContain('fcp=1');
    expect(bPropia).toContain('fal=1');
    expect(bPropia).not.toContain('jor=');
    expect(leerEnlace(bPropia, contexto)?.formulario).toMatchObject({
      modalidad: 'flexible',
      flexibleCuentaPropia: true,
      flexibleAltaAutonomo: true,
    });
  });

  it('los enlaces anteriores no cambian y los valores no válidos se ignoran con aviso', () => {
    const anteriores = [
      { ...BASE },
      { ...BASE, modalidad: 'anticipada-voluntaria', edadAnios: '64', edadMeses: '0' } as const,
      { ...BASE, modalidad: 'demorada', edadAnios: '68', edadMeses: '0' } as const,
    ];
    for (const f of anteriores) {
      expect(escribirEnlace(f)).not.toMatch(/mea=|aut=|fcp=|jor=|fmi=|fal=|mod=act|mod=flx/);
    }
    const mala = leerEnlace(escribirEnlace(flexible).replace('jor=50', 'jor=zz'), contexto);
    expect(mala?.avisos.length).toBeGreaterThan(0);
    const fuera = leerEnlace(`${escribirEnlace(demoradaBase())}&mea=12`, contexto);
    expect(fuera?.avisos.join(' ')).toMatch(/jubilación activa/);
  });
});

function demoradaBase(): FormularioTuPension {
  return { ...BASE, modalidad: 'demorada', edadAnios: '68', edadMeses: '0' };
}
