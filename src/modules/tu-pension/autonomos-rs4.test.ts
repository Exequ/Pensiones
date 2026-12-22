/**
 * Autónomos en «Calcula tu pensión» (Fase RS4): el Régimen General sigue igual, las cifras que se ven son las
 * del motor (casos de oro 18 a 22 de docs/CASOS_ORO_MOTOR.md) y el estado va en el enlace.
 */
import { describe, expect, it } from 'vitest';
import { formatearEuros } from '../../engine/formato';
import { calcularTuPension, type Dependencias } from './calcular';
import { escribirEnlace, leerEnlace, type ContextoEnlace } from './enlace';
import { filasGraficoBases } from './grafico-bases';
import { analizarTramos, formularioAEntrada, validarFormulario } from './mapeador';
import { conModalidad, conRegimen, modalidadesDe } from './modalidad';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { FORMULARIO_BASE, FORMULARIO_INCAPACIDAD } from './pruebas';
import { catalogoDeRegimen, referenciaDeTipo } from './referencias';
import { catalogoPorDefecto } from './referencias-datos';
import { TEXTOS_AUTONOMOS } from './textos-autonomos';
import type { FormularioTuPension } from './tipos';
import { tramoVacio, type TramoFormulario } from './tramos';

const deps: Dependencias = {
  fabricaMotor: crearMotorDelRepositorio,
  leerReferencia: leerReferenciaDeRepositorio,
  catalogo: catalogoPorDefecto(),
};
/** Los casos de oro se calculan a mano con el IPC constante. */
const ipcConstante: Dependencias = {
  ...deps,
  fabricaMotor: (c) =>
    crearMotorDelRepositorio({ ...c, escenario: { ipc: 0, sustituirHistoricoIPC: true } }),
};
const contexto: ContextoEnlace = {
  defecto: { ...FORMULARIO_BASE, baseMensual: '1000', ipcSupuesto: '' },
  definicionesMedia: ['media-cotizacion-rg'],
  personas: [],
};
const euros = (v: number) => formatearEuros(v, { decimales: 2 });

const tramo = (desde: string, hasta: string, importe: string): TramoFormulario => {
  const [da = '', dm = ''] = desde.split('-');
  const [ha = '', hm = ''] = hasta.split('-');
  return {
    ...tramoVacio(),
    desdeMes: String(Number(dm)),
    desdeAnio: da,
    hastaMes: String(Number(hm)),
    hastaAnio: ha,
    referencia: 'importe',
    importe,
  };
};

/** Nacido el 1-1-1961, 1.500 euros al mes y ocho meses sin cotizar en 2015: caso de oro 18. */
const CASO_18: FormularioTuPension = {
  ...FORMULARIO_BASE,
  regimen: 'autonomos',
  nacimientoMes: '1',
  nacimientoAnio: '1961',
  hechoCausanteMes: '1',
  hechoCausanteAnio: '2026',
  tipoCarrera: 'tramos',
  tramos: [tramo('1987-01', '2015-02', '1500'), tramo('2015-11', '2025-12', '1500')],
};

function modelo(f: FormularioTuPension, dependencias = ipcConstante) {
  const r = calcularTuPension(f, dependencias);
  if (r.tipo !== 'resultado') throw new Error(`no es un resultado: ${JSON.stringify(r)}`);
  return r;
}

describe('Régimen General: nada cambia', () => {
  it('la entrada del motor y el enlace no llevan nada del régimen', () => {
    const m = formularioAEntrada(FORMULARIO_BASE, deps.catalogo);
    if (!m.ok) throw new Error('formulario no válido');
    expect(m.entrada.opciones).not.toHaveProperty('regimen');
    expect(m.entrada.opciones).not.toHaveProperty('finesCeseActividad');
    expect(escribirEnlace(FORMULARIO_BASE)).not.toMatch(/[?&](reg|fca)=/);
    expect(catalogoDeRegimen(deps.catalogo, 'general')).toBe(deps.catalogo);
  });

  it('el régimen se ignora fuera de la jubilación', () => {
    const f: FormularioTuPension = { ...FORMULARIO_INCAPACIDAD, regimen: 'autonomos' };
    expect(modelo(f).modelo).toEqual(modelo(FORMULARIO_INCAPACIDAD).modelo);
    expect(escribirEnlace(f)).toBe(escribirEnlace(FORMULARIO_INCAPACIDAD));
  });
});

