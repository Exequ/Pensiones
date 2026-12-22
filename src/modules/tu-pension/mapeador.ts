/**
 * Mapeador del formulario de «Calcula tu pensión» a la entrada del motor de jubilación ordinaria.
 *
 * Solo traduce y valida lo que la persona escribe; no calcula nada de la pensión (eso es del
 * motor, `src/engine`). Las únicas reglas propias son de forma: fechas y periodos bien formados.
 *
 * Convenciones (documentadas en docs/SIMULADOR.md y docs/DECISIONES.md):
 * - Nacimiento y jubilación son mes y año; se usa el día 1 de cada mes, de modo que quien
 *   cumple la edad el mismo mes en que se jubila cumple el requisito.
 * - La carrera cotiza cada mes desde el inicio hasta el mes anterior a la jubilación, con una
 *   base mensual constante. Los meses sin cotizar forman un único bloque, en la mitad de la
 *   carrera o justo antes de la jubilación.
 */
import type { ConfiguracionMotor, EntradaJubilacion } from '../../engine/fachada.ts';
import { normalizarEleccion } from '../../engine/comparar-lecturas.ts';
import type { Carrera, OpcionesJubilacion } from '../../engine/jubilacion/tipos.ts';
import type { Modalidad } from '../../engine/jubilacion/tipos.ts';
import { leerEntero, leerNumero, numeroATexto } from './lectura.ts';
import { aplicarEdad, leerEdad, regimenDe, usaEdad } from './modalidad.ts';
import { catalogoDeRegimen, type CatalogoReferencias } from './referencias.ts';
import type { ErroresFormulario, FormularioTuPension } from './tipos.ts';
import {
  mesAbsoluto,
  nuevoIdTramo,
  procesarTramos,
  type AvisoTramo,
  type ErrorTramo,
  type ResultadoTramos,
  type ResumenCarrera,
  type TramoFormulario,
} from './tramos.ts';

export { leerNumero, numeroATexto };

export type ResultadoMapeo<E = EntradaJubilacion> =
  | {
      readonly ok: true;
      readonly entrada: E;
      readonly configuracion: ConfiguracionMotor;
      /** Resumen y avisos de la carrera por tramos (vacíos en la carrera simple). */
      readonly resumenTramos: ResumenCarrera | undefined;
      readonly avisosTramos: readonly AvisoTramo[];
    }
  | {
      readonly ok: false;
      readonly errores: ErroresFormulario;
      /** Errores de la tabla de tramos (solo con la carrera por tramos). */
      readonly erroresTramos: readonly ErrorTramo[];
    };

/**
 * Cómo se llama en los mensajes la fecha en que termina la carrera: jubilación (por defecto) u
 * otra (en la incapacidad permanente, el hecho causante). Mismas frases, distinto nombre.
 */
export interface NombresFecha {
  /** «de jubilación», «del hecho causante»: «Elige el mes …», «La fecha …». */
  readonly de: string;
  /** «la jubilación», «el hecho causante»: «anterior a …». */
  readonly a: string;
}
export const NOMBRES_JUBILACION: NombresFecha = { de: 'de jubilación', a: 'la jubilación' };

const mes2 = (m: number): string => String(m).padStart(2, '0');
export const claveMes = (anio: number, mes: number): string => `${String(anio)}-${mes2(mes)}`;
/** Meses absolutos (año × 12 + mes − 1) para sumar y restar meses sin tocar fechas. */
export const absoluto = (anio: number, mes: number): number => anio * 12 + mes - 1;
export function deAbsoluto(abs: number): string {
  return claveMes(Math.floor(abs / 12), (abs % 12) + 1);
}

export interface MesAnio {
  readonly anio: number;
  readonly mes: number;
}

function leerMesAnio(
  mesTexto: string,
  anioTexto: string,
  errores: ErroresFormulario,
  campoMes: 'nacimientoMes' | 'hechoCausanteMes' | 'inicioMes' | 'ceseActividadMes',
  campoAnio: 'nacimientoAnio' | 'hechoCausanteAnio' | 'inicioAnio' | 'ceseActividadAnio',
  nombre: string,
): MesAnio | undefined {
  const mes = leerEntero(mesTexto);
  const anio = leerEntero(anioTexto);
  let ok = true;
  if (mes === undefined || mes < 1 || mes > 12) {
    errores[campoMes] = `Elige el mes ${nombre}.`;
    ok = false;
  }
  if (anio === undefined || anioTexto.trim().length !== 4) {
    errores[campoAnio] = `Escribe el año ${nombre} con cuatro cifras.`;
    ok = false;
  }
  return ok && mes !== undefined && anio !== undefined ? { anio, mes } : undefined;
}

