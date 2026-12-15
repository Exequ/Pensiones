/**
 * Prestaciones del simulador «Tu pensión» (Fases 3-C1 y 3-C2).
 *
 * Cada prestación es una `Prestacion`: su identificador, sus textos, las lecturas que ofrece, las
 * limitaciones del motor que se muestran y su receta de cálculo (mapeador del formulario a la
 * entrada del motor, llamada al motor y presentador). El formulario, el resultado, el panel de
 * lecturas, la comparación y el enlace son comunes: la página elige la prestación y la usa.
 *
 * Esto es lógica pura (sin React). Las piezas de interfaz propias de cada prestación (campos del
 * formulario, bloques junto al resultado) están en `Pagina.tsx` y `FormularioIncapacidad.tsx`.
 */
import { ejecutarJubilacion } from '../../engine/comparar-lecturas';
import {
  compararModalidad,
  compararOpcionesDemora,
  compararSinCurva,
  efectoTope,
} from '../../engine/comparar-modalidad';
import type {
  EntradaIncapacidad,
  EntradaJubilacion,
  Motor,
  ResultadoOk,
} from '../../engine/fachada';
import {
  afectaSalvaguardaDT34,
  dosLecturasDT34,
  type DosLecturasDT34,
} from '../../engine/jubilacion/salvaguarda-dt34';
import { LECTURAS_ABIERTAS } from '../../engine/lecturas';
import { calcularConReceta, type Dependencias, type Receta, type RespuestaCalculo } from './receta';
import { ETIQUETAS_JUBILACION, type EtiquetasComparacion } from './comparacion-texto';
import { formularioAEntradaIncapacidad } from './incapacidad-mapeador';
import { presentarIncapacidad } from './incapacidad-presentador';
import { entradaParaFecha, formularioAEntrada } from './mapeador';
import { nombreModalidad } from './modalidad';
import { presentarModalidad, type ModalidadConModelo } from './modalidad-presentador';
import { presentarResultado } from './presentador';
import { ejecutarSupervivencia, type ResultadoTuSupervivencia } from './supervivencia-ejecutor';
import {
  formularioAEntradaSupervivencia,
  type EntradaTuSupervivencia,
} from './supervivencia-mapeador';
import { presentarSupervivencia } from './supervivencia-presentador';
import type { QuienSupervivencia } from './supervivencia-tipos';
import type { FormularioTuPension, IdPrestacion } from './tipos';

export interface Prestacion {
  readonly id: IdPrestacion;
  /** Etiqueta del selector de prestación. */
  readonly etiqueta: string;
  /** Motor de las limitaciones (`LIMITACIONES_MOTOR`) que se muestran en la página. */
  readonly motorLimitaciones: 'jubilacion' | 'incapacidad' | 'supervivencia';
  /** Palabras de la comparación con las lecturas por defecto. */
  etiquetasComparacion(f: FormularioTuPension): EtiquetasComparacion;
  /** Calcula con el motor y presenta el resultado (o devuelve los errores). */
  calcular(f: FormularioTuPension, deps: Dependencias): RespuestaCalculo;
}

const lecturaPorDefecto = (id: string): string =>
  LECTURAS_ABIERTAS.find((l) => l.id === id)?.porDefecto ?? '';

const recetaJubilacion: Receta<EntradaJubilacion, ResultadoOk<'jubilacion'>> = {
  id: 'jubilacion',
  motorLecturas: 'jubilacion',
  importeEfecto: () => 'la pensión mensual',
  mapear: (f, catalogo) => formularioAEntrada(f, catalogo),
  ejecutar: ejecutarJubilacion,
  // La salvaguarda de la DT 34.ª se muestra aparte (`modeloModalidad`): la cifra principal es la de la
  // lectura por defecto y la otra lectura va en su propio bloque.
  presentar: (r, f, deps) =>
    presentarResultado(r, {
      sexo: f.sexo === 'mujer' ? 'mujer' : 'hombre',
      aplicarMinimos: f.aplicarMinimos,
      aplicarPensionMaxima: f.aplicarPensionMaxima,
      leerReferencia: deps.leerReferencia,
      factorMinimo: lecturaPorDefecto('jubilacion.actualizacionFactorMinimo'),
      modalidad: f.modalidad,
      demoraOpcion: f.demoraOpcion,
    }),
  bases: (r) => r.detalle.basesPeriodo,
};