describe('Autónomos: resultado', () => {
  it('caso 18: las lagunas entran con base cero y se explica con su norma', () => {
    const r = modelo(CASO_18);
    expect(r.modelo.cifras[0]?.valor).toBe(euros(1260.18));
    const lagunas = r.modelo.pasos.find((p) => p.id === 'lagunas');
    expect(lagunas?.articulo).toBe('arts. 318.d) y 322 TRLGSS');
    expect(lagunas?.parrafos.join(' ')).toContain('8 meses sin base');
    expect(lagunas?.parrafos.join(' ')).toContain('entran con base cero');
    if (!r.bases) throw new Error('sin bases');
    const filas = filasGraficoBases(r.bases).filter((x) => x.clave === 'sin-integrar');
    expect(filas).toHaveLength(8);
    expect(filas[0]).toMatchObject({ baseActualizada: 0, estado: 'Sin cotizar (base cero)' });
    // Con los mismos datos, el Régimen General las rellena.
    const general = modelo({ ...CASO_18, regimen: 'general' });
    expect(general.modelo.cifras[0]?.valor).not.toBe(r.modelo.cifras[0]?.valor);
    expect(general.modelo.pasos.find((p) => p.id === 'lagunas')?.articulo).toContain('209.1.b');
  });

  it('caso 22: los seis meses siguientes al cese de actividad entran con la base mínima', () => {
    const f: FormularioTuPension = {
      ...CASO_18,
      tramos: [tramo('1987-01', '2024-03', '1500'), tramo('2025-01', '2025-12', '1500')],
      ceseActividadMes: '3',
      ceseActividadAnio: '2024',
    };
    const r = modelo(f);
    expect(r.modelo.cifras[0]?.valor).toBe(euros(1272.12));
    expect(r.modelo.pasos.find((p) => p.id === 'lagunas')?.parrafos.join(' ')).toContain(
      '6 meses siguientes al fin de la prestación por cese de actividad',
    );
  });

  it('caso 21: la demora con meses exentos cuenta esos meses y lo dice', () => {
    const f: FormularioTuPension = {
      ...CASO_18,
      nacimientoAnio: '1959',
      modalidad: 'demorada',
      edadAnios: '67',
      edadMeses: '0',
      tramos: [tramo('1984-01', '2022-12', '1000'), tramo('2023-01', '2025-12', '2000')],
    };
    const r = modelo(f);
    // Dos años de demora, el ocho por ciento. (La cifra del caso, 1.039,90 €, la fija el test del motor.)
    expect(r.modelo.cifras.find((c) => c.etiqueta.startsWith('Porcentaje'))?.valor).toBe(
      '108,00\u00a0%',
    );
    const carrera = r.modelo.pasos.find((p) => p.id === 'carrera');
    expect(carrera?.parrafos[0]).toContain('40 años');
    expect(carrera?.parrafos[1]).toContain('2 años en alta sin obligación de cotizar');
    expect(carrera?.parrafos[1]).toContain('No cuentan para el porcentaje por años cotizados');
    expect(carrera?.articulo).toContain('arts. 311, 320.2 y 322 TRLGSS');
    expect(r.modalidad?.efecto).toBeDefined();
  });

  it('una jubilación anterior a las normas vigentes de los autónomos no se calcula', () => {
    const r = calcularTuPension(
      {
        ...CASO_18,
        hechoCausanteAnio: '2021',
        nacimientoAnio: '1954',
        tramos: [tramo('1984-01', '2020-12', '1500')],
      },
      deps,
    );
    expect(r.tipo).toBe('error-motor');
  });
});