/** Qué partes del formulario valida `validarFormulario` (por defecto, todas). */
export interface PartesValidadas {
  /** Nacimiento, sexo e hijos de la persona que pregunta (no existen en el causante de la viudedad). */
  readonly personales?: boolean;
  /** Inicio de la cotización, meses sin cotizar y base de la carrera simple (no existen si el causante es pensionista). */
  readonly carrera?: boolean;
}

/** Valida el formulario. Un objeto vacío significa que se puede calcular. */
export function validarFormulario(
  formulario: FormularioTuPension,
  nombres: NombresFecha = NOMBRES_JUBILACION,
  { personales = true, carrera = true }: PartesValidadas = {},
): ErroresFormulario {
  // Con las modalidades que usan la edad, la fecha de jubilación sale del nacimiento y la edad.
  const f = aplicarEdad(formulario);
  const errores: ErroresFormulario = {};
  const nac = personales
    ? leerMesAnio(
        f.nacimientoMes,
        f.nacimientoAnio,
        errores,
        'nacimientoMes',
        'nacimientoAnio',
        'de nacimiento',
      )
    : undefined;
  const jub = leerMesAnio(
    f.hechoCausanteMes,
    f.hechoCausanteAnio,
    errores,
    'hechoCausanteMes',
    'hechoCausanteAnio',
    nombres.de,
  );
  const simple = carrera && f.tipoCarrera === 'simple';
  // El inicio de la cotización, los meses sin cotizar y la base solo existen en la carrera simple.
  const ini = simple
    ? leerMesAnio(
        f.inicioMes,
        f.inicioAnio,
        errores,
        'inicioMes',
        'inicioAnio',
        'de inicio de la cotización',
      )
    : undefined;
  if (personales && f.sexo === '')
    errores.sexo =
      'Indica el sexo: el cálculo lo usa para integrar lagunas y para el complemento por hijos.';

  if (personales && f.sexo === 'mujer') {
    const h = leerEntero(f.hijos);
    if (h === undefined || h < 0)
      errores.hijos = 'Escribe el número de hijos como un entero (0 si no tienes).';
  }

  const lagunas = simple ? leerEntero(f.mesesSinCotizar) : undefined;
  if (simple && (lagunas === undefined || lagunas < 0)) {
    errores.mesesSinCotizar = 'Escribe los meses sin cotizar como un entero (0 si no hay).';
  }

  const base = leerNumero(f.baseMensual);
  if (simple && (base === undefined || base <= 0)) {
    errores.baseMensual =
      'Escribe una base mensual de cotización mayor que cero (por ejemplo, 2.000,50).';
  }

  if (f.ipcSupuesto.trim() !== '' && leerNumero(f.ipcSupuesto) === undefined) {
    errores.ipcSupuesto =
      'Escribe el IPC supuesto como un número (por ejemplo, 2 o 2,5), o déjalo vacío.';
  }

  if (nac && jub && absoluto(jub.anio, jub.mes) <= absoluto(nac.anio, nac.mes)) {
    errores.hechoCausanteAnio = `La fecha ${nombres.de} debe ser posterior a la de nacimiento.`;
  }
  if (ini && nac && absoluto(ini.anio, ini.mes) <= absoluto(nac.anio, nac.mes)) {
    errores.inicioAnio = 'El inicio de la cotización debe ser posterior al nacimiento.';
  }
  if (usaEdad(formulario)) {
    // La fecha no se escribe: los errores son los de la edad y los del nacimiento.
    delete errores.hechoCausanteMes;
    delete errores.hechoCausanteAnio;
    if (leerEdad(formulario) === undefined) {
      const anios = leerEntero(formulario.edadAnios);
      if (anios === undefined || anios < 0) {
        errores.edadAnios =
          'Escribe la edad de jubilación en años cumplidos, como un número entero.';
      }
      const meses = formulario.edadMeses.trim() === '' ? 0 : leerEntero(formulario.edadMeses);
      if (meses === undefined || meses < 0 || meses > 11) {
        errores.edadMeses = 'Escribe los meses cumplidos como un entero de cero a once.';
      }
    }
  }
  if (regimenDe(formulario) === 'autonomos') {
    const mesCese = formulario.ceseActividadMes.trim();
    const anioCese = formulario.ceseActividadAnio.trim();
    if (mesCese !== '' || anioCese !== '') {
      const fin = leerMesAnio(
        mesCese,
        anioCese,
        errores,
        'ceseActividadMes',
        'ceseActividadAnio',
        'en que terminó la prestación por cese de actividad',
      );
      if (fin && jub && absoluto(fin.anio, fin.mes) >= absoluto(jub.anio, jub.mes)) {
        errores.ceseActividadAnio =
          'La prestación por cese de actividad debe terminar antes de la jubilación.';
      }
    }
  }
  if (
    formulario.prestacion === 'jubilacion' &&
    formulario.modalidad === 'anticipada-involuntaria'
  ) {
    const demandante = formulario.mesesDemandante.trim();
    if (demandante !== '') {
      const n = leerEntero(demandante);
      if (n === undefined || n < 0) {
        errores.mesesDemandante =
          'Escribe los meses como demandante de empleo como un entero (o déjalo vacío si no lo sabes).';
      }
    }
  }
  if (formulario.prestacion === 'jubilacion' && formulario.modalidad === 'parcial') {
    const reduccion = leerNumero(formulario.reduccionJornada);
    if (reduccion === undefined || reduccion <= 0 || reduccion >= 100) {
      errores.reduccionJornada =
        'Escribe la reducción de jornada como un porcentaje mayor que cero y menor que cien (por ejemplo, 50).';
    }
    if (formulario.parcialConRelevo) {
      const antiguedad = leerEntero(formulario.antiguedadEmpresa);
      if (antiguedad === undefined || antiguedad < 0) {
        errores.antiguedadEmpresa =
          'Escribe la antigüedad en la empresa en meses, como un entero (0 si no tienes antigüedad).';
      }
    }
  }
  if (formulario.prestacion === 'jubilacion' && formulario.modalidad === 'activa') {
    const meses = formulario.activaMeses.trim();
    if (meses !== '') {
      const n = leerEntero(meses);
      if (n === undefined || n < 0) {
        errores.activaMeses =
          'Escribe los meses en jubilación activa como un entero (o déjalo vacío si empiezas ahora).';
      }
    }
  }
  if (formulario.prestacion === 'jubilacion' && formulario.modalidad === 'flexible') {
    if (!formulario.flexibleCuentaPropia) {
      const jornada = leerNumero(formulario.flexibleJornada);
      if (jornada === undefined || jornada <= 0 || jornada > 100) {
        errores.flexibleJornada =
          'Escribe la jornada de trabajo como un porcentaje mayor que cero y no superior a cien (por ejemplo, 50).';
      }
      const inicio = formulario.flexibleMesesInicio.trim();
      if (inicio !== '') {
        const n = leerEntero(inicio);
        if (n === undefined || n < 0) {
          errores.flexibleMesesInicio =
            'Escribe los meses hasta el inicio de la actividad como un entero (o déjalo vacío si empieza el mismo mes).';
        }
      }
    }
  }
  if (
    ini &&
    jub &&
    !errores.inicioAnio &&
    absoluto(ini.anio, ini.mes) >= absoluto(jub.anio, jub.mes)
  ) {
    errores.inicioAnio = `El inicio de la cotización debe ser anterior a ${nombres.a}.`;
  } else if (ini && jub && lagunas !== undefined && lagunas >= 0) {
    const meses = absoluto(jub.anio, jub.mes) - absoluto(ini.anio, ini.mes);
    if (lagunas >= meses) {
      errores.mesesSinCotizar = `Los meses sin cotizar deben ser menos que los meses entre el inicio y ${nombres.a}.`;
    }
  }
  return errores;
}

