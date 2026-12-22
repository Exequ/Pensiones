/**
 * Presentador: resultado del motor → modelo de vista con las cifras ya formateadas (es-ES).
 *
 * No calcula nada de la pensión: lee los pasos y los requisitos que devuelve la fachada y los
 * formatea con `src/engine/formato.ts`. Las cifras de reglas (divisor, meses nominales, tramos de
 * lagunas) se leen de /data mediante la referencia que cada paso del motor ya trae.
 */
import { AVISO_PAGAS_EXTRAORDINARIAS } from '../../engine/comun/periodo-minimo';
import type { ResultadoOk } from '../../engine/fachada';
import {
  formatearDuracion,
  formatearEuros,
  formatearNumero,
  formatearPorcentaje,
} from '../../engine/formato';
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import type { OpcionDemora, Regimen } from '../../engine/jubilacion/tipos';
import type { BasesPeriodoCalculo, Paso, Requisito } from '../../engine/jubilacion/tipos';
import { nombreModalidad } from './modalidad';
import type { Sexo } from './tipos';

export type EstadoVista = 'contributiva' | 'minima' | 'maxima' | 'no-causa-derecho';

export interface Cifra {
  readonly etiqueta: string;
  readonly valor: string;
  readonly detalle?: string;
}

export interface RequisitoVista {
  readonly descripcion: string;
  readonly acreditado: string;
  readonly exigido: string;
  readonly cumple: boolean;
  readonly articulo: string;
  /** Lo acreditado y lo exigido en la misma unidad, para dibujarlos; ausente si no se pueden comparar. */
  readonly barra?: BarraRequisito;
}

export interface BarraRequisito {
  readonly valor: number;
  readonly exigido: number;
}

/**
 * Barra de un requisito: solo si es una cantidad y se cumple justo cuando lo acreditado llega a lo
 * exigido. Quedan fuera los de sí o no y los que fijan un máximo («menor de…», «anticipación máxima»).
 */
export function barraDeRequisito(q: Requisito): Pick<RequisitoVista, 'barra'> {
  const comparable =
    q.unidad !== 'indicador' && q.exigido > 0 && q.valor >= 0 && q.cumple === q.valor >= q.exigido;
  return comparable ? { barra: { valor: q.valor, exigido: q.exigido } } : {};
}

export interface PasoVista {
  readonly id: string;
  readonly titulo: string;
  /** Párrafos de explicación con las cifras reales del motor. */
  readonly parrafos: readonly string[];
  readonly articulo: string;
}

/** Una fila del reparto entre los beneficiarios del mismo causante (viudedad y orfandad). */
export interface FilaReparto {
  readonly beneficiario: string;
  /** Porcentaje de la base reguladora que queda tras los límites, o «—» si no hay derecho. */
  readonly porcentaje: string;
  readonly pension: string;
  readonly nota: string;
}

export interface RepartoVista {
  readonly titulo: string;
  readonly intro: string;
  readonly filas: readonly FilaReparto[];
}

export interface ModeloResultado {
  readonly cumpleRequisitos: boolean;
  readonly estado: EstadoVista;
  readonly textoEstado: string;
  readonly cifras: readonly Cifra[];
  readonly requisitos: readonly RequisitoVista[];
  readonly pasos: readonly PasoVista[];
  readonly avisos: readonly string[];
  /** Aviso junto al estado cuando falta periodo mínimo de cotización (fase RA5). */
  readonly avisoPeriodo?: string;
  /** Año de la normativa aplicada (el de la jubilación o el del hecho causante). */
  readonly anioNormativa: string;
  /** «de la jubilación», «del hecho causante»: a qué fecha se refiere el año de la normativa. */
  readonly momentoNormativa: string;
  /** Título de la tabla de requisitos. */
  readonly tituloRequisitos: string;
  /** Reparto entre los beneficiarios del mismo causante (solo viudedad y orfandad). */
  readonly reparto?: RepartoVista;
}

