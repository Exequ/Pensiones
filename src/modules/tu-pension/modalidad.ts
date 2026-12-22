/**
 * Modalidad de jubilación del simulador (Fase RS): lógica pura de la entrada. Solo traduce entre
 * la edad de jubilación y la fecha (mes y año): no calcula ninguna pensión.
 *
 * En la jubilación ordinaria la persona escribe la fecha (mes y año de jubilación), como siempre. En
 * las demás modalidades escribe la edad en años y meses cumplidos y la fecha se obtiene del
 * nacimiento (mes y año, día 1) sumando esa edad. El formulario guarda las dos cosas; el motor recibe
 * siempre la fecha que devuelve `aplicarEdad`.
 */
import type { ModalidadSimulada } from '../../engine/comparar-modalidad.ts';
import type { Regimen } from '../../engine/jubilacion/tipos.ts';
import { leerEntero } from './lectura.ts';
import type { FormularioTuPension } from './tipos.ts';

export const MODALIDADES: readonly {
  readonly valor: ModalidadSimulada;
  readonly etiqueta: string;
  /** Nombre en frases: «la jubilación anticipada voluntaria». */
  readonly nombre: string;
}[] = [
  { valor: 'ordinaria', etiqueta: 'Ordinaria', nombre: 'la jubilación ordinaria' },
  {
    valor: 'anticipada-involuntaria',
    etiqueta: 'Anticipada involuntaria',
    nombre: 'la jubilación anticipada por causa no imputable a la persona trabajadora',
  },
  {
    valor: 'anticipada-voluntaria',
    etiqueta: 'Anticipada voluntaria',
    nombre: 'la jubilación anticipada voluntaria',
  },
  { valor: 'demorada', etiqueta: 'Demorada', nombre: 'la jubilación demorada' },
  { valor: 'parcial', etiqueta: 'Parcial', nombre: 'la jubilación parcial' },
  { valor: 'activa', etiqueta: 'Activa', nombre: 'la jubilación activa' },
  { valor: 'flexible', etiqueta: 'Flexible', nombre: 'la jubilación flexible' },
];

/** Modalidades que se calculan para los autónomos (Fase RS4): las demás no existen o no están desarrolladas. */
const MODALIDADES_AUTONOMOS: readonly ModalidadSimulada[] = [
  'ordinaria',
  'anticipada-voluntaria',
  'demorada',
];

/** Modalidades que se ofrecen en cada régimen. */
export const modalidadesDe = (regimen: Regimen): typeof MODALIDADES =>
  regimen === 'autonomos'
    ? MODALIDADES.filter((m) => MODALIDADES_AUTONOMOS.includes(m.valor))
    : MODALIDADES;

/** Régimen con el que se calcula: el de autónomos solo existe en la jubilación. */
export const regimenDe = (f: Pick<FormularioTuPension, 'prestacion' | 'regimen'>): Regimen =>
  f.prestacion === 'jubilacion' ? f.regimen : 'general';

export const esModalidad = (v: string): v is ModalidadSimulada =>
  MODALIDADES.some((m) => m.valor === v);

export const nombreModalidad = (m: ModalidadSimulada): string =>
  MODALIDADES.find((x) => x.valor === m)?.nombre ?? 'la jubilación';

/** Código de cada modalidad en el enlace compartible (`mod`); la ordinaria no se escribe. */
export const CODIGO_MODALIDAD: Readonly<Record<Exclude<ModalidadSimulada, 'ordinaria'>, string>> = {
  'anticipada-involuntaria': 'ai',
  'anticipada-voluntaria': 'av',
  demorada: 'dem',
  parcial: 'par',
  activa: 'act',
  flexible: 'flx',
};

interface MesAnio {
  readonly mes: number;
  readonly anio: number;
}

function leerMes(mes: string, anio: string): MesAnio | undefined {
  const m = leerEntero(mes);
  const a = leerEntero(anio);
  return m !== undefined && m >= 1 && m <= 12 && a !== undefined && anio.trim().length === 4
    ? { mes: m, anio: a }
    : undefined;
}