/** Carrera simple: una base constante, con un bloque de meses sin cotizar. */
export function carreraSimple(
  inicio: MesAnio,
  jubilacion: MesAnio,
  baseMensual: number,
  mesesSinCotizar: number,
  ubicacion: FormularioTuPension['ubicacionLagunas'],
): Carrera {
  const primero = absoluto(inicio.anio, inicio.mes);
  const ultimo = absoluto(jubilacion.anio, jubilacion.mes) - 1;
  const periodo = (desde: number, hasta: number) => ({
    desde: deAbsoluto(desde),
    hasta: deAbsoluto(hasta),
    baseMensual,
  });
  if (mesesSinCotizar === 0) return [periodo(primero, ultimo)];
  const cotizados = ultimo - primero + 1 - mesesSinCotizar;
  if (ubicacion === 'final') return [periodo(primero, primero + cotizados - 1)];
  const antes = Math.floor(cotizados / 2);
  const tramos: Carrera[number][] = [];
  if (antes > 0) tramos.push(periodo(primero, primero + antes - 1));
  tramos.push(periodo(primero + antes + mesesSinCotizar, ultimo));
  return tramos;
}

/** Mes de nacimiento y mes anterior a la jubilación (meses absolutos), si esos campos son válidos. */
function fechasClave(formulario: FormularioTuPension): {
  nacimiento: number | undefined;
  mesPrevio: number | undefined;
} {
  const f = aplicarEdad(formulario);
  const mes = (m: string, a: string): number | undefined => {
    const mm = leerEntero(m);
    const aa = leerEntero(a);
    return mm !== undefined && mm >= 1 && mm <= 12 && aa !== undefined && a.trim().length === 4
      ? mesAbsoluto(aa, mm)
      : undefined;
  };
  const jub = mes(f.hechoCausanteMes, f.hechoCausanteAnio);
  return {
    // En la viudedad y la orfandad el nacimiento del formulario no es el de la persona que cotizó.
    nacimiento:
      f.prestacion === 'viudedad' || f.prestacion === 'orfandad'
        ? undefined
        : mes(f.nacimientoMes, f.nacimientoAnio),
    mesPrevio: jub === undefined ? undefined : jub - 1,
  };
}