/** Lectura de un dato numérico de /data por su referencia `parametros/fichero.json#id`. */
export type LeerReferencia = (referencia: string) => number | undefined;

export interface ContextoPresentacion {
  readonly sexo: Sexo;
  readonly aplicarMinimos: boolean;
  readonly aplicarPensionMaxima: boolean;
  readonly leerReferencia: LeerReferencia;
  /** Valor actual de la lectura `jubilacion.actualizacionFactorMinimo`. */
  readonly factorMinimo: string;
  /** Modalidad de jubilación (Fase RS); sin ella, la ordinaria (el resultado no cambia). */
  readonly modalidad?: ModalidadSimulada;
  /** Forma de cobrar el complemento por demora (Fase RS2); sin ella, el porcentaje adicional. */
  readonly demoraOpcion?: OpcionDemora;
  /** Régimen (Fase RS4); sin él, el general (el resultado no cambia). */
  readonly regimen?: Regimen;
}

/**
 * Saca de los avisos del motor el del periodo mínimo (pagas extraordinarias; fase RA5), que se muestra
 * junto al estado del resultado y no al final de la página con los demás.
 */
export function separarAvisoPeriodo(
  avisos: readonly string[],
): Pick<ModeloResultado, 'avisos' | 'avisoPeriodo'> {
  if (!avisos.includes(AVISO_PAGAS_EXTRAORDINARIAS)) return { avisos };
  return {
    avisos: avisos.filter((a) => a !== AVISO_PAGAS_EXTRAORDINARIAS),
    avisoPeriodo: AVISO_PAGAS_EXTRAORDINARIAS,
  };
}

const TEXTO_ESTADO: Record<EstadoVista, string> = {
  contributiva: 'Pensión contributiva calculada con la base reguladora y el porcentaje.',
  minima:
    'La pensión contributiva queda por debajo de la mínima: se añade el complemento a mínimos.',
  maxima: 'La pensión calculada supera el límite máximo: se aplica el límite.',
  'no-causa-derecho': 'Con estos datos no se cumplen los requisitos de la jubilación ordinaria.',
};

const euros = (v: number): string => formatearEuros(v, { decimales: 2 });
const eurosMes = (v: number): string => `${euros(v)} al mes`;

function paso(pasos: readonly Paso[], id: string): Paso | undefined {
  return pasos.find((p) => p.id === id);
}

function numeroDe(p: Paso | undefined): number | undefined {
  return typeof p?.valor === 'number' ? p.valor : undefined;
}

/** `«302 bases de 304 meses ÷ 352.33»` → sus tres números. Formato fijado por un test. */
export function leerPeriodoCalculo(
  p: Paso | undefined,
):
  | { nBases: number; ventana: number; divisor: number; mesesConBase?: number; lagunas?: number }
  | undefined {
  if (typeof p?.valor !== 'string') return undefined;
  const m = /^(\d+) bases de (\d+) meses ÷ ([\d.]+)$/.exec(p.valor);
  if (!m) return undefined;
  const base = { nBases: Number(m[1]), ventana: Number(m[2]), divisor: Number(m[3]) };
  const d = /^(\d+) meses con base y (\d+) lagunas/.exec(p.detalle ?? '');
  return d ? { ...base, mesesConBase: Number(d[1]), lagunas: Number(d[2]) } : base;
}

/** `«300 meses ÷ 350»` (detalle de la opción de 25 años). */
export function leerOpcion25(
  p: Paso | undefined,
): { ventana: number; divisor: number } | undefined {
  const m = /^(\d+) meses ÷ ([\d.]+)$/.exec(p?.detalle ?? '');
  return m ? { ventana: Number(m[1]), divisor: Number(m[2]) } : undefined;
}

function valorRequisito(r: Requisito, valor: number): string {
  return r.unidad.startsWith('meses')
    ? formatearDuracion(Math.max(0, Math.round(valor)))
    : formatearNumero(valor);
}

