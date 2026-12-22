/** Tipos de la capa de entrada y presentación del simulador «Calcula tu pensión» (Fases 3-A a 3-C1). */
import type { ModalidadSimulada } from '../../engine/comparar-modalidad.ts';
import type { GradoIncapacidad, OrigenIncapacidad } from '../../engine/incapacidad/tipos.ts';
import type { OpcionDemora, Regimen } from '../../engine/jubilacion/tipos.ts';
import type { FormularioSupervivencia } from './supervivencia-tipos.ts';
import type { TramoFormulario } from './tramos.ts';

/**
 * Prestación que se simula: jubilación, incapacidad permanente (Fase 3-C1), viudedad y orfandad
 * (Fase 3-C2). El favor de familiares y las no contributivas son de la 3-C3.
 */
export type IdPrestacion = 'jubilacion' | 'incapacidad' | 'viudedad' | 'orfandad';

export type Sexo = 'hombre' | 'mujer';
export type UbicacionLagunas = 'mitad' | 'final';
export type TipoCarrera = 'simple' | 'tramos';

/**
 * Valores del formulario tal como los escribe la persona (texto). La validación y la conversión
 * a la entrada del motor están en `mapeador.ts`.
 */
export interface FormularioTuPension {
  /** Prestación elegida (Fase 3-C1). Un formulario sin prestación es de jubilación. */
  readonly prestacion: IdPrestacion;
  /**
   * Jubilación (Fase RS4): régimen en el que se ha cotizado toda la carrera. `general` es el valor por
   * defecto y no se escribe en el enlace. Con otra prestación se ignora.
   */
  readonly regimen: Regimen;
  /**
   * Autónomos: último mes en que se cobró la prestación por cese de actividad (texto; vacíos: no se cobró
   * o no se indica). Solo se usa con el régimen de autónomos.
   */
  readonly ceseActividadMes: string;
  readonly ceseActividadAnio: string;
  /**
   * Jubilación (Fase RS): modalidad. `ordinaria` es el valor por defecto y no se escribe en el enlace;
   * en las demás, la fecha de jubilación (`hechoCausante*`) se obtiene del nacimiento y de la edad
   * (`edadAnios`, `edadMeses`). Con otra prestación se ignora.
   */
  readonly modalidad: ModalidadSimulada;
  /** Edad de jubilación en las modalidades que no son la ordinaria: años y meses cumplidos (texto). */
  readonly edadAnios: string;
  readonly edadMeses: string;
  /**
   * Anticipada por causa no imputable (art. 207.1.b y d): meses inscrito como demandante de empleo
   * (texto; vacío: no indicado, el motor lo supone cumplido y lo avisa) y si el cese es por una de las
   * causas tasadas (`''`: no indicado).
   */
  readonly mesesDemandante: string;
  readonly ceseCausaTasada: '' | 'si' | 'no';
  /**
   * Demora (Fase RS2): cómo se cobra el complemento del art. 210.2: porcentaje adicional (por defecto),
   * cantidad a tanto alzado o una combinación. Solo se usa con la modalidad demorada.
   */
  readonly demoraOpcion: OpcionDemora;
  /**
   * Jubilación parcial (Fase RS2): con contrato de relevo (antes de la edad ordinaria, art. 215.2) o sin él
   * (art. 215.1), reducción de la jornada en % (texto), antigüedad en la empresa en meses (texto, solo con
   * relevo) y discapacidad igual o superior al 33 % (solo con relevo). Solo se usan con la modalidad parcial.
   */
  readonly parcialConRelevo: boolean;
  readonly reduccionJornada: string;
  readonly antiguedadEmpresa: string;
  readonly parcialDiscapacidad: boolean;
  /**
   * Jubilación activa (Fase RS3): meses ininterrumpidos que lleva en la situación (texto; vacío = ninguno) y
   * trabajo por cuenta propia con un trabajador por cuenta ajena indefinido contratado. Solo se usan con la
   * modalidad activa.
   */
  readonly activaMeses: string;
  readonly activaAutonomo: boolean;
  /**
   * Jubilación flexible (Fase RS3): actividad por cuenta propia (si no, por cuenta ajena a tiempo parcial), jornada
   * en % de la de una persona a tiempo completo comparable (texto, solo por cuenta ajena), meses desde el hecho
   * causante hasta el inicio de la actividad (texto; vacío = el mismo mes, solo por cuenta ajena) y alta como
   * persona trabajadora por cuenta propia en los tres años anteriores al hecho causante (solo por cuenta propia).
   * Solo se usan con la modalidad flexible.
   */
  readonly flexibleCuentaPropia: boolean;
  readonly flexibleJornada: string;
  readonly flexibleMesesInicio: string;
  readonly flexibleAltaAutonomo: boolean;
  readonly nacimientoMes: string;
  readonly nacimientoAnio: string;
  readonly sexo: Sexo | '';
  readonly hijos: string;
  /**
   * Fecha del hecho causante, en la que termina la carrera: la de jubilación (jubilación), la del
   * reconocimiento (incapacidad permanente) o la del fallecimiento (viudedad y orfandad). Desde la
   * Fase 3-C2 los campos se llaman `hechoCausante*` en todas las prestaciones (antes `jubilacion*`);
   * el enlace compartible conserva sus parámetros (`jub` y `hc`). Véase `docs/DECISIONES.md` (3-C2).
   */
  readonly hechoCausanteMes: string;
  readonly hechoCausanteAnio: string;
  readonly inicioMes: string;
  readonly inicioAnio: string;
  readonly mesesSinCotizar: string;
  readonly ubicacionLagunas: UbicacionLagunas;
  readonly baseMensual: string;
  /** Carrera simple (3-A: base constante) o por tramos (3-B1). */
  readonly tipoCarrera: TipoCarrera;
  /** Tramos de la carrera por tramos (solo se usan si `tipoCarrera` es `tramos`). */
  readonly tramos: readonly TramoFormulario[];
  /** Definición de la «base media» para los tramos con esa referencia (id de `referencias.ts`). */
  readonly definicionMedia: string;
  readonly aplicarMinimos: boolean;
  readonly aplicarPensionMaxima: boolean;
  /** IPC anual supuesto, en %, con coma o punto decimal. Vacío: sin escenario. */
  readonly ipcSupuesto: string;
  /** Incapacidad permanente: grado (lo reconoce el organismo competente; aquí se elige). */
  readonly grado: GradoIncapacidad | '';
  /** Incapacidad permanente: contingencia de la que deriva. */
  readonly origen: OrigenIncapacidad | '';
  /**
   * Incapacidad permanente por accidente de trabajo o enfermedad profesional: base reguladora
   * mensual en euros (texto), la que figura en la resolución o la calculada por la persona. El
   * simulador no la calcula a partir del salario real. Se ignora con los demás orígenes.
   */
  readonly baseReguladora: string;
  /** Incapacidad permanente: en alta o situación asimilada en la fecha del hecho causante. */
  readonly enAlta: boolean;
  /** Incapacidad permanente: trabaja tras el reconocimiento de la pensión. */
  readonly trabaja: boolean;
  /**
   * Lecturas abiertas que la persona ha cambiado (Fase 3-B2): `{ id: valor }` solo con las que
   * difieren del valor por defecto del registro. Vacío: todas las lecturas por defecto.
   */
  readonly lecturas: Readonly<Record<string, string>>;
  /**
   * Viudedad y orfandad (Fase 3-C2): datos del causante (situación, pensión), de la persona viuda y
   * de los huérfanos. La causa de la muerte usa `origen` y la base reguladora escrita `baseReguladora`.
   */
  readonly supervivencia: FormularioSupervivencia;
}

