/**
 * Comparación de una modalidad de jubilación con la jubilación ordinaria a la edad ordinaria y
 * pensión según la edad de jubilación (Fase RS). Lógica pura, sin React ni DOM: no cambia ninguna
 * regla ni ningún resultado del motor. Todo importe sale de llamadas a `motor.jubilacion` con la
 * misma entrada que el simulador; aquí solo se eligen las fechas y las modalidades de esas llamadas.
 *
 * - La fecha ordinaria la da el motor (`fechaEdadOrdinaria`, con la carrera de la persona).
 * - Los puntos de la curva son jubilaciones calculadas por el motor: la ordinaria a su edad, las
 *   anticipadas cada tres meses de adelanto (el coeficiente reductor se aplica por mes o fracción de
 *   mes: se elige un muestreo, no una regla) y las demoradas a semestres completos de demora, más la jubilación elegida.
 * - Los importes son los del motor: euros del año de cada jubilación (no se convierten).
 */
import type { EntradaJubilacion, ErrorMotor, Motor, ResultadoOk } from './fachada.ts';
import { parsearFecha, sumarMeses } from './jubilacion/tiempo.ts';
import type { EstadoPension, Modalidad, OpcionDemora } from './jubilacion/tipos.ts';

/** Modalidades que ofrece el simulador. */
export type ModalidadSimulada =
  | 'ordinaria'
  | 'anticipada-involuntaria'
  | 'anticipada-voluntaria'
  | 'demorada'
  | 'parcial'
  | 'activa'
  | 'flexible';

/** Modalidades que se comparan con la ordinaria en dos puntos, sin curva por edad (Fases RS2 y RS3). */
export type ModalidadSinCurva = 'parcial' | 'activa' | 'flexible';

/** Modalidades con curva de la pensión según la edad (la ordinaria es la referencia; las demás no tienen curva). */
export type ModalidadConCurva = Exclude<ModalidadSimulada, 'ordinaria' | ModalidadSinCurva>;

/** Tramo de la curva de la anticipada: cada cuántos meses de adelanto se calcula un punto. */
export const PASO_ANTICIPO_MESES = 3;
/** Tramo de la curva de la demora: cada cuántos meses de demora se calcula un punto. */
export const PASO_DEMORA_MESES = 6;
/** Primer punto de la demora (la demora exige al menos un año completo cotizado tras la edad ordinaria). */
export const PRIMERA_DEMORA_MESES = 12;
/** Meses de demora que recorre la curva (la ley no fija un máximo; es el alcance de la curva). */
export const MAXIMO_DEMORA_CURVA_MESES = 60;
/** Meses de carrera por delante de la fecha elegida con los que se busca la fecha ordinaria (adelanto máximo de la involuntaria más margen). */
export const HORIZONTE_BUSQUEDA_MESES = 72;

export interface PuntoEdad {
  /** Edad al hecho causante, en meses cumplidos. */
  readonly edadMeses: number;
  /** `AAAA-MM-DD`. */
  readonly fechaJubilacion: string;
  readonly modalidad: Modalidad;
  /** Meses respecto de la fecha ordinaria: negativo, adelanto; positivo, demora; 0, la ordinaria. */
  readonly mesesDesdeOrdinaria: number;
  readonly pensionMensual: number;
  readonly anioNormativa: number;
  readonly estado: EstadoPension;
  /** Es la jubilación elegida por la persona. */
  readonly elegido: boolean;
}

export interface DiferenciaFrenteOrdinaria {
  readonly euros: number;
  /** En % de la pensión ordinaria; `undefined` si esta es cero. */
  readonly porcentaje: number | undefined;
}

export interface ComparativaModalidad {
  /** Fecha en que se cumple la edad ordinaria con la carrera dada (`AAAA-MM-DD`). */
  readonly fechaOrdinaria: string;
  readonly edadOrdinariaMeses: number;
  readonly ordinaria: {
    readonly pensionMensual: number;
    readonly anioNormativa: number;
    readonly estado: EstadoPension;
    readonly baseReguladora: number;
    readonly mesesCotizados: number;
  };
  /** Meses entre la fecha elegida y la ordinaria (negativo: adelanto; positivo: demora). */
  readonly mesesElegidaDesdeOrdinaria: number;
  /** Puntos de la curva con derecho a pensión, por orden de fecha. */
  readonly puntos: readonly PuntoEdad[];
  /** Pensión elegida frente a la ordinaria; `undefined` si la elegida no genera pensión. */
  readonly diferencia: DiferenciaFrenteOrdinaria | undefined;
}

