import type { MesVentana } from '../comun/base-reguladora.ts';
import { porDefectoDelMotor } from '../config/lecturas-por-defecto.ts';
/**
 * Tipos públicos del motor de la pensión de jubilación contributiva.
 * Todas las cantidades son euros nominales del año de la jubilación, salvo que se indique otra cosa.
 */

export type Modalidad =
  | 'ordinaria'
  | 'anticipada-voluntaria'
  | 'anticipada-involuntaria'
  | 'demorada'
  | 'parcial'
  | 'activa'
  | 'flexible';

export type Sexo = 'mujer' | 'hombre';

/** Régimen en que se cotizó y que reconoce la pensión: Régimen General o autónomos (RETA). */
export type Regimen = 'general' | 'autonomos';

/**
 * Periodo de cotización. Los meses (`AAAA-MM`) son inclusivos. Se da una sola forma de base:
 * una base mensual constante, una base mensual por año o una base por mes. Los meses sin
 * periodo que los cubra son meses sin obligación de cotizar (lagunas). Si dos periodos se
 * solapan (pluriempleo) las bases se suman, con el tope de la base máxima.
 */
export type PeriodoCarrera =
  | { readonly desde: string; readonly hasta: string; readonly baseMensual: number }
  | {
      readonly desde: string;
      readonly hasta: string;
      /** Base mensual de cotización de cada año (clave: año). */
      readonly basesPorAnio: Readonly<Record<string, number>>;
    }
  | {
      readonly desde: string;
      readonly hasta: string;
      /** Base mensual de cada mes (clave: `AAAA-MM`). */
      readonly basesPorMes: Readonly<Record<string, number>>;
    };

export type Carrera = readonly PeriodoCarrera[];

/** Paso del desglose: lo que se calcula, con el parámetro de /data y el artículo que lo sostienen. */
export interface Paso {
  readonly id: string;
  readonly titulo: string;
  readonly valor: number | string | boolean;
  readonly unidad: string;
  /** Referencias «parametros/fichero.json#id» de /data que sostienen el paso. */
  readonly parametros: readonly string[];
  readonly articulo: string;
  readonly detalle?: string;
}

export interface Requisito {
  readonly id: string;
  readonly descripcion: string;
  readonly cumple: boolean;
  /** Valor acreditado y valor exigido, en `unidad`. */
  readonly valor: number;
  readonly exigido: number;
  readonly unidad: string;
  readonly parametros: readonly string[];
  readonly articulo: string;
}

/**
 * Lecturas abiertas de la revisión actuarial (docs/REVISION_ACTUARIAL.md). El valor por defecto de
 * cada una es la lectura que ya reflejan los ficheros de /data.
 */