/**
 * Bloque de la jubilación anticipada o demorada (Fase RS): vuelve a llamar al motor con la misma
 * entrada para el límite de la pensión máxima, la salvaguarda de la DT 34.ª con sus dos lecturas y la
 * comparación con la ordinaria a la edad ordinaria (fecha, pensión y curva por edad).
 */
function modeloModalidad(
  f: FormularioTuPension,
  deps: Dependencias,
): ReturnType<typeof presentarModalidad> | undefined {
  if (f.modalidad === 'ordinaria') return undefined;
  const modalidad: ModalidadConModelo = f.modalidad;
  const m = formularioAEntrada(f, deps.catalogo);
  if (!m.ok) return undefined;
  const motor = deps.fabricaMotor(m.configuracion);
  const resultado = motor.jubilacion(m.entrada);
  if (!resultado.ok) return undefined;
  const entradaPara = entradaParaFecha(f, deps.catalogo);
  return presentarModalidad({
    modalidad,
    resultado,
    comparativa: entradaPara
      ? modalidad === 'parcial' || modalidad === 'activa' || modalidad === 'flexible'
        ? compararSinCurva({ motor, entradaPara }, modalidad, m.entrada.fechaJubilacion)
        : compararModalidad({ motor, entradaPara }, modalidad, m.entrada.fechaJubilacion)
      : undefined,
    ...(modalidad === 'demorada'
      ? {
          opcionesDemora: compararOpcionesDemora(motor, m.entrada),
          opcionDemora: f.demoraOpcion,
        }
      : {}),
    tope: efectoTope(motor, m.entrada, resultado.detalle),
    dosLecturasDT34: afectaSalvaguardaDT34(resultado.detalle.pasos)
      ? lecturasDT34(f, deps)
      : undefined,
  });
}

/**
 * Pensión con las dos lecturas de la salvaguarda de la DT 34.ª, con el resto de la configuración del
 * formulario igual (solo cambia esa lectura). Solo se llama si el resultado está afectado.
 */
export function lecturasDT34(
  f: FormularioTuPension,
  deps: Dependencias,
): DosLecturasDT34 | undefined {
  const m = formularioAEntrada(f, deps.catalogo);
  if (!m.ok) return undefined;
  try {
    return dosLecturasDT34((lectura) => {
      const r = deps
        .fabricaMotor({
          ...m.configuracion,
          lecturas: { ...m.configuracion.lecturas, 'jubilacion.salvaguardaDT34': lectura },
        })
        .jubilacion(m.entrada);
      if (!r.ok) throw new Error(r.error.mensaje);
      return r.detalle;
    });
  } catch {
    return undefined;
  }
}

const recetaIncapacidad: Receta<EntradaIncapacidad, ResultadoOk<'incapacidad-permanente'>> = {
  id: 'incapacidad',
  motorLecturas: 'incapacidad',
  importeEfecto: (r) =>
    r.detalle.grado === 'parcial' ? 'la cantidad a tanto alzado' : 'la pensión mensual',
  mapear: (f, catalogo) => formularioAEntradaIncapacidad(f, catalogo),
  ejecutar: ejecutarIncapacidad,
  presentar: (r, f, deps) =>
    presentarIncapacidad(r, {
      aplicarMinimos: f.aplicarMinimos,
      aplicarPensionMaxima: f.aplicarPensionMaxima,
      leerReferencia: deps.leerReferencia,
    }),
  // El motor de incapacidad no expone las bases del periodo: no hay gráfico (docs/DECISIONES.md, 3-C1).
  bases: () => undefined,
};

const recetaSupervivencia = (
  quien: QuienSupervivencia,
): Receta<EntradaTuSupervivencia, ResultadoTuSupervivencia> => ({
  id: quien,
  motorLecturas: quien,
  importeEfecto: () => 'la pensión mensual',
  mapear: (f, catalogo) => formularioAEntradaSupervivencia(f, quien, catalogo),
  ejecutar: ejecutarSupervivencia,
  presentar: (r, f, deps) =>
    presentarSupervivencia(r, f, {
      aplicarMinimos: f.aplicarMinimos,
      aplicarPensionMaxima: f.aplicarPensionMaxima,
      leerReferencia: deps.leerReferencia,
    }),
  // El motor de supervivencia no expone las bases del periodo: no hay gráfico (docs/DECISIONES.md, 3-C2).
  bases: () => undefined,
});

