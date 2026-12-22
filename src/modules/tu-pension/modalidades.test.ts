/**
 * Jubilación anticipada y demorada en «Calcula tu pensión» (Fase RS): la interfaz llama al motor con la
 * entrada correcta, todo importe del resultado es el del motor, los requisitos que no se cumplen se
 * dicen con su norma y la DT 34.ª da una cifra y la línea con la otra interpretación.
 */
import { describe, expect, it } from 'vitest';
import { compararModalidad } from '../../engine/comparar-modalidad';
import { formatearEuros } from '../../engine/formato';
import { calcularTuPension, type Dependencias } from './calcular';
import { interpretacionesQueCambian } from './interpretaciones-aplicadas';
import { entradaParaFecha, formularioAEntrada, validarFormulario } from './mapeador';
import {
  aplicarEdad,
  conModalidad,
  edadPorFecha,
  fechaPorEdad,
  MODALIDADES,
  nombreModalidad,
} from './modalidad';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { FORMULARIO_BASE } from './pruebas';
import { catalogoPorDefecto } from './referencias-datos';
import { escribirEnlace, leerEnlace, type ContextoEnlace } from './enlace';
import { AYUDA_MODALIDAD, TEXTOS_MODALIDAD } from './textos-modalidad';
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

const voluntaria: FormularioTuPension = {
  ...BASE,
  modalidad: 'anticipada-voluntaria',
  edadAnios: '64',
  edadMeses: '0',
};
const involuntaria: FormularioTuPension = {
  ...BASE,
  modalidad: 'anticipada-involuntaria',
  edadAnios: '63',
  edadMeses: '0',
  mesesDemandante: '6',
  ceseCausaTasada: 'si',
};
const demorada: FormularioTuPension = {
  ...BASE,
  modalidad: 'demorada',
  edadAnios: '67',
  edadMeses: '0',
};

const euros = (v: number) => formatearEuros(v, { decimales: 2 });

function respuesta(f: FormularioTuPension) {
  const r = calcularTuPension(f, deps);
  if (r.tipo !== 'resultado') throw new Error(`no es un resultado: ${r.tipo}`);
  return r;
}

/** Pensión que da el motor directamente con la entrada que construye el formulario. */
function pensionDelMotor(f: FormularioTuPension): number {
  const m = formularioAEntrada(f, deps.catalogo);
  if (!m.ok) throw new Error('formulario no válido');
  const r = deps.fabricaMotor(m.configuracion).jubilacion(m.entrada);
  if (!r.ok) throw new Error('el motor no calcula el caso');
  return r.detalle.pensionMensual;
}

describe('edad y fecha de jubilación', () => {
  it('la fecha sale del mes de nacimiento y de la edad', () => {
    expect(fechaPorEdad(voluntaria)).toEqual({ mes: 6, anio: 2028 });
    expect(fechaPorEdad({ ...voluntaria, edadAnios: '64', edadMeses: '6' })).toEqual({
      mes: 12,
      anio: 2028,
    });
    expect(fechaPorEdad({ ...voluntaria, edadAnios: 'x' })).toBeUndefined();
  });

  it('la edad sale de la fecha escrita y aplicarEdad rellena la fecha del motor', () => {
    expect(edadPorFecha(BASE)).toEqual({ anios: 65, meses: 0 });
    expect(aplicarEdad(voluntaria)).toMatchObject({
      hechoCausanteMes: '6',
      hechoCausanteAnio: '2028',
    });
    // La ordinaria conserva la fecha escrita.
    expect(aplicarEdad(BASE)).toBe(BASE);
  });

  it('al cambiar de modalidad se conserva lo escrito', () => {
    const a = conModalidad(BASE, 'anticipada-voluntaria');
    expect(a.modalidad).toBe('anticipada-voluntaria');
    expect(a.edadAnios).toBe('65');
    const b = conModalidad({ ...a, edadAnios: '63' }, 'ordinaria');
    expect(b.hechoCausanteAnio).toBe('2027');
    const c = conModalidad(involuntaria, 'demorada');
    expect(c.mesesDemandante).toBe('');
    expect(c.ceseCausaTasada).toBe('');
  });

  it('las modalidades tienen etiqueta y ayuda sin cifras', () => {
    expect(MODALIDADES.map((m) => m.valor)).toEqual([
      'ordinaria',
      'anticipada-involuntaria',
      'anticipada-voluntaria',
      'demorada',
      'parcial',
      'activa',
      'flexible',
    ]);
    for (const m of MODALIDADES) {
      expect(m.etiqueta).not.toMatch(/\d/);
      expect(nombreModalidad(m.valor)).not.toMatch(/\d/);
      expect(AYUDA_MODALIDAD[m.valor]).not.toMatch(/\d/);
    }
    const textos = JSON.stringify(Object.values(TEXTOS_MODALIDAD));
    expect(textos).not.toMatch(/\d/);
  });
});