describe('Autónomos: formulario', () => {
  it('ofrece la ordinaria, la anticipada voluntaria y la demorada', () => {
    expect(modalidadesDe('autonomos').map((m) => m.valor)).toEqual([
      'ordinaria',
      'anticipada-voluntaria',
      'demorada',
    ]);
    expect(modalidadesDe('general')).toHaveLength(7);
  });

  it('al pasar a autónomos con una modalidad que no se calcula vuelve a la ordinaria', () => {
    const activa = conModalidad(FORMULARIO_BASE, 'activa');
    expect(conRegimen(activa, 'autonomos')).toMatchObject({
      regimen: 'autonomos',
      modalidad: 'ordinaria',
      hechoCausanteAnio: '2026',
    });
    expect(conRegimen(conModalidad(FORMULARIO_BASE, 'demorada'), 'autonomos').modalidad).toBe(
      'demorada',
    );
    const vuelta = conRegimen(
      { ...CASO_18, ceseActividadMes: '3', ceseActividadAnio: '2024' },
      'general',
    );
    expect(vuelta).toMatchObject({ ceseActividadMes: '', ceseActividadAnio: '' });
  });

  it('valida el fin del cese de actividad', () => {
    expect(validarFormulario(CASO_18)).toEqual({});
    expect(validarFormulario({ ...CASO_18, ceseActividadMes: '3' })).toHaveProperty(
      'ceseActividadAnio',
    );
    expect(validarFormulario({ ...CASO_18, ceseActividadAnio: '2024' })).toHaveProperty(
      'ceseActividadMes',
    );
    expect(
      validarFormulario({ ...CASO_18, ceseActividadMes: '1', ceseActividadAnio: '2026' })
        .ceseActividadAnio,
    ).toContain('antes de la jubilación');
  });

  it('las referencias y los avisos de los tramos usan los límites de los autónomos', () => {
    const propio = catalogoDeRegimen(deps.catalogo, 'autonomos');
    const minima = referenciaDeTipo(propio, 'minima');
    expect(minima?.etiqueta).toContain('autónomos');
    // 2017 y 2018 cambian a mitad de año: cada mes lleva su base.
    const f: FormularioTuPension = {
      ...CASO_18,
      tramos: [{ ...tramo('2017-05', '2017-08', ''), referencia: 'minima' }],
    };
    const a = analizarTramos(f, deps.catalogo);
    expect(a.errores).toEqual([]);
    expect(a.avisos).toEqual([]);
    const valores = [...(minima?.escalones ?? [])].filter((e) => Math.floor(e.desde / 12) === 2017);
    expect(a.carrera).toEqual([
      { desde: '2017-05', hasta: '2017-06', baseMensual: valores[0]?.valor },
      { desde: '2017-07', hasta: '2017-08', baseMensual: valores[1]?.valor },
    ]);
    const bajo = analizarTramos(
      { ...CASO_18, tramos: [tramo('2020-01', '2020-12', '500')] },
      deps.catalogo,
    );
    expect(bajo.avisos[0]?.mensaje).toContain('la eleva a la mínima del régimen de autónomos');
    const general = analizarTramos(
      { ...CASO_18, regimen: 'general', tramos: [tramo('2020-01', '2020-12', '500')] },
      deps.catalogo,
    );
    expect(general.avisos[0]?.mensaje).toContain('El cálculo no la sube a la mínima');
  });

  it('los textos no llevan cifras', () => {
    expect(JSON.stringify(TEXTOS_AUTONOMOS)).not.toMatch(/\d/);
  });
});

describe('Autónomos: enlace compartible', () => {
  it('ida y vuelta con el régimen y el fin del cese de actividad', () => {
    const f: FormularioTuPension = {
      ...CASO_18,
      ceseActividadMes: '3',
      ceseActividadAnio: '2024',
    };
    const texto = escribirEnlace(f);
    expect(texto).toContain('reg=a');
    expect(texto).toContain('fca=2024-03');
    const r = leerEnlace(texto, contexto);
    expect(r?.avisos).toEqual([]);
    expect(r?.formulario).toMatchObject({
      regimen: 'autonomos',
      ceseActividadMes: '3',
      ceseActividadAnio: '2024',
    });
    expect(escribirEnlace(r?.formulario ?? FORMULARIO_BASE)).toBe(texto);
  });

  it('las lecturas propias de los autónomos solo van en su enlace', () => {
    const lecturas = {
      'jubilacion.mesesExentosPorcentaje': 'cotizados',
      'jubilacion.mesesExentosDemora': 'no-cuentan',
    };
    expect(escribirEnlace({ ...CASO_18, lecturas })).toContain('mesesExentosPorcentaje');
    expect(escribirEnlace({ ...CASO_18, lecturas })).toContain('mesesExentosDemora');
    expect(escribirEnlace({ ...CASO_18, regimen: 'general', lecturas })).not.toContain('lec=');
  });

  it('ignora y avisa de lo que no vale', () => {
    const leer = (extra: string) => leerEnlace(`?v=1&${extra}`, contexto);
    expect(leer('reg=z')?.formulario.regimen).toBe('general');
    expect(leer('reg=z')?.avisos).toHaveLength(1);
    expect(leer('fca=2024-03')?.avisos[0]).toContain('régimen de autónomos');
    const involuntaria = leer('reg=a&mod=ai&edad=63-0');
    expect(involuntaria?.formulario.modalidad).toBe('ordinaria');
    expect(involuntaria?.avisos[0]).toContain('no se calcula en el régimen de autónomos');
    expect(leer('p=inc&reg=a')?.avisos[0]).toContain('solo existe en los enlaces de la jubilación');
  });
});