function pasoCarrera(pasos: readonly Paso[], mesesCotizados: number): PasoVista {
  const p = paso(pasos, 'meses-cotizados');
  const exentos = paso(pasos, 'autonomos-meses-exentos');
  const nExentos = numeroDe(exentos);
  return {
    id: 'carrera',
    titulo: 'Tiempo cotizado',
    parrafos: [
      `Hasta la fecha de jubilación se cuentan ${formatearDuracion(mesesCotizados)} de cotización. Cada mes con base cuenta como un mes cotizado; los meses sin cotizar no suman.`,
      ...(exentos && nExentos !== undefined
        ? [
            `Desde la edad ordinaria hay ${formatearDuracion(nExentos)} en alta sin obligación de cotizar por jubilación. ${exentos.detalle ?? ''}`.trim(),
          ]
        : []),
    ],
    articulo: `${p?.articulo ?? 'art. 205.1 TRLGSS'}${exentos ? `; ${exentos.articulo}` : ''}`,
  };
}

function pasoPeriodo(pasos: readonly Paso[]): PasoVista {
  const general = leerPeriodoCalculo(paso(pasos, 'periodo-calculo'));
  const brGeneral = numeroDe(paso(pasos, 'base-reguladora-general'));
  const pOp25 = paso(pasos, 'base-reguladora-opcion-25');
  const op25 = leerOpcion25(pOp25);
  const brOp25 = numeroDe(pOp25);
  const elegida = paso(pasos, 'base-reguladora');
  const eligeOp25 = (elegida?.detalle ?? '').includes('25 años');
  const parrafos: string[] = [];
  if (general) {
    parrafos.push(
      `Regla general: se toman las ${formatearNumero(general.nBases)} bases de mayor importe de los últimos ${formatearNumero(general.ventana)} meses (se descartan ${formatearNumero(general.ventana - general.nBases)}) y se dividen entre ${formatearNumero(general.divisor)}.${brGeneral === undefined ? '' : ` Resultado: ${eurosMes(brGeneral)}.`}`,
    );
  }
  if (op25 && brOp25 !== undefined) {
    parrafos.push(
      `Opción de 25 años: se toman todas las bases de los últimos ${formatearNumero(op25.ventana)} meses y se dividen entre ${formatearNumero(op25.divisor)}. Resultado: ${eurosMes(brOp25)}.`,
    );
  }
  const base = numeroDe(elegida);
  if (base !== undefined) {
    parrafos.push(
      op25
        ? `Se aplica ${eligeOp25 ? 'la opción de 25 años' : 'la regla general'}, que da la base reguladora más alta: ${eurosMes(base)}.`
        : `Solo existe la regla general para este año: ${eurosMes(base)}.`,
    );
  }
  return {
    id: 'periodo',
    titulo: 'Periodo de cálculo y base reguladora',
    parrafos,
    articulo: 'art. 209.1 y DT 4.ª.7 TRLGSS',
  };
}