describe('validación con edad', () => {
  it('pide la edad en años y meses cumplidos', () => {
    const e = validarFormulario({ ...voluntaria, edadAnios: '', edadMeses: '12' });
    expect(e.edadAnios).toBeDefined();
    expect(e.edadMeses).toBeDefined();
    expect(e.hechoCausanteAnio).toBeUndefined();
  });

  it('no exige los datos de la anticipada involuntaria en otras modalidades', () => {
    expect(validarFormulario({ ...voluntaria, mesesDemandante: 'abc' }).mesesDemandante).toBe(
      undefined,
    );
    expect(
      validarFormulario({ ...involuntaria, mesesDemandante: 'abc' }).mesesDemandante,
    ).toBeDefined();
  });
});

describe('la interfaz llama al motor con la entrada correcta', () => {
  it('la entrada de cada modalidad lleva la modalidad y la fecha de la edad', () => {
    for (const [f, mod, fecha] of [
      [voluntaria, 'anticipada-voluntaria', '2028-06-01'],
      [involuntaria, 'anticipada-involuntaria', '2027-06-01'],
      [demorada, 'demorada', '2031-06-01'],
    ] as const) {
      const m = formularioAEntrada(f, deps.catalogo);
      expect(m.ok).toBe(true);
      if (!m.ok) continue;
      expect(m.entrada.modalidad).toBe(mod);
      expect(m.entrada.fechaJubilacion).toBe(fecha);
    }
  });

  it('solo la involuntaria pasa los meses de demandante de empleo y la causa del cese', () => {
    const i = formularioAEntrada(involuntaria, deps.catalogo);
    const v = formularioAEntrada({ ...voluntaria, mesesDemandante: '6' }, deps.catalogo);
    if (!i.ok || !v.ok) throw new Error('formulario no válido');
    expect(i.entrada.opciones?.mesesDemandanteEmpleo).toBe(6);
    expect(i.entrada.opciones?.ceseCausaTasada).toBe(true);
    expect(v.entrada.opciones?.mesesDemandanteEmpleo).toBeUndefined();
    expect(v.entrada.opciones?.ceseCausaTasada).toBeUndefined();
  });

  it('entradaParaFecha regenera la carrera hasta la nueva fecha', () => {
    const entrada = entradaParaFecha(voluntaria, deps.catalogo);
    expect(entrada).toBeDefined();
    const e = entrada?.('2029-06-01', 'ordinaria');
    expect(e?.modalidad).toBe('ordinaria');
    expect(e?.carrera.at(-1)?.hasta).toBe('2029-05');
  });
});

describe('resultado de cada modalidad = motor', () => {
  it('la pensión de la cabecera es la del motor, en las tres modalidades', () => {
    for (const f of [voluntaria, involuntaria, demorada]) {
      const r = respuesta(f);
      const mensual = r.modelo.cifras.find((c) => c.etiqueta.startsWith('Pensión mensual'));
      expect(mensual?.valor).toContain(euros(pensionDelMotor(f)));
      expect(r.modalidad?.modalidad).toBe(f.modalidad);
    }
  });

  it('la ordinaria no lleva bloque de modalidad y el resultado no cambia', () => {
    const r = respuesta(BASE);
    expect(r.modalidad).toBeUndefined();
  });

  it('la anticipada reduce y la demorada aumenta frente a la ordinaria, con las cifras del comparador', () => {
    for (const [f, signo] of [
      [voluntaria, -1],
      [involuntaria, -1],
      [demorada, 1],
    ] as const) {
      const entradaPara = entradaParaFecha(f, deps.catalogo);
      if (!entradaPara) throw new Error('sin entrada');
      const elegida = formularioAEntrada(f, deps.catalogo);
      if (!elegida.ok) throw new Error('formulario no válido');
      const motor = crearMotorDelRepositorio(elegida.configuracion);
      const c = compararModalidad(
        { motor, entradaPara },
        f.modalidad as 'anticipada-voluntaria',
        elegida.entrada.fechaJubilacion,
      );
      if (!c.ok) throw new Error(c.mensaje);
      expect(Math.sign(c.comparativa.diferencia?.euros ?? 0)).toBe(signo);
      const r = respuesta(f);
      const filas = r.modalidad?.efecto?.filas ?? [];
      expect(filas.length).toBeGreaterThanOrEqual(2);
      expect(JSON.stringify(filas)).toContain(String(c.comparativa.ordinaria.pensionMensual));
      // La curva solo tiene puntos del motor, ordenados por fecha.
      const fechas = c.comparativa.puntos.map((p) => p.fechaJubilacion);
      expect([...fechas].sort()).toEqual(fechas);
      expect(r.modalidad?.curva?.puntos.length).toBe(c.comparativa.puntos.length);
    }
  });

  it('la ordinaria de la comparación coincide con la jubilación ordinaria calculada con la fecha ordinaria', () => {
    const r = respuesta(voluntaria);
    const ordinaria = { ...BASE, hechoCausanteMes: '6', hechoCausanteAnio: '2029' };
    const m = respuesta(ordinaria);
    const mensual = m.modelo.cifras.find((c) => c.etiqueta.startsWith('Pensión mensual'))?.valor;
    expect(JSON.stringify(r.modalidad?.efecto?.filas)).toContain(
      String(pensionDelMotor(ordinaria)),
    );
    expect(mensual).toContain(euros(pensionDelMotor(ordinaria)));
  });
});