export interface LecturasAbiertas {
  /** DT 38.ª (base máxima): incrementos compuestos año a año, o sumados sobre la cifra inicial. */
  readonly baseMaxima: 'compuesto' | 'sobre-cifra-inicial';
  /** DT 39.ª (pensión máxima): 0,115 puntos cada año, o un incremento que crece 0,115 cada año. */
  readonly pensionMaxima: 'compuesto' | 'incremento-creciente';
  /** Integración de lagunas (art. 209.1.b): base mínima del mes de la laguna o la del hecho causante. */
  readonly referenciaBaseMinimaLagunas: 'mes-de-la-laguna' | 'hecho-causante';
  /** DT 4.ª.7: el propio 31/12/2040, ¿está cubierto por la opción de 25 años? */
  readonly opcion25EnUltimoDia2040: 'incluida' | 'excluida';
  /** Lagunas en meses anteriores a la primera alta (dentro de la ventana de cálculo). */
  readonly lagunasAnterioresAlPrimerAlta: 'integrar' | 'ignorar';
  /**
   * Índice mensual del IPC: el índice mensual real del INE (`mensual-ine`, mejora de datos y no una
   * lectura legal) o, a partir de las medias anuales, interpolado o en escalón anual.
   */
  readonly interpolacionIPC: 'mensual-ine' | 'interpolada' | 'escalon-anual';
  /**
   * Factor de actualización de una base (cociente de índices): sin suelo, o con suelo de uno (cuando
   * el índice del mes de referencia es menor que el del mes de la base, el factor es uno, como en los
   * informes del autocálculo de la Seguridad Social). Rige también en incapacidad y supervivencia.
   */
  readonly actualizacionFactorMinimo: 'sin-suelo' | 'suelo-1';
  /** Demora (art. 210.2.a): las fracciones de más de 6 meses cuentan desde el primer o el segundo año. */
  readonly fraccionDemora: 'desde-segundo-anio' | 'desde-primer-anio';
  /** DT 39.ª.4 (pensión máxima desde 2051): tabla como incremento acumulado total o anual literal. */
  readonly maximaDesde2051: 'incremento-acumulado' | 'incremento-anual-literal';
  /**
   * DT 34.ª.1 (jubilación anticipada voluntaria cuya pensión supera el límite, de 2024 a 2033): la
   * pensión no es inferior a la que habría correspondido con las normas vigentes en 2021. `B`
   * (por defecto): se aplican los cuadros de la DT 34.ª.2 sobre la pensión máxima del año y ese suelo
   * se calcula con la pensión máxima de 2021; `A`: el suelo se calcula con la pensión máxima del año
   * actualizada solo con el art. 58.2 (sin el incremento adicional de la DT 39.ª).
   */
  readonly salvaguardaDT34: 'A' | 'B';
  /**
   * Jubilación anticipada involuntaria del Régimen General cuya pensión supera la máxima, con el mínimo
   * de cotización y de anticipación del criterio de gestión de la entidad gestora, de 2024 a 2033:
   * `mas-favorable` (por defecto) aplica los cuadros de la DT 34.ª.2 sobre la pensión máxima si dan más
   * que los arts. 207.2 y 210.4; `solo-art-207`, siempre la regla de la ley. No rige en la voluntaria
   * con subsidio por desempleo (art. 208.3) ni en los autónomos.
   */
  readonly cuadrosVoluntariaEnInvoluntaria: 'mas-favorable' | 'solo-art-207';
  /**
   * Jubilación parcial (art. 215 TRLGSS y art. 12.1 del RD 1131/2002): el límite de la pensión máxima
   * se aplica a la pensión que correspondería a jornada completa y después se reduce por el porcentaje
   * de reducción de jornada (`antes-de-reducir`), o se aplica a la pensión parcial ya reducida
   * (`despues-de-reducir`).
   */
  readonly maximaEnParcial: 'antes-de-reducir' | 'despues-de-reducir';
  /**
   * Jubilación parcial: cuantía mínima que se prorratea con la reducción de jornada. El art. 12.1 del
   * RD 1131/2002 habla de la pensión mínima «para los jubilados mayores de sesenta y cinco años»: con
   * `segun-edad` se usa la mínima de la edad de la persona (menor de 65 años con relevo); con
   * `siempre-mayores-de-65`, la de los mayores de 65 años en todos los casos.
   */
  readonly minimaParcial: 'segun-edad' | 'siempre-mayores-de-65';
  /**
   * Jubilación activa (art. 214.2 TRLGSS): el porcentaje de la escala se aplica al importe de la pensión
   * reconocida, que incluye el complemento por demora del art. 210.2 con el porcentaje adicional
   * (`con-complemento-demora`), o a la pensión sin ese complemento (`sin-complemento-demora`). La norma habla
   * del importe «resultante en el reconocimiento inicial en los términos establecidos en el artículo 210».
   */
  readonly baseActiva: 'con-complemento-demora' | 'sin-complemento-demora';
  /**
   * Autónomos (arts. 322 y 320.2 TRLGSS): los meses en alta exentos de cotizar desde la edad ordinaria no
   * cuentan para el porcentaje por años ni para el periodo mínimo de cotización (`no-cuentan`), o cuentan
   * como cotizados (`cotizados`). En los dos casos dan base para la base reguladora.
   */
  readonly mesesExentosPorcentaje: 'no-cuentan' | 'cotizados';
  /**
   * Autónomos (arts. 210.2, 311 y 318.d TRLGSS): esos mismos meses cuentan como cotizados para el
   * complemento por demora (`cotizados`) o no (`no-cuentan`; sin otro año cotizado tras la edad ordinaria,
   * la pensión es la ordinaria, sin complemento).
   */
  readonly mesesExentosDemora: 'cotizados' | 'no-cuentan';
  /**
   * Autónomos (art. 322, párrafo 2.º, TRLGSS): los meses sin cotizar tras un cese de actividad anteriores a
   * la primera tabla general se integran con la base mínima del régimen de ese mes
   * (`minima-del-regimen`) o no se integran (`sin-integrar`).
   */
  readonly lagunasCeseSinTablaGeneral: 'minima-del-regimen' | 'sin-integrar';
}