export type ResultadoComparativa =
  | { readonly ok: true; readonly comparativa: ComparativaModalidad }
  | { readonly ok: false; readonly mensaje: string; readonly error?: ErrorMotor };

export interface EntornoComparativa {
  readonly motor: Motor;
  /** Entrada del motor para una fecha de jubilación (la carrera termina en ella si es simple). */
  readonly entradaPara: (fechaJubilacion: string, modalidad: Modalidad) => EntradaJubilacion;
}

const dos = (n: number): string => String(n).padStart(2, '0');

/** Suma meses a una fecha `AAAA-MM-DD` (día 1 del mes). */
export function sumarMesesAFecha(fecha: string, meses: number): string {
  const f = sumarMeses(parsearFecha(fecha), meses);
  return `${String(f.anio)}-${dos(f.mes)}-${dos(f.dia)}`;
}

/** Meses completos entre dos fechas `AAAA-MM-DD` (positivo si `b` es posterior a `a`). */
export function mesesEntre(a: string, b: string): number {
  const x = parsearFecha(a);
  const y = parsearFecha(b);
  return (y.anio - x.anio) * 12 + (y.mes - x.mes);
}

/** Diferencia de una pensión frente a la ordinaria: en euros y en % de la ordinaria. */
export function diferenciaFrente(ordinaria: number, otra: number): DiferenciaFrenteOrdinaria {
  return {
    euros: otra - ordinaria,
    porcentaje: ordinaria === 0 ? undefined : ((otra - ordinaria) / ordinaria) * 100,
  };
}

/** Efecto del límite de la pensión máxima en una jubilación: con y sin el límite. */
export interface EfectoTope {
  readonly conLimite: number;
  readonly sinLimite: number;
  readonly diferencia: number;
}

/**
 * Pensión sin el límite del art. 57 con la misma entrada (`aplicarPensionMaxima: false`). Solo tiene
 * sentido si el resultado con límite quedó en estado `maxima`; devuelve `undefined` en otro caso o si
 * el motor no calcula la variante.
 */
export function efectoTope(
  motor: Motor,
  entrada: EntradaJubilacion,
  conLimite: { readonly estado: EstadoPension; readonly pensionMensual: number },
): EfectoTope | undefined {
  if (conLimite.estado !== 'maxima') return undefined;
  const r = motor.jubilacion({
    ...entrada,
    opciones: { ...entrada.opciones, aplicarPensionMaxima: false },
  });
  if (!r.ok) return undefined;
  const sinLimite = r.detalle.pensionMensual;
  return {
    conLimite: conLimite.pensionMensual,
    sinLimite,
    diferencia: sinLimite - conLimite.pensionMensual,
  };
}

interface Ordinaria {
  readonly fechaOrdinaria: string;
  readonly detalle: ResultadoOk<'jubilacion'>['detalle'];
}

/** Fecha en que se cumple la edad ordinaria con la carrera de la persona y la pensión ordinaria de ese día. */
function buscarOrdinaria(
  entorno: EntornoComparativa,
  horizonte: string,
):
  | { readonly ok: true; readonly ordinaria: Ordinaria }
  | Extract<ResultadoComparativa, { ok: false }> {
  const { motor, entradaPara } = entorno;
  const busqueda = motor.fechaEdadOrdinaria(entradaPara(horizonte, 'ordinaria'));
  if (!busqueda.ok) {
    return { ok: false, mensaje: busqueda.error.mensaje, error: busqueda.error };
  }
  const fechaOrdinaria = busqueda.fecha;
  if (fechaOrdinaria === undefined) {
    return {
      ok: false,
      mensaje: 'No se alcanza la edad ordinaria de jubilación con esta carrera.',
    };
  }
  const resOrdinaria = motor.jubilacion(entradaPara(fechaOrdinaria, 'ordinaria'));
  if (!resOrdinaria.ok) {
    return { ok: false, mensaje: resOrdinaria.error.mensaje, error: resOrdinaria.error };
  }
  return { ok: true, ordinaria: { fechaOrdinaria, detalle: resOrdinaria.detalle } };
}