describe('requisitos que no se cumplen', () => {
  it('la anticipada con demasiado adelanto dice qué falla y por qué', () => {
    const r = respuesta({ ...voluntaria, edadAnios: '60' });
    expect(r.modelo.estado).toBe('no-causa-derecho');
    const incumplidos = r.modalidad?.incumplidos ?? [];
    expect(incumplidos.length).toBeGreaterThan(0);
    expect(incumplidos.join(' ')).toMatch(/artículo|art\./i);
  });

  it('la involuntaria sin el requisito del cese lo dice', () => {
    const r = respuesta({ ...involuntaria, ceseCausaTasada: 'no' });
    expect(r.modelo.estado).toBe('no-causa-derecho');
    expect((r.modalidad?.incumplidos ?? []).join(' ')).toMatch(/cese/i);
  });

  it('la demorada exige haber cotizado tras la edad ordinaria', () => {
    const r = respuesta({ ...demorada, edadAnios: '65', edadMeses: '1' });
    expect(r.modelo.estado).toBe('no-causa-derecho');
    expect((r.modalidad?.incumplidos ?? []).length).toBeGreaterThan(0);
  });
});

describe('salvaguarda de la DT 34.ª: una cifra y la línea de aviso (fase RA5)', () => {
  const alta: FormularioTuPension = { ...voluntaria, baseMensual: '20000', aplicarMinimos: false };
  const conA = { ...alta, lecturas: { 'jubilacion.salvaguardaDT34': 'A' } };

  it('la cifra es la de la lectura por defecto (B) y la línea da la de la otra (A)', () => {
    const r = respuesta(alta);
    const mensual = r.modelo.cifras.find((c) => c.etiqueta.startsWith('Pensión mensual'));
    expect(mensual?.valor).toBe(euros(pensionDelMotor(alta)));
    const filas = interpretacionesQueCambian(r.lecturas, 'anticipada-voluntaria');
    expect(filas.map((f) => f.id)).toEqual(['jubilacion.salvaguardaDT34']);
    expect(filas[0]?.otras[0]?.importe).toBeCloseTo(pensionDelMotor(conA), 6);
    expect(pensionDelMotor(conA)).toBeGreaterThan(pensionDelMotor(alta));
  });

  it('la interpretación A, elegida en un enlace, cambia la cabecera y es la que da el motor', () => {
    const mensual = respuesta(conA).modelo.cifras.find((c) =>
      c.etiqueta.startsWith('Pensión mensual'),
    );
    expect(mensual?.valor).toBe(euros(pensionDelMotor(conA)));
  });

  it('sin superar el límite no hay línea', () => {
    expect(
      interpretacionesQueCambian(respuesta(voluntaria).lecturas, 'anticipada-voluntaria'),
    ).toEqual([]);
  });
});

describe('enlace compartible con modalidad y edad', () => {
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

  it('la ordinaria no escribe modalidad ni edad y los enlaces antiguos siguen leyéndose', () => {
    const b = escribirEnlace(BASE);
    expect(b).not.toMatch(/mod=|edad=/);
    const r = leerEnlace(b, contexto);
    expect(r?.formulario.modalidad).toBe('ordinaria');
    expect(r?.avisos).toEqual([]);
  });

  it('cada modalidad se escribe y se vuelve a leer igual', () => {
    for (const f of [voluntaria, involuntaria, demorada]) {
      const b = escribirEnlace(f);
      expect(b).toMatch(/mod=/);
      expect(b).toMatch(/edad=/);
      const r = leerEnlace(b, contexto);
      expect(r?.avisos).toEqual([]);
      expect(r?.formulario).toMatchObject({
        modalidad: f.modalidad,
        edadAnios: f.edadAnios,
        edadMeses: f.edadMeses,
        mesesDemandante: f.mesesDemandante,
        ceseCausaTasada: f.ceseCausaTasada,
      });
    }
  });

  it('un valor de modalidad o de edad no válido se ignora con aviso', () => {
    const b = escribirEnlace(voluntaria).replace(/mod=av/, 'mod=xx');
    const r = leerEnlace(b, contexto);
    expect(r?.formulario.modalidad).toBe('ordinaria');
    expect(r?.avisos.length).toBeGreaterThan(0);
    const e = leerEnlace(escribirEnlace(voluntaria).replace(/edad=[\d-]+/, 'edad=zz'), contexto);
    expect(e?.avisos.length).toBeGreaterThan(0);
  });
});