export const LECTURAS_POR_DEFECTO: LecturasAbiertas =
  porDefectoDelMotor<LecturasAbiertas>('jubilacion');

/**
 * Escenario económico para los años en que /data no tiene dato (a partir de 2026 y, para el IPC,
 * antes de 2002 si falta la variación de diciembre). Nada de esto está fijo en el motor.
 */
export interface Escenario {
  /** IPC anual (fracción: 0,02 = 2 %) o función del año. */
  readonly ipc: number | ((anio: number) => number);
  /** Si es `true`, el escenario sustituye también a la serie histórica del IPC (modelos teóricos). */
  readonly sustituirHistoricoIPC?: boolean;
}

export type OpcionDemora = 'porcentaje' | 'tanto-alzado' | 'mixta';

export interface OpcionesJubilacion {
  /** Por defecto, `general`. Con `autonomos` se aplican las reglas propias del RETA (`autonomos.ts`). */
  readonly regimen?: Regimen;
  /**
   * Autónomos: último mes (`AAAA-MM`) de cada prestación por cese de actividad ya extinguida. Los meses sin
   * cotizar de los seis siguientes se integran (art. 322, párrafo 2.º, TRLGSS).
   */
  readonly finesCeseActividad?: readonly string[];
  readonly sexo?: Sexo;
  readonly escenario?: Escenario;
  readonly lecturas?: Partial<LecturasAbiertas>;
  /** Usa la opción de 25 años (DT 4.ª.7) si es más favorable. Por defecto, sí. */
  readonly usarOpcion25Anos?: boolean;
  /** Reduce cada base mensual a la base máxima de su mes. Por defecto, sí. */
  readonly topeBases?: boolean;
  /** Actualiza las bases con el IPC (art. 209.1.c-d). Por defecto, sí. */
  readonly actualizarBases?: boolean;
  /** Aplica el límite de pensión máxima (art. 57). Por defecto, sí. */
  readonly aplicarPensionMaxima?: boolean;
  /** Aplica el complemento a mínimos (art. 59). Por defecto, sí. */
  readonly aplicarMinimos?: boolean;
  readonly situacionFamiliar?: 'unipersonal' | 'conyuge-a-cargo' | 'conyuge-no-a-cargo';
  /** Rendimientos anuales que cuentan para el límite de ingresos de los mínimos (sin la pensión). */
  readonly rentasAnuales?: number;
  /** Hijos o hijas (complemento de brecha de género). */
  readonly hijos?: number;
  /** Un hombre que acredita las condiciones del art. 60.1.b). */
  readonly hombreCumpleArt60?: boolean;
  /** Fuerza o impide la integración reforzada de la DT 41.ª; por defecto según sexo. */
  readonly integracionReforzadaLagunas?: boolean;
  /**
   * Qué hacer si una laguna cae en un año intermedio sin base mínima en /data. Con los datos
   * actuales no hay huecos (2020 y 2021 ya constan); la opción se mantiene para series de
   * parámetros con huecos.
   */
  readonly huecoBaseMinima?: 'error' | 'anterior';
  readonly demora?: { readonly opcion: OpcionDemora };
  readonly parcial?: {
    /** Reducción de jornada (25-75). */
    readonly reduccionJornadaPct: number;
    readonly conRelevo: boolean;
    readonly antiguedadEmpresaMeses?: number;
    readonly discapacidad33?: boolean;
    /**
     * La reducción indicada es la del primer año. Con relevo y una anticipación de más de dos años
     * respecto de la edad ordinaria, ese año la reducción debe estar entre el 20 y el 33 % (art.
     * 215.2.c, párrafo 2.º). Sin este indicador se exige el margen general (25 a 75 %).
     */
    readonly tramoPrimerAnio?: boolean;
  };
  /** Jubilación activa (art. 214 TRLGSS; Fase RS3). */
  readonly activa?: {
    /** Meses ininterrumpidos que lleva en jubilación activa (cada 12 suman cinco puntos al porcentaje). */
    readonly mesesEnActiva?: number;
    /**
     * Trabajo por cuenta propia con un trabajador por cuenta ajena indefinido (art. 214.3): el porcentaje
     * es el 75 % si la demora es de uno a tres años.
     */
    readonly autonomoConTrabajador?: boolean;
  };
  /** Jubilación flexible (RD 416/2026, arts. 3 y 4; Fase RS3). */
  readonly flexible?: {
    /** Trabajo por cuenta propia (si no, por cuenta ajena a tiempo parcial). */
    readonly cuentaPropia: boolean;
    /** Jornada de la persona pensionista en % de la de una persona a tiempo completo comparable (cuenta ajena). */
    readonly jornadaPct?: number;
    /** Meses desde el hecho causante hasta el inicio de la actividad compatible (cero: el mismo mes). */
    readonly mesesHastaInicio?: number;
    /** En cuenta propia: estuvo de alta como trabajador por cuenta propia en los tres años anteriores al hecho causante. */
    readonly altaCuentaPropiaTresAnios?: boolean;
  };
  /** Meses de demanda de empleo inmediatamente anteriores a la solicitud (involuntaria). */
  readonly mesesDemandanteEmpleo?: number;
  /** Cese por una de las causas tasadas del art. 207.1.d) (involuntaria). */
  readonly ceseCausaTasada?: boolean;
  /**
   * Calcula los importes aunque no se cumplan los requisitos (para simular «¿qué pasaría si…?»):
   * el resultado conserva `cumpleRequisitos: false` y `estado: 'no-causa-derecho'` es sustituido
   * por el estado calculado. Por defecto, no.
   */
  readonly calcularAunqueNoCumpla?: boolean;
  /** Meses con subsidio por desempleo del art. 274 al acogerse a la voluntaria (art. 208.3). */
  readonly mesesSubsidioDesempleo?: number;
}