/**
 * Campos de la parte de supervivencia que pueden llevar un error de validación. Los de la persona
 * viuda empiezan por `viudo`, los de la persona huérfana por `huerfano` y `otrosHuerfanos` agrupa los
 * errores de la lista de otros huérfanos.
 */
export type CampoSupervivencia =
  | 'situacion'
  | 'pensionMes'
  | 'pensionAnio'
  | 'viudoVinculo'
  | 'viudoNacimientoMes'
  | 'viudoNacimientoAnio'
  | 'viudoSexo'
  | 'viudoHijos'
  | 'viudoMatrimonioMes'
  | 'viudoMatrimonioAnio'
  | 'viudoConvivenciaPrevia'
  | 'viudoConvivencia'
  | 'viudoRegistroMes'
  | 'viudoRegistroAnio'
  | 'viudoCompensatoria'
  | 'viudoRentasTrabajo'
  | 'viudoRentasCapital'
  | 'viudoRendimientos'
  | 'viudoRendimientosAnterior'
  | 'viudoMiembros'
  | 'viudoRendimientosUnidad'
  | 'huerfanoNacimientoMes'
  | 'huerfanoNacimientoAnio'
  | 'huerfanoRentasTrabajo'
  | 'huerfanoRendimientos'
  | 'otrosHuerfanos';

export type CampoFormulario = keyof FormularioTuPension | CampoSupervivencia;
export type ErroresFormulario = Partial<Record<CampoFormulario, string>>;