function puntoDe(
  entorno: EntornoComparativa,
  fechaOrdinaria: string,
  fechaElegida: string,
  fecha: string,
  mod: Modalidad,
): PuntoEdad | undefined {
  const r = entorno.motor.jubilacion(entorno.entradaPara(fecha, mod));
  if (!r.ok) return undefined;
  const d = r.detalle;
  if (!d.cumpleRequisitos) return undefined;
  return {
    edadMeses: d.edadMeses,
    fechaJubilacion: fecha,
    modalidad: mod,
    mesesDesdeOrdinaria: mesesEntre(fechaOrdinaria, fecha),
    pensionMensual: d.pensionMensual,
    anioNormativa: d.anioNormativa,
    estado: d.estado,
    elegido: fecha === fechaElegida,
  };
}

function resumenOrdinaria(o: Ordinaria): ComparativaModalidad['ordinaria'] {
  return {
    pensionMensual: o.detalle.pensionMensual,
    anioNormativa: o.detalle.anioNormativa,
    estado: o.detalle.estado,
    baseReguladora: o.detalle.baseReguladora,
    mesesCotizados: o.detalle.mesesCotizados,
  };
}

function puntoOrdinaria(o: Ordinaria, fechaElegida: string): PuntoEdad {
  return {
    edadMeses: o.detalle.edadMeses,
    fechaJubilacion: o.fechaOrdinaria,
    modalidad: 'ordinaria',
    mesesDesdeOrdinaria: 0,
    pensionMensual: o.detalle.pensionMensual,
    anioNormativa: o.detalle.anioNormativa,
    estado: o.detalle.estado,
    elegido: o.fechaOrdinaria === fechaElegida,
  };
}

/**
 * Compara la jubilación elegida con la ordinaria a la edad ordinaria y calcula la curva de la
 * pensión según la edad de jubilación de esa modalidad. Para la ordinaria no hay comparación.
 */
export function compararModalidad(
  entorno: EntornoComparativa,
  modalidad: ModalidadConCurva,
  fechaElegida: string,
): ResultadoComparativa {
  const { motor, entradaPara } = entorno;
  const anticipada = modalidad !== 'demorada';
  const horizonte = anticipada
    ? sumarMesesAFecha(fechaElegida, HORIZONTE_BUSQUEDA_MESES)
    : fechaElegida;
  const busqueda = buscarOrdinaria(entorno, horizonte);
  if (!busqueda.ok) return busqueda;
  const { ordinaria } = busqueda;
  const { fechaOrdinaria } = ordinaria;
  const mesesElegida = mesesEntre(fechaOrdinaria, fechaElegida);

  const punto = (fecha: string, mod: Modalidad): PuntoEdad | undefined =>
    puntoDe(entorno, fechaOrdinaria, fechaElegida, fecha, mod);

  const puntos = new Map<string, PuntoEdad>();
  const anadir = (p: PuntoEdad | undefined): void => {
    if (p) puntos.set(p.fechaJubilacion, p);
  };
  anadir(puntoOrdinaria(ordinaria, fechaElegida));
  const mod: Modalidad = modalidad;
  if (anticipada) {
    // Se recorren los adelantos hasta que el motor dice que se supera el máximo de la modalidad.
    for (let k = PASO_ANTICIPO_MESES; k <= HORIZONTE_BUSQUEDA_MESES; k += PASO_ANTICIPO_MESES) {
      const fecha = sumarMesesAFecha(fechaOrdinaria, -k);
      const r = motor.jubilacion(entradaPara(fecha, mod));
      if (!r.ok) break;
      const edad = r.detalle.requisitos.find((q) => q.id === 'edad');
      if (edad && !edad.cumple) break;
      anadir(punto(fecha, mod));
    }
  } else {
    for (let k = PRIMERA_DEMORA_MESES; k <= MAXIMO_DEMORA_CURVA_MESES; k += PASO_DEMORA_MESES) {
      anadir(punto(sumarMesesAFecha(fechaOrdinaria, k), mod));
    }
  }
  anadir(punto(fechaElegida, mod));
  const ordenados = [...puntos.values()].toSorted((a, b) =>
    a.fechaJubilacion < b.fechaJubilacion ? -1 : a.fechaJubilacion > b.fechaJubilacion ? 1 : 0,
  );
  const elegido = ordenados.find((p) => p.elegido && p.modalidad === mod);
  return {
    ok: true,
    comparativa: {
      fechaOrdinaria,
      edadOrdinariaMeses: ordinaria.detalle.edadMeses,
      ordinaria: resumenOrdinaria(ordinaria),
      mesesElegidaDesdeOrdinaria: mesesElegida,
      puntos: ordenados,
      diferencia: elegido
        ? diferenciaFrente(ordinaria.detalle.pensionMensual, elegido.pensionMensual)
        : undefined,
    },
  };
}