export type EstadoPension = 'contributiva' | 'minima' | 'maxima' | 'no-causa-derecho';

/**
 * Bases de la ventana de cálculo de la regla que da la base reguladora aplicada (solo lectura): mes a
 * mes, base nominal, factor de actualización, base actualizada y si cuenta entre las usadas. La suma
 * de las usadas es `sumaBases` y `sumaBases / divisor` es `baseReguladora` (docs/MOTOR_JUBILACION.md).
 */
export interface BasesPeriodoCalculo {
  /** Regla que resulta más favorable y se aplica. */
  readonly regla: 'general' | 'opcion-25-anos';
  readonly ventana: number;
  readonly nBases: number;
  readonly divisor: number;
  /** Meses más recientes que entran por su valor nominal. */
  readonly mesesNominales: number;
  readonly sumaBases: number;
  readonly baseReguladora: number;
  /** Del mes más antiguo al más reciente. */
  readonly meses: readonly MesVentana[];
}

export interface ResultadoJubilacion {
  readonly modalidad: Modalidad;
  readonly fechaJubilacion: string;
  /** Año cuya normativa se aplica (el del hecho causante). */
  readonly anioNormativa: number;
  readonly cumpleRequisitos: boolean;
  readonly requisitos: readonly Requisito[];
  readonly estado: EstadoPension;
  /** Importe de cada una de las 14 pagas (pensión + complementos mensuales), euros nominales. */
  readonly pensionMensual: number;
  readonly pensionAnual: number;
  readonly pagas: number;
  /** Edad al hecho causante, en meses cumplidos. */
  readonly edadMeses: number;
  readonly mesesCotizados: number;
  readonly baseReguladora: number;
  /** Bases mes a mes de la ventana de la regla aplicada (para explicar y representar el cálculo). */
  readonly basesPeriodo: BasesPeriodoCalculo;
  /** Porcentaje total aplicado a la base reguladora (sin coeficientes reductores). */
  readonly porcentaje: number;
  /** Complemento de demora a tanto alzado (pago único), si se elige. */
  readonly pagoUnicoDemora: number;
  /** Cantidad anual de demora por el porcentaje que excede el límite (art. 210.2.a, párr. 4.º). */
  readonly cantidadAnualDemora: number;
  readonly pasos: readonly Paso[];
  readonly avisos: readonly string[];
}