/**
 * Tramos equivalentes a la carrera simple del formulario, para partir de ella al pasar a la carrera
 * por tramos. `undefined` si la carrera simple no está completa o es inválida.
 */
export function tramosDeCarreraSimple(
  formulario: FormularioTuPension,
): TramoFormulario[] | undefined {
  const f = aplicarEdad(formulario);
  if (f.hechoCausanteAnio === '') return undefined;
  const errores = validarFormulario({ ...f, tipoCarrera: 'simple' });
  const campos = [
    'hechoCausanteMes',
    'hechoCausanteAnio',
    'inicioMes',
    'inicioAnio',
    'mesesSinCotizar',
    'baseMensual',
  ] as const;
  if (campos.some((c) => errores[c] !== undefined)) return undefined;
  const periodos = carreraSimple(
    { anio: Number(f.inicioAnio), mes: Number(f.inicioMes) },
    { anio: Number(f.hechoCausanteAnio), mes: Number(f.hechoCausanteMes) },
    leerNumero(f.baseMensual) ?? 0,
    leerEntero(f.mesesSinCotizar) ?? 0,
    f.ubicacionLagunas,
  );
  return periodos.flatMap((p) => {
    if (!('baseMensual' in p)) return [];
    const [da = '', dm = ''] = p.desde.split('-');
    const [ha = '', hm = ''] = p.hasta.split('-');
    return [
      {
        id: nuevoIdTramo(),
        desdeMes: String(Number(dm)),
        desdeAnio: da,
        hastaMes: String(Number(hm)),
        hastaAnio: ha,
        referencia: 'importe' as const,
        importe: numeroATexto(p.baseMensual),
      },
    ];
  });
}