/** Edad escrita en años y meses cumplidos, si es válida (meses de cero a once). */
export function leerEdad(
  f: Pick<FormularioTuPension, 'edadAnios' | 'edadMeses'>,
): { readonly anios: number; readonly meses: number } | undefined {
  const anios = leerEntero(f.edadAnios);
  const meses = f.edadMeses.trim() === '' ? 0 : leerEntero(f.edadMeses);
  if (anios === undefined || anios < 0 || meses === undefined || meses < 0 || meses > 11) {
    return undefined;
  }
  return { anios, meses };
}

/** `true` si la fecha de jubilación del formulario sale de la edad (jubilación que no es la ordinaria). */
export const usaEdad = (f: FormularioTuPension): boolean =>
  f.prestacion === 'jubilacion' && f.modalidad !== 'ordinaria';

/** Mes y año de jubilación que resultan de sumar la edad al nacimiento (día 1 del mes). */
export function fechaPorEdad(f: FormularioTuPension): MesAnio | undefined {
  const nac = leerMes(f.nacimientoMes, f.nacimientoAnio);
  const edad = leerEdad(f);
  if (!nac || !edad) return undefined;
  const abs = nac.anio * 12 + nac.mes - 1 + edad.anios * 12 + edad.meses;
  return { anio: Math.floor(abs / 12), mes: (abs % 12) + 1 };
}

/** Edad en años y meses de la fecha de jubilación escrita, si nacimiento y fecha son válidos. */
export function edadPorFecha(
  f: FormularioTuPension,
): { readonly anios: number; readonly meses: number } | undefined {
  const nac = leerMes(f.nacimientoMes, f.nacimientoAnio);
  const jub = leerMes(f.hechoCausanteMes, f.hechoCausanteAnio);
  if (!nac || !jub) return undefined;
  const total = jub.anio * 12 + jub.mes - (nac.anio * 12 + nac.mes);
  if (total <= 0) return undefined;
  return { anios: Math.floor(total / 12), meses: total % 12 };
}

/**
 * El formulario con la fecha de jubilación que corresponde: en las modalidades que usan la edad, la
 * del nacimiento más la edad (o vacía si falta alguno de los dos); en la ordinaria, la escrita.
 */
export function aplicarEdad(f: FormularioTuPension): FormularioTuPension {
  if (!usaEdad(f)) return f;
  const fecha = fechaPorEdad(f);
  return {
    ...f,
    hechoCausanteMes: fecha ? String(fecha.mes) : '',
    hechoCausanteAnio: fecha ? String(fecha.anio) : '',
  };
}

/**
 * Cambia de modalidad conservando lo escrito: al pasar de la ordinaria a otra, la edad se rellena con
 * la de la fecha escrita (si se puede); al volver a la ordinaria, la fecha pasa a ser la que daba la
 * edad. Los datos del anticipo por causa no imputable se vacían al dejar esa modalidad.
 */
export function conModalidad(
  f: FormularioTuPension,
  nueva: ModalidadSimulada,
): FormularioTuPension {
  if (nueva === f.modalidad) return f;
  let siguiente: FormularioTuPension = { ...f, modalidad: nueva };
  if (f.modalidad === 'ordinaria') {
    const edad = edadPorFecha(f);
    if (edad && f.edadAnios.trim() === '') {
      siguiente = { ...siguiente, edadAnios: String(edad.anios), edadMeses: String(edad.meses) };
    }
  } else if (nueva === 'ordinaria') {
    const con = aplicarEdad(f);
    siguiente = {
      ...siguiente,
      hechoCausanteMes: con.hechoCausanteMes,
      hechoCausanteAnio: con.hechoCausanteAnio,
    };
  }
  if (nueva !== 'anticipada-involuntaria') {
    siguiente = { ...siguiente, mesesDemandante: '', ceseCausaTasada: '' };
  }
  return siguiente;
}

/**
 * Cambia de régimen conservando la carrera y los datos: si la modalidad elegida no se calcula en el nuevo
 * régimen, se vuelve a la ordinaria; al dejar el de autónomos se vacía el cese de actividad.
 */
export function conRegimen(f: FormularioTuPension, regimen: Regimen): FormularioTuPension {
  if (regimen === f.regimen) return f;
  const ofrecida = modalidadesDe(regimen).some((m) => m.valor === f.modalidad);
  const base = ofrecida ? f : conModalidad(f, 'ordinaria');
  return regimen === 'autonomos'
    ? { ...base, regimen }
    : { ...base, regimen, ceseActividadMes: '', ceseActividadAnio: '' };
}