/**
 * Compara la jubilación parcial, activa o flexible elegida con la ordinaria a la edad ordinaria (Fases RS2
 * y RS3): dos puntos, la ordinaria a su edad y la modalidad elegida en la fecha elegida. No hay curva por edad.
 */
export function compararSinCurva(
  entorno: EntornoComparativa,
  modalidad: ModalidadSinCurva,
  fechaElegida: string,
): ResultadoComparativa {
  const busqueda = buscarOrdinaria(
    entorno,
    sumarMesesAFecha(fechaElegida, HORIZONTE_BUSQUEDA_MESES),
  );
  if (!busqueda.ok) return busqueda;
  const { ordinaria } = busqueda;
  const { fechaOrdinaria } = ordinaria;
  const elegida = puntoDe(entorno, fechaOrdinaria, fechaElegida, fechaElegida, modalidad);
  const puntos = [puntoOrdinaria(ordinaria, fechaElegida), ...(elegida ? [elegida] : [])].toSorted(
    (a, b) =>
      a.fechaJubilacion < b.fechaJubilacion ? -1 : a.fechaJubilacion > b.fechaJubilacion ? 1 : 0,
  );
  return {
    ok: true,
    comparativa: {
      fechaOrdinaria,
      edadOrdinariaMeses: ordinaria.detalle.edadMeses,
      ordinaria: resumenOrdinaria(ordinaria),
      mesesElegidaDesdeOrdinaria: mesesEntre(fechaOrdinaria, fechaElegida),
      puntos,
      diferencia: elegida
        ? diferenciaFrente(ordinaria.detalle.pensionMensual, elegida.pensionMensual)
        : undefined,
    },
  };
}

/** Compara la jubilación parcial elegida con la ordinaria a la edad ordinaria (Fase RS2). */
export function compararParcial(
  entorno: EntornoComparativa,
  fechaElegida: string,
): ResultadoComparativa {
  return compararSinCurva(entorno, 'parcial', fechaElegida);
}

/** Resultado de la jubilación demorada con una de las tres formas de cobrar el complemento (art. 210.2). */
export type ResultadoOpcionDemora =
  | {
      readonly opcion: OpcionDemora;
      readonly ok: true;
      readonly pensionMensual: number;
      readonly pensionAnual: number;
      readonly porcentaje: number;
      /** Cantidad a tanto alzado (pago único); cero con el porcentaje adicional. */
      readonly pagoUnico: number;
      /** Cantidad anual por el porcentaje adicional que no cabe bajo el límite de la pensión máxima. */
      readonly cantidadAnual: number;
    }
  | {
      readonly opcion: OpcionDemora;
      readonly ok: false;
      readonly mensaje: string;
      readonly error?: ErrorMotor;
    };

export const OPCIONES_DEMORA: readonly OpcionDemora[] = ['porcentaje', 'tanto-alzado', 'mixta'];

/**
 * Calcula la demora con las tres formas de cobrar el complemento (porcentaje adicional, cantidad a
 * tanto alzado y combinación), con el resto de la entrada igual. Cada cifra es del motor; una opción
 * que el motor no puede calcular (por ejemplo, la mixta con menos de dos años de demora) lleva su
 * mensaje.
 */
export function compararOpcionesDemora(
  motor: Motor,
  entrada: EntradaJubilacion,
): readonly ResultadoOpcionDemora[] {
  return OPCIONES_DEMORA.map((opcion): ResultadoOpcionDemora => {
    const r = motor.jubilacion({
      ...entrada,
      modalidad: 'demorada',
      opciones: { ...entrada.opciones, demora: { opcion } },
    });
    if (!r.ok) return { opcion, ok: false, mensaje: r.error.mensaje, error: r.error };
    const d = r.detalle;
    if (!d.cumpleRequisitos) return { opcion, ok: false, mensaje: 'No se cumplen los requisitos.' };
    return {
      opcion,
      ok: true,
      pensionMensual: d.pensionMensual,
      pensionAnual: d.pensionAnual,
      porcentaje: d.porcentaje,
      pagoUnico: d.pagoUnicoDemora,
      cantidadAnual: d.cantidadAnualDemora,
    };
  });
}