/** Mes y año de nacimiento y de jubilación del formulario, si son válidos. */
export function leerFechasFormulario(formulario: FormularioTuPension): {
  nacimiento: MesAnio | undefined;
  jubilacion: MesAnio | undefined;
} {
  const f = aplicarEdad(formulario);
  const leer = (m: string, a: string): MesAnio | undefined => {
    const mes = leerEntero(m);
    const anio = leerEntero(a);
    return mes !== undefined && mes >= 1 && mes <= 12 && anio !== undefined && a.trim().length === 4
      ? { anio, mes }
      : undefined;
  };
  return {
    nacimiento: leer(f.nacimientoMes, f.nacimientoAnio),
    jubilacion: leer(f.hechoCausanteMes, f.hechoCausanteAnio),
  };
}

/** Valida y traduce la carrera por tramos del formulario (con las fechas del propio formulario). */
export function analizarTramos(
  f: FormularioTuPension,
  catalogo: CatalogoReferencias,
): ResultadoTramos {
  return procesarTramos(f.tramos, {
    catalogo: catalogoDeRegimen(catalogo, regimenDe(f)),
    regimen: regimenDe(f),
    definicionMedia: f.definicionMedia,
    ...fechasClave(f),
    ...(f.prestacion === 'jubilacion' ? {} : { anteriorA: 'al hecho causante' }),
  });
}

/**
 * Opciones del motor propias de la modalidad: la anticipada por causa no imputable usa la inscripción
 * como demandante de empleo y la causa del cese (lo no indicado no se envía y el motor lo supone
 * cumplido y lo avisa, Fase RS); la demora, la forma de cobrar el complemento y la parcial, los datos
 * del art. 215 (Fase RS2).
 */
function opcionesDeModalidad(
  f: FormularioTuPension,
): Pick<
  OpcionesJubilacion,
  'mesesDemandanteEmpleo' | 'ceseCausaTasada' | 'demora' | 'parcial' | 'activa' | 'flexible'
> {
  if (f.modalidad === 'demorada') return { demora: { opcion: f.demoraOpcion } };
  if (f.modalidad === 'parcial') {
    const reduccion = leerNumero(f.reduccionJornada) ?? 0;
    return {
      parcial: f.parcialConRelevo
        ? {
            reduccionJornadaPct: reduccion,
            conRelevo: true,
            antiguedadEmpresaMeses: leerEntero(f.antiguedadEmpresa) ?? 0,
            discapacidad33: f.parcialDiscapacidad,
            // Con relevo y más de dos años de anticipación la reducción indicada es la del primer año.
            tramoPrimerAnio: true,
          }
        : { reduccionJornadaPct: reduccion, conRelevo: false },
    };
  }
  if (f.modalidad === 'activa') {
    return {
      activa: {
        mesesEnActiva: leerEntero(f.activaMeses) ?? 0,
        autonomoConTrabajador: f.activaAutonomo,
      },
    };
  }
  if (f.modalidad === 'flexible') {
    return {
      flexible: f.flexibleCuentaPropia
        ? { cuentaPropia: true, altaCuentaPropiaTresAnios: f.flexibleAltaAutonomo }
        : {
            cuentaPropia: false,
            jornadaPct: leerNumero(f.flexibleJornada) ?? 0,
            mesesHastaInicio: leerEntero(f.flexibleMesesInicio) ?? 0,
          },
    };
  }
  if (f.modalidad !== 'anticipada-involuntaria') return {};
  const meses = f.mesesDemandante.trim() === '' ? undefined : leerEntero(f.mesesDemandante);
  return {
    ...(meses === undefined ? {} : { mesesDemandanteEmpleo: meses }),
    ...(f.ceseCausaTasada === '' ? {} : { ceseCausaTasada: f.ceseCausaTasada === 'si' }),
  };
}

/**
 * Opciones del motor propias de los autónomos (Fase RS4). Con el Régimen General no se envía ninguna: la
 * entrada del motor es la de siempre.
 */
function opcionesDeRegimen(
  f: FormularioTuPension,
): Pick<OpcionesJubilacion, 'regimen' | 'finesCeseActividad'> {
  if (regimenDe(f) !== 'autonomos') return {};
  const mes = leerEntero(f.ceseActividadMes);
  const anio = leerEntero(f.ceseActividadAnio);
  return {
    regimen: 'autonomos',
    ...(mes === undefined || anio === undefined
      ? {}
      : { finesCeseActividad: [claveMes(anio, mes)] }),
  };
}