function pasoActualizacion(pasos: readonly Paso[], ctx: ContextoPresentacion): PasoVista {
  const refs = paso(pasos, 'periodo-calculo')?.parametros ?? [];
  const nominales = refs.find((r) => /actualizacion-bases\.json#\d{4}-meses-nominales$/.test(r));
  const indice = nominales?.replace('meses-nominales', 'mes-indice-referencia');
  const nNominales = nominales ? ctx.leerReferencia(nominales) : undefined;
  const nIndice = indice ? ctx.leerReferencia(indice) : undefined;
  const parrafos: string[] = [];
  if (nNominales !== undefined && nIndice !== undefined) {
    parrafos.push(
      `Los ${formatearNumero(nNominales)} meses más recientes entran por su valor nominal. Las bases anteriores se actualizan con el IPC: cada una se multiplica por el cociente entre el índice del mes ${formatearNumero(nIndice)} anterior al previo a la jubilación y el índice del mes de esa base.`,
    );
  } else {
    parrafos.push(
      'Las bases anteriores a los meses más recientes se actualizan con el IPC hasta el mes de referencia que fija la norma.',
    );
  }
  if (ctx.factorMinimo === 'suelo-1') {
    parrafos.push(
      'El factor de actualización de cada base no baja de uno (la norma admite otra interpretación).',
    );
  }
  return {
    id: 'actualizacion',
    titulo: 'Actualización por IPC',
    parrafos,
    articulo: 'art. 209.1 TRLGSS',
  };
}

function pasoLagunas(pasos: readonly Paso[], ctx: ContextoPresentacion): PasoVista {
  const pp = paso(pasos, 'periodo-calculo');
  const general = leerPeriodoCalculo(pp);
  const parrafos: string[] = [];
  if (general?.lagunas === undefined || general.lagunas === 0) {
    parrafos.push(
      'Todos los meses de la ventana de la regla general tienen base: no hay lagunas que integrar.',
    );
  } else {
    const tramo1 = (pp?.parametros ?? []).find((r) =>
      /lagunas-integracion\.json#\d{4}-tramo1-meses$/.test(r),
    );
    const n1 = tramo1 ? ctx.leerReferencia(tramo1) : undefined;
    const p1 = tramo1
      ? ctx.leerReferencia(tramo1.replace('tramo1-meses', 'tramo1-pct-base-minima'))
      : undefined;
    const p2 = tramo1
      ? ctx.leerReferencia(tramo1.replace('tramo1-meses', 'tramo2-pct-base-minima'))
      : undefined;
    parrafos.push(
      `En la ventana de la regla general hay ${formatearNumero(general.lagunas)} meses sin base (lagunas), que se integran con la base mínima de cotización.${
        n1 !== undefined && p1 !== undefined && p2 !== undefined
          ? ` Los primeros ${formatearNumero(n1)} meses con laguna, contados desde la jubilación hacia atrás, al ${formatearPorcentaje(p1 / 100, { decimales: 0 })} de la base mínima y el resto al ${formatearPorcentaje(p2 / 100, { decimales: 0 })}.`
          : ''
      }`,
    );
    if (ctx.sexo === 'mujer') {
      parrafos.push(
        'Para las mujeres, la regla general aplica la integración de lagunas reforzada de la DT 41.ª cuando rige en el año de jubilación.',
      );
    }
  }
  return {
    id: 'lagunas',
    titulo: 'Lagunas de cotización',
    parrafos,
    articulo: 'art. 209.1.b) y DT 41.ª TRLGSS',
  };
}

/** Autónomos: los meses sin cotizar entran con base cero, salvo los siguientes a un cese de actividad. */
function pasoLagunasAutonomos(pasos: readonly Paso[], bases: BasesPeriodoCalculo): PasoVista {
  const lagunas = leerPeriodoCalculo(paso(pasos, 'periodo-calculo'))?.lagunas ?? 0;
  const integradas = bases.meses.filter((m) => m.tipo === 'laguna-integrada').length;
  const parrafos =
    lagunas === 0
      ? ['Todos los meses de la ventana de la regla general tienen base: no hay lagunas.']
      : [
          `En la ventana de la regla general hay ${formatearNumero(lagunas)} meses sin base (lagunas). En el régimen de autónomos no se rellenan con la base mínima: entran con base cero.`,
        ];
  if (integradas > 0) {
    parrafos.push(
      `La excepción son los ${formatearNumero(integradas)} meses siguientes al fin de la prestación por cese de actividad, que entran con la base mínima de la tabla general de autónomos.`,
    );
  }
  return {
    id: 'lagunas',
    titulo: 'Lagunas de cotización',
    parrafos,
    articulo: 'arts. 318.d) y 322 TRLGSS',
  };
}

function pasoPorcentaje(pasos: readonly Paso[], mesesCotizados: number): PasoVista {
  const pct = numeroDe(paso(pasos, 'porcentaje'));
  return {
    id: 'porcentaje',
    titulo: 'Porcentaje por años cotizados',
    parrafos: [
      pct === undefined
        ? 'No se ha podido leer el porcentaje.'
        : `Con ${formatearDuracion(mesesCotizados)} cotizados corresponde el ${formatearPorcentaje(pct / 100, { decimales: 2 })} de la base reguladora.`,
    ],
    articulo: 'art. 210.1 y DT 9.ª TRLGSS',
  };
}

/** Pasos propios de la anticipada y de la demora (Fase RS), con las cifras del motor. */
function pasosDeModalidad(
  pasos: readonly Paso[],
  modalidad: ModalidadSimulada,
  pagoUnico: number,
): PasoVista[] {
  if (modalidad === 'anticipada-involuntaria' || modalidad === 'anticipada-voluntaria') {
    const reglaLey = paso(pasos, 'involuntaria-regla-ley');
    const conCuadros = paso(pasos, 'cuadros-voluntaria-en-involuntaria');
    const coefLey = paso(pasos, 'coeficiente-reductor');
    const coefCuadros = paso(pasos, 'coeficiente-sobre-limite');
    if (
      typeof reglaLey?.valor === 'number' &&
      typeof conCuadros?.valor === 'number' &&
      typeof coefLey?.valor === 'number' &&
      typeof coefCuadros?.valor === 'number'
    ) {
      const pct = (v: number) => formatearPorcentaje(v / 100, { decimales: 2 });
      return [
        {
          id: 'coeficiente',
          titulo: 'Coeficiente reductor por anticipación',
          parrafos: [
            `${coefLey.detalle ?? ''} Con el coeficiente de la jubilación por causa no imputable, ${pct(coefLey.valor)}, la pensión sería ${eurosMes(reglaLey.valor)}.`.trim(),
            `Con el de la voluntaria, ${pct(coefCuadros.valor)} sobre la pensión máxima, es ${eurosMes(conCuadros.valor)}. Se aplica la mayor.`,
          ],
          articulo: `arts. 207.2 y 210.4 TRLGSS; ${conCuadros.articulo}`,
        },
      ];
    }
    const coef = coefLey ?? coefCuadros;
    const salvaguarda = paso(pasos, 'salvaguarda-dt34');
    const tope = paso(pasos, 'tope-trimestres');
    const vistas: PasoVista[] = [];
    if (coef && typeof coef.valor === 'number') {
      const sobreLimite = coef.id === 'coeficiente-sobre-limite';
      vistas.push({
        id: 'coeficiente',
        titulo: 'Coeficiente reductor por anticipación',
        parrafos: [
          `${coef.detalle ?? ''} ${
            sobreLimite
              ? `Reducción sobre el límite de la pensión: ${formatearPorcentaje(coef.valor / 100, { decimales: 2 })}.`
              : `Reducción de la pensión: ${formatearPorcentaje(coef.valor / 100, { decimales: 2 })}.`
          }`.trim(),
        ],
        articulo: coef.articulo,
      });
    }
    if (salvaguarda && typeof salvaguarda.valor === 'number') {
      vistas.push({
        id: 'salvaguarda',
        titulo: 'Salvaguarda de la disposición transitoria trigésima cuarta',
        parrafos: [
          `La pensión no es inferior a la que correspondería con las normas de 2021: ${eurosMes(salvaguarda.valor)}. ${salvaguarda.detalle ?? ''}`.trim(),
        ],
        articulo: salvaguarda.articulo,
      });
    }
    if (tope && typeof tope.valor === 'number') {
      vistas.push({
        id: 'tope-trimestres',
        titulo: 'Tope de la pensión reducido por trimestre',
        parrafos: [
          `El límite de la pensión máxima se reduce por cada trimestre o fracción de adelanto: ${eurosMes(tope.valor)}. ${tope.detalle ?? ''}`.trim(),
        ],
        articulo: tope.articulo,
      });
    }
    return vistas;
  }
  if (modalidad === 'demorada') {
    const tiempo = paso(pasos, 'demora-tiempo');
    const adicional = paso(pasos, 'demora-porcentaje-adicional');
    const anual = paso(pasos, 'demora-cantidad-anual');
    const parrafos: string[] = [];
    if (tiempo && typeof tiempo.valor === 'number') {
      parrafos.push(
        `Desde la edad ordinaria se cuentan ${formatearDuracion(tiempo.valor)} de demora. ${tiempo.detalle ?? ''}`.trim(),
      );
    }
    if (adicional && typeof adicional.valor === 'number') {
      parrafos.push(
        `Porcentaje adicional sobre la base reguladora: ${formatearPorcentaje(adicional.valor / 100, { decimales: 2 })}.`,
      );
    }
    if (anual && typeof anual.valor === 'number') {
      parrafos.push(
        `La parte del porcentaje adicional que no cabe bajo el límite de la pensión máxima se abona como cantidad anual: ${euros(anual.valor)}. ${anual.detalle ?? ''}`.trim(),
      );
    }
    const unico = paso(pasos, 'demora-pago-unico');
    const mixta = paso(pasos, 'demora-mixta');
    if (unico && typeof unico.valor === 'number') {
      parrafos.push(
        `Cantidad a tanto alzado por la demora, que se cobra una sola vez: ${euros(unico.valor)}. La pensión no lleva porcentaje adicional.`,
      );
    }
    if (mixta && typeof mixta.valor === 'number') {
      parrafos.push(
        `Porcentaje adicional de la parte que se cobra como porcentaje: ${formatearPorcentaje(mixta.valor / 100, { decimales: 2 })}. El resto de la demora se cobra como cantidad a tanto alzado, ${euros(pagoUnico)}.`,
      );
    }
    const articulo =
      unico?.articulo ?? mixta?.articulo ?? adicional?.articulo ?? 'art. 210.2 TRLGSS';
    return parrafos.length === 0
      ? []
      : [
          {
            id: 'demora',
            titulo: unico || mixta ? 'Complemento por demora' : 'Porcentaje adicional por demora',
            parrafos,
            articulo,
          },
        ];
  }
  if (modalidad === 'parcial') {
    const completa = paso(pasos, 'parcial-pension-jornada-completa');
    const reducida = paso(pasos, 'parcial-reduccion');
    const parrafos: string[] = [];
    if (completa && typeof completa.valor === 'number') {
      parrafos.push(
        `Pensión que correspondería a jornada completa, sin coeficiente reductor por edad: ${eurosMes(completa.valor)}.`,
      );
    }
    if (reducida && typeof reducida.valor === 'number') {
      parrafos.push(
        `La pensión parcial es la parte de esa pensión que corresponde a la reducción de jornada: ${eurosMes(reducida.valor)}.`,
      );
    }
    return parrafos.length === 0
      ? []
      : [
          {
            id: 'parcial',
            titulo: 'Pensión de la jubilación parcial',
            parrafos,
            articulo: reducida?.articulo ?? 'art. 215 TRLGSS',
          },
        ];
  }
  if (modalidad === 'activa') {
    const anios = paso(pasos, 'activa-demora-anios');
    const base = paso(pasos, 'activa-pension-base');
    const porcentaje = paso(pasos, 'activa-porcentaje');
    const parrafos: string[] = [];
    if (anios && typeof anios.valor === 'number') {
      parrafos.push(`Años completos de demora desde la edad ordinaria: ${String(anios.valor)}.`);
    }
    if (base && typeof base.valor === 'number') {
      parrafos.push(`Pensión reconocida de la que se parte, sin mínimos: ${eurosMes(base.valor)}.`);
    }
    if (porcentaje && typeof porcentaje.valor === 'number') {
      parrafos.push(
        `Se cobra el ${formatearNumero(porcentaje.valor)} % de esa pensión mientras se trabaja. ${porcentaje.detalle ?? ''}`.trim(),
      );
    }
    return parrafos.length === 0
      ? []
      : [
          {
            id: 'activa',
            titulo: 'Pensión de la jubilación activa',
            parrafos,
            articulo: porcentaje?.articulo ?? 'art. 214 TRLGSS',
          },
        ];
  }
  if (modalidad === 'flexible') {
    const base = paso(pasos, 'flexible-pension-base');
    const reduccion = paso(pasos, 'flexible-reduccion');
    const cuentaPropia = paso(pasos, 'flexible-porcentaje');
    const incremento = paso(pasos, 'flexible-incremento');
    const parrafos: string[] = [];
    if (base && typeof base.valor === 'number') {
      parrafos.push(
        `Pensión que se percibía antes de la jubilación flexible, sin mínimos: ${eurosMes(base.valor)}.`,
      );
    }
    if (reduccion && typeof reduccion.valor === 'number') {
      parrafos.push(
        `La pensión se reduce en proporción inversa a la jornada: se mantiene el ${formatearNumero(reduccion.valor)} %.`,
      );
    }
    if (cuentaPropia && typeof cuentaPropia.valor === 'number') {
      parrafos.push(
        `Con actividad por cuenta propia se percibe el ${formatearNumero(cuentaPropia.valor)} % de la pensión.`,
      );
    }
    if (incremento && typeof incremento.valor === 'number') {
      parrafos.push(
        `Se añade un ${formatearNumero(incremento.valor)} % de la pensión que se percibía antes. ${incremento.detalle ?? ''}`.trim(),
      );
    }
    return parrafos.length === 0
      ? []
      : [
          {
            id: 'flexible',
            titulo: 'Pensión de la jubilación flexible',
            parrafos,
            articulo: (incremento ?? reduccion ?? cuentaPropia)?.articulo ?? 'art. 213 TRLGSS',
          },
        ];
  }
  return [];
}

function pasoLimites(
  pasos: readonly Paso[],
  ctx: ContextoPresentacion,
  estado: EstadoVista,
): PasoVista {
  const parrafos: string[] = [];
  const maximo = paso(pasos, 'limite-maximo');
  const minimos = paso(pasos, 'complemento-minimos');
  const brecha = paso(pasos, 'complemento-brecha');
  const sobreLimite = paso(pasos, 'coeficiente-sobre-limite');
  if (paso(pasos, 'cuadros-voluntaria-en-involuntaria')) {
    parrafos.push(
      'La pensión calculada supera el límite máximo: el coeficiente reductor de la jubilación voluntaria se aplica sobre ese límite.',
    );
  } else if (sobreLimite) {
    parrafos.push(
      'La pensión calculada supera el límite máximo: en la jubilación anticipada voluntaria el coeficiente reductor se aplica sobre ese límite.',
    );
  } else if (maximo && typeof maximo.valor === 'number') {
    parrafos.push(
      `La pensión calculada supera el límite máximo de ${eurosMes(maximo.valor)}: se aplica ese límite.`,
    );
  } else if (!ctx.aplicarPensionMaxima) {
    parrafos.push('No se ha aplicado el límite de pensión máxima (opción desactivada).');
  } else {
    parrafos.push('La pensión calculada no supera el límite de pensión máxima.');
  }
  if (minimos && typeof minimos.valor === 'number') {
    parrafos.push(
      `La pensión contributiva queda por debajo de la cuantía mínima: se añade un complemento a mínimos de ${eurosMes(minimos.valor)}.`,
    );
  } else if (!ctx.aplicarMinimos) {
    parrafos.push('No se ha aplicado el complemento a mínimos (opción desactivada).');
  } else if (estado !== 'maxima') {
    parrafos.push(
      'La pensión contributiva alcanza la cuantía mínima: no hay complemento a mínimos.',
    );
  }
  if (brecha && typeof brecha.valor === 'number') {
    parrafos.push(
      `Se suma el complemento por hijos, ${eurosMes(brecha.valor)}, que no cuenta para el límite máximo.`,
    );
  }
  return {
    id: 'limites',
    titulo: 'Límites y complementos',
    parrafos,
    articulo: 'arts. 57 y 59 TRLGSS',
  };
}

/** Modelo de vista del resultado de la jubilación ordinaria. */
export function presentarResultado(
  r: ResultadoOk<'jubilacion'>,
  ctx: ContextoPresentacion,
): ModeloResultado {
  const d = r.detalle;
  const mod = ctx.modalidad ?? 'ordinaria';
  const prestacion = r.prestaciones[0];
  const pasos = prestacion?.pasos ?? d.pasos;
  const estado = d.estado;
  const cumple = d.cumpleRequisitos;
  const edadLegal = numeroDe(paso(pasos, 'edad-legal'));
  const cifras: Cifra[] = [];
  if (cumple) {
    cifras.push(
      { etiqueta: 'Pensión mensual bruta (por paga)', valor: euros(d.pensionMensual) },
      {
        etiqueta: 'Pensión anual bruta',
        valor: euros(d.pensionAnual),
        detalle: `${formatearNumero(d.pagas)} pagas`,
      },
    );
  }
  cifras.push(
    { etiqueta: 'Base reguladora', valor: eurosMes(d.baseReguladora) },
    {
      etiqueta:
        mod === 'demorada' && ctx.demoraOpcion !== 'tanto-alzado'
          ? 'Porcentaje aplicable (con el porcentaje adicional)'
          : 'Porcentaje aplicable',
      valor: formatearPorcentaje(d.porcentaje / 100, { decimales: 2 }),
    },
    { etiqueta: 'Tiempo cotizado', valor: formatearDuracion(d.mesesCotizados) },
    {
      etiqueta: 'Edad ordinaria de jubilación',
      valor: edadLegal === undefined ? '—' : formatearDuracion(edadLegal),
    },
    { etiqueta: 'Edad en la fecha de jubilación', valor: formatearDuracion(d.edadMeses) },
  );
  const pasosVista: PasoVista[] = [
    pasoCarrera(pasos, d.mesesCotizados),
    pasoPeriodo(pasos),
    pasoActualizacion(pasos, ctx),
    ctx.regimen === 'autonomos'
      ? pasoLagunasAutonomos(pasos, d.basesPeriodo)
      : pasoLagunas(pasos, ctx),
    pasoPorcentaje(pasos, d.mesesCotizados),
    ...pasosDeModalidad(pasos, mod, d.pagoUnicoDemora),
  ];
  if (cumple) {
    pasosVista.push(pasoLimites(pasos, ctx, estado), {
      id: 'resultado',
      titulo: 'Pensión inicial',
      parrafos: [
        `${eurosMes(d.pensionMensual)} en cada una de las ${formatearNumero(d.pagas)} pagas, es decir, ${euros(d.pensionAnual)} al año, en euros del año de la jubilación.`,
      ],
      articulo: 'art. 210 TRLGSS',
    });
  }
  return {
    cumpleRequisitos: cumple,
    estado,
    textoEstado:
      mod !== 'ordinaria' && estado === 'no-causa-derecho'
        ? `Con estos datos no se cumplen los requisitos de ${nombreModalidad(mod)}.`
        : TEXTO_ESTADO[estado],
    cifras,
    requisitos: (prestacion?.requisitos ?? d.requisitos).map((q) => ({
      descripcion: q.descripcion,
      acreditado: valorRequisito(q, q.valor),
      exigido: valorRequisito(q, q.exigido),
      cumple: q.cumple,
      articulo: q.articulo,
      ...barraDeRequisito(q),
    })),
    pasos: pasosVista,
    avisos: r.avisos,
    anioNormativa: String(r.anioNormativa),
    momentoNormativa: 'de la jubilación',
    tituloRequisitos: `Requisitos de ${nombreModalidad(mod)}`,
  };
}