function ejecutarIncapacidad(motor: Motor, e: EntradaIncapacidad) {
  return motor.incapacidadPermanente(e);
}

export const JUBILACION: Prestacion = {
  id: 'jubilacion',
  etiqueta: 'Jubilación',
  motorLimitaciones: 'jubilacion',
  etiquetasComparacion: (f) =>
    f.modalidad === 'ordinaria'
      ? ETIQUETAS_JUBILACION
      : { ...ETIQUETAS_JUBILACION, requisitos: `de ${nombreModalidad(f.modalidad)}` },
  calcular: (f, deps) => {
    const r = calcularConReceta(recetaJubilacion, f, deps);
    if (r.tipo !== 'resultado' || f.modalidad === 'ordinaria') return r;
    const modalidad = modeloModalidad(f, deps);
    return modalidad === undefined ? r : { ...r, modalidad };
  },
};

export const INCAPACIDAD: Prestacion = {
  id: 'incapacidad',
  etiqueta: 'Incapacidad permanente',
  motorLimitaciones: 'incapacidad',
  etiquetasComparacion: (f) => ({
    requisitos: 'de la incapacidad permanente',
    importe: f.grado === 'parcial' ? 'la cantidad a tanto alzado' : 'la pensión mensual bruta',
    filaImporte:
      f.grado === 'parcial' ? 'Cantidad a tanto alzado' : 'Pensión mensual bruta (por paga)',
    sinImporte: f.grado === 'parcial' ? 'cantidad' : 'pensión',
    unidadDiferencia: f.grado === 'parcial' ? '' : ' al mes',
  }),
  calcular: (f, deps) => calcularConReceta(recetaIncapacidad, f, deps),
};

const etiquetasSupervivencia = (nombre: string): EtiquetasComparacion => ({
  requisitos: `de ${nombre}`,
  importe: 'la pensión mensual bruta',
  filaImporte: 'Pensión mensual bruta (por paga)',
  sinImporte: 'pensión',
  unidadDiferencia: ' al mes',
});

export const VIUDEDAD: Prestacion = {
  id: 'viudedad',
  etiqueta: 'Viudedad',
  motorLimitaciones: 'supervivencia',
  etiquetasComparacion: () => etiquetasSupervivencia('la viudedad'),
  calcular: (f, deps) => calcularConReceta(recetaSupervivencia('viudedad'), f, deps),
};

export const ORFANDAD: Prestacion = {
  id: 'orfandad',
  etiqueta: 'Orfandad',
  motorLimitaciones: 'supervivencia',
  etiquetasComparacion: () => etiquetasSupervivencia('la orfandad'),
  calcular: (f, deps) => calcularConReceta(recetaSupervivencia('orfandad'), f, deps),
};

export const PRESTACIONES: readonly Prestacion[] = [JUBILACION, INCAPACIDAD, VIUDEDAD, ORFANDAD];

/** Prestaciones que aún no están: se muestran como «próximamente», sin cifras. */
export const PRESTACIONES_PROXIMAS: readonly { readonly id: string; readonly etiqueta: string }[] =
  [
    { id: 'favor-familiares', etiqueta: 'Prestación en favor de familiares' },
    { id: 'no-contributivas', etiqueta: 'Pensiones no contributivas' },
  ];

export function prestacionDe(id: IdPrestacion): Prestacion {
  switch (id) {
    case 'incapacidad':
      return INCAPACIDAD;
    case 'viudedad':
      return VIUDEDAD;
    case 'orfandad':
      return ORFANDAD;
    case 'jubilacion':
      return JUBILACION;
  }
}

/** Calcula la prestación del formulario. */
export function calcularTuPension(f: FormularioTuPension, deps: Dependencias): RespuestaCalculo {
  return prestacionDe(f.prestacion).calcular(f, deps);
}