/**
 * Entrada del motor para otra fecha de jubilación y otra modalidad, con el resto del formulario igual
 * (Fase RS: la comparación con la ordinaria y la curva por edad). Con la carrera simple, la carrera
 * termina en la nueva fecha como en el formulario; con la carrera por tramos, los tramos son los
 * mismos y el motor solo cuenta los meses anteriores a la fecha.
 */
export function entradaParaFecha(
  formulario: FormularioTuPension,
  catalogo?: CatalogoReferencias,
): ((fechaJubilacion: string, modalidad: Modalidad) => EntradaJubilacion) | undefined {
  const m = formularioAEntrada(formulario, catalogo);
  if (!m.ok) return undefined;
  const f = aplicarEdad(formulario);
  const base = m.entrada;
  if (f.tipoCarrera === 'tramos') {
    return (fechaJubilacion, modalidad) => ({ ...base, fechaJubilacion, modalidad });
  }
  const inicio = { anio: Number(f.inicioAnio), mes: Number(f.inicioMes) };
  const valor = leerNumero(f.baseMensual) ?? 0;
  const lagunas = leerEntero(f.mesesSinCotizar) ?? 0;
  return (fechaJubilacion, modalidad) => {
    const [anio = '', mes = ''] = fechaJubilacion.split('-');
    return {
      ...base,
      fechaJubilacion,
      modalidad,
      carrera: carreraSimple(
        inicio,
        { anio: Number(anio), mes: Number(mes) },
        valor,
        lagunas,
        f.ubicacionLagunas,
      ),
    };
  };
}

/** Entrada del motor y su configuración a partir del formulario, o los errores de validación. */
export function formularioAEntrada(
  formulario: FormularioTuPension,
  catalogo?: CatalogoReferencias,
): ResultadoMapeo {
  const errores = validarFormulario(formulario);
  const f = aplicarEdad(formulario);
  if (f.tipoCarrera === 'tramos' && catalogo === undefined) {
    throw new Error('La carrera por tramos necesita el catálogo de referencias de base.');
  }
  const tramos = f.tipoCarrera === 'tramos' && catalogo ? analizarTramos(f, catalogo) : undefined;
  if (Object.keys(errores).length > 0 || (tramos && tramos.errores.length > 0)) {
    return { ok: false, errores, erroresTramos: tramos?.errores ?? [] };
  }
  const nac = { anio: Number(f.nacimientoAnio), mes: Number(f.nacimientoMes) };
  const jub = { anio: Number(f.hechoCausanteAnio), mes: Number(f.hechoCausanteMes) };
  const sexo = f.sexo === 'mujer' ? 'mujer' : 'hombre';
  const opciones: OpcionesJubilacion = {
    sexo,
    // El motor solo computa hijos para el complemento de brecha de género, que se pide a mujeres.
    hijos: f.sexo === 'mujer' ? (leerEntero(f.hijos) ?? 0) : 0,
    aplicarMinimos: f.aplicarMinimos,
    aplicarPensionMaxima: f.aplicarPensionMaxima,
    ...opcionesDeModalidad(f),
    ...opcionesDeRegimen(f),
  };
  const ipc = leerNumero(f.ipcSupuesto);
  const lecturas = normalizarEleccion(f.lecturas);
  const carrera: Carrera =
    tramos?.carrera ??
    carreraSimple(
      { anio: Number(f.inicioAnio), mes: Number(f.inicioMes) },
      jub,
      leerNumero(f.baseMensual) ?? 0,
      leerEntero(f.mesesSinCotizar) ?? 0,
      f.ubicacionLagunas,
    );
  return {
    ok: true,
    entrada: {
      carrera,
      nacimiento: `${claveMes(nac.anio, nac.mes)}-01`,
      fechaJubilacion: `${claveMes(jub.anio, jub.mes)}-01`,
      modalidad: f.modalidad,
      opciones,
    },
    // El IPC se escribe en % y el motor lo recibe como fracción. Las lecturas son las elegidas.
    configuracion: {
      ...(ipc === undefined ? {} : { escenario: { ipc: ipc / 100 } }),
      ...(Object.keys(lecturas).length === 0 ? {} : { lecturas }),
    },
    resumenTramos: tramos?.resumen,
    avisosTramos: tramos?.avisos ?? [],
  };
}
