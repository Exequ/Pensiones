/**
 * Presentador de las modalidades de jubilación distintas de la ordinaria (Fase RS): resultado y
 * comparación del motor → modelo de vista con las cifras ya formateadas (es-ES).
 *
 * No calcula ninguna pensión ni ninguna diferencia: formatea lo que devuelven el motor y
 * `compararModalidad` (`src/engine/comparar-modalidad.ts`). Los textos no llevan cifras: toda cifra
 * que se ve sale del motor y de /data.
 */
import type {
  ComparativaModalidad,
  EfectoTope,
  ModalidadSimulada,
  ResultadoOpcionDemora,
} from '../../engine/comparar-modalidad';
import type { ResultadoComparativa } from '../../engine/comparar-modalidad';
import type { OpcionDemora } from '../../engine/jubilacion/tipos';
import type { ResultadoOk } from '../../engine/fachada';
import {
  formatearDuracion,
  formatearEuros,
  formatearNumero,
  formatearPorcentaje,
} from '../../engine/formato';
import type { DosLecturasDT34 } from '../../engine/jubilacion/salvaguarda-dt34';
import type { Paso, Requisito } from '../../engine/jubilacion/tipos';
import { traducirError } from './errores';
import { nombreModalidad } from './modalidad';
import { FRASE_DT34 } from './presentador';
import { MESES } from './textos';
import { TEXTOS_MODALIDAD } from './textos-modalidad';

export type ModalidadConModelo = Exclude<ModalidadSimulada, 'ordinaria'>;
type ModalidadConCurva = Exclude<ModalidadConModelo, 'parcial' | 'activa' | 'flexible'>;

const euros = (v: number): string => formatearEuros(v, { decimales: 2 });
const eurosMes = (v: number): string => `${euros(v)} al mes`;
const pct = (v: number): string => formatearPorcentaje(v / 100, { decimales: 2 });
const dur = (meses: number): string => formatearDuracion(Math.max(0, Math.round(meses)));

/** «marzo de 2028» a partir de `AAAA-MM-DD`. */
export function mesYAnio(fecha: string): string {
  const [anio = '', mes = ''] = fecha.split('-');
  return `${MESES[Number(mes) - 1] ?? mes} de ${anio}`;
}

export interface CifraModalidad {
  readonly etiqueta: string;
  readonly valor: string;
  readonly detalle?: string;
}

/** Fila de la tabla de efecto (una jubilación, con su cambio frente a la ordinaria). */
export interface FilaEfecto {
  readonly concepto: string;
  readonly fecha: string;
  readonly edad: string;
  readonly pension: number;
  /** Euros al mes frente a la ordinaria; `null` en la propia ordinaria. */
  readonly cambioEuros: number | null;
  /** Fracción frente a la ordinaria (0,05 = 5 %); `null` en la ordinaria. */
  readonly cambioRelativo: number | null;
}

/** Fila de la tabla (y punto del gráfico) de la pensión según la edad de jubilación. */
export interface FilaCurva {
  readonly edad: string;
  readonly fecha: string;
  readonly modalidad: string;
  readonly pension: number;
  readonly cambioRelativo: number | null;
}

export interface PuntoGrafico {
  /** Edad en años (con decimales). */
  readonly anios: number;
  readonly pension: number;
  readonly elegido: boolean;
  readonly ordinaria: boolean;
}

/** Fila de la tabla de las formas de cobrar el complemento por demora (texto ya formateado). */
export interface FilaOpcionDemora {
  readonly forma: string;
  readonly pension: string;
  readonly porcentaje: string;
  readonly pagoUnico: string;
  readonly cantidadAnual: string;
}

export interface ModeloModalidad {
  readonly modalidad: ModalidadConModelo;
  readonly titulo: string;
  /** Una frase: qué muestra el bloque. */
  readonly frase: string;
  /** Requisitos que no se cumplen, cada uno con su porqué y su norma. */
  readonly incumplidos: readonly string[];
  /** Cuánto cambia la pensión y por qué: meses, coeficiente o porcentaje adicional y su base legal. */
  readonly aplicado: readonly CifraModalidad[];
  readonly efecto?: { readonly filas: readonly FilaEfecto[] };
  /** Demora: las tres formas de cobrar el complemento, con la elegida señalada. */
  readonly opcionesDemora?: {
    readonly filas: readonly FilaOpcionDemora[];
    /** Aviso de la lectura propia de la combinada, si esa forma se muestra. */
    readonly lectura?: string;
  };
  readonly tope?: string;
  readonly dt34?: {
    readonly frase: string;
    readonly filas: readonly { readonly lectura: string; readonly pension: string }[];
  };
  readonly curva?: {
    readonly filas: readonly FilaCurva[];
    readonly puntos: readonly PuntoGrafico[];
  };
  /** Por qué no hay comparación con la ordinaria (error del motor), si no la hay. */
  readonly sinComparacion?: string;
  /** Aviso corto de unidades: cada importe es de su año. */
  readonly avisoEuros: string;
}

const TITULOS: Record<ModalidadConModelo, string> = {
  'anticipada-involuntaria': 'Jubilación anticipada por causa no imputable',
  'anticipada-voluntaria': 'Jubilación anticipada voluntaria',
  demorada: 'Jubilación demorada',
  parcial: 'Jubilación parcial',
  activa: 'Jubilación activa',
  flexible: 'Jubilación flexible',
};

const plural = (n: number, uno: string, varios: string): string =>
  `${formatearNumero(n)} ${n === 1 ? uno : varios}`;

function valorDe(requisitos: readonly Requisito[], id: string): Requisito | undefined {
  return requisitos.find((q) => q.id === id);
}

/** Por qué no se cumple un requisito, con las cifras del motor (sin cifras escritas a mano). */
export function porQueNoSeCumple(
  q: Requisito,
  requisitos: readonly Requisito[],
  modalidad: ModalidadSimulada,
  anticipoParcial?: number,
): string {
  switch (q.id) {
    case 'anticipacion':
      return 'la fecha elegida no es anterior a la edad ordinaria de jubilación';
    case 'edad': {
      if (q.unidad === 'meses de margen') {
        const anticipo = valorDe(requisitos, 'anticipacion')?.valor ?? anticipoParcial ?? 0;
        return `se anticipan ${dur(anticipo)} y el máximo de la modalidad es ${dur(anticipo + q.valor)}`;
      }
      if (modalidad === 'demorada') {
        return `la edad es ${dur(q.valor)} y la edad ordinaria con esta carrera es ${dur(q.exigido - 1)}`;
      }
      return `la edad es ${dur(q.valor)} y se exigen ${dur(q.exigido)}`;
    }
    case 'carencia':
    case 'carencia-a-la-edad-ordinaria':
    case 'periodo-previo':
    case 'cotizacion-efectiva':
      return `se acreditan ${dur(q.valor)} y se exigen ${dur(q.exigido)}`;
    case 'antiguedad-empresa':
      return `se acreditan ${dur(q.valor)} de antigüedad en la empresa y se exigen ${dur(q.exigido)}`;
    case 'reduccion-jornada':
      return `la reducción de jornada indicada es del ${pct(q.valor)}`;
    case 'demandante-empleo':
      return `se acreditan ${dur(q.valor)} de inscripción como demandante de empleo y se exigen ${dur(q.exigido)}`;
    case 'causa-cese':
      return 'el cese no es por una de las causas que enumera la norma';
    case 'pension-superior-a-la-minima':
      return `la pensión reducida, ${euros(q.valor)} al año, no supera la mínima que correspondería a la edad ordinaria, ${euros(q.exigido)} al año`;
    case 'demora-jubilacion-activa':
      return `entre la edad ordinaria y el hecho causante transcurren ${dur(q.valor)} y se exigen ${dur(q.exigido)}`;
    case 'jornada-flexible':
      return `la jornada indicada es del ${pct(q.valor)}`;
    case 'sin-alta-cuenta-propia':
      return 'consta alta como persona trabajadora por cuenta propia en ese periodo';
    case 'demora-sin-pago-unico':
      return 'se ha elegido cobrar el complemento por demora como cantidad a tanto alzado o de forma combinada, y esa forma es incompatible con la jubilación flexible';
    case 'demora':
      return `tras la edad ordinaria se acreditan ${plural(q.valor, 'año completo', 'años completos')} de cotización y se exige al menos ${plural(q.exigido, 'año completo', 'años completos')}`;
    default:
      return `se acredita ${formatearNumero(q.valor)} y se exige ${formatearNumero(q.exigido)}`;
  }
}

function incumplidos(
  requisitos: readonly Requisito[],
  modalidad: ModalidadSimulada,
  pasos: readonly Paso[],
): readonly string[] {
  const anticipo = pasos.find((p) => p.id === 'parcial-anticipacion')?.valor;
  return requisitos
    .filter((q) => !q.cumple)
    .map(
      (q) =>
        `${q.descripcion}: ${porQueNoSeCumple(q, requisitos, modalidad, typeof anticipo === 'number' ? anticipo : undefined)} (${q.articulo}).`,
    );
}

const pasoDe = (pasos: readonly Paso[], id: string): Paso | undefined =>
  pasos.find((p) => p.id === id);

/** Qué cambia en la pensión por la modalidad, con su base legal (pasos del motor). */
function aplicado(
  modalidad: ModalidadConModelo,
  r: ResultadoOk<'jubilacion'>,
): readonly CifraModalidad[] {
  const d = r.detalle;
  const pasos = r.prestaciones[0]?.pasos ?? d.pasos;
  const cifras: CifraModalidad[] = [];
  if (modalidad === 'demorada') {
    const tiempo = pasoDe(pasos, 'demora-tiempo');
    const adicional = pasoDe(pasos, 'demora-porcentaje-adicional');
    const anual = pasoDe(pasos, 'demora-cantidad-anual');
    if (tiempo && typeof tiempo.valor === 'number') {
      cifras.push({
        etiqueta: 'Demora cotizada desde la edad ordinaria',
        valor: dur(tiempo.valor),
        ...(tiempo.detalle === undefined ? {} : { detalle: tiempo.detalle }),
      });
    }
    if (adicional && typeof adicional.valor === 'number') {
      cifras.push({
        etiqueta: 'Porcentaje adicional sobre la base reguladora',
        valor: pct(adicional.valor),
        detalle: `Base legal: ${adicional.articulo}`,
      });
    }
    if (anual && typeof anual.valor === 'number') {
      cifras.push({
        etiqueta: 'Cantidad anual por el porcentaje adicional que no cabe bajo el límite',
        valor: euros(anual.valor),
        detalle: `Base legal: ${anual.articulo}`,
      });
    }
    const mixta = pasoDe(pasos, 'demora-mixta');
    if (mixta && typeof mixta.valor === 'number') {
      cifras.push({
        etiqueta: 'Porcentaje adicional de la parte que se cobra como porcentaje',
        valor: pct(mixta.valor),
        detalle: `Base legal: ${mixta.articulo}`,
      });
    }
    const unico = pasoDe(pasos, 'demora-pago-unico') ?? mixta;
    if (unico && d.pagoUnicoDemora > 0) {
      cifras.push({
        etiqueta: 'Cantidad a tanto alzado (pago único)',
        valor: euros(d.pagoUnicoDemora),
        detalle: `Base legal: ${unico.articulo}${unico.id === 'demora-mixta' ? '; art. 210.2.b) TRLGSS' : ''}`,
      });
    }
    return cifras;
  }
  if (modalidad === 'parcial') {
    const reduccion = valorDe(d.requisitos, 'reduccion-jornada');
    const completa = pasoDe(pasos, 'parcial-pension-jornada-completa');
    const anticipoParcial = pasoDe(pasos, 'parcial-anticipacion');
    if (reduccion) {
      cifras.push({
        etiqueta: 'Reducción de la jornada de trabajo',
        valor: pct(reduccion.valor),
        detalle: `Base legal: ${reduccion.articulo}`,
      });
    }
    if (completa && typeof completa.valor === 'number') {
      cifras.push({
        etiqueta: 'Pensión que correspondería a jornada completa',
        valor: eurosMes(completa.valor),
        detalle: `Sin coeficiente reductor por edad. Base legal: ${completa.articulo}`,
      });
    }
    if (anticipoParcial && typeof anticipoParcial.valor === 'number' && anticipoParcial.valor > 0) {
      cifras.push({
        etiqueta: 'Adelanto respecto de la edad ordinaria',
        valor: dur(anticipoParcial.valor),
        detalle: `Base legal: ${anticipoParcial.articulo}`,
      });
    }
    return cifras;
  }
  if (modalidad === 'activa') {
    const anios = pasoDe(pasos, 'activa-demora-anios');
    const base = pasoDe(pasos, 'activa-pension-base');
    const porcentaje = pasoDe(pasos, 'activa-porcentaje');
    if (anios && typeof anios.valor === 'number') {
      cifras.push({
        etiqueta: 'Años completos de demora desde la edad ordinaria',
        valor: plural(anios.valor, 'año', 'años'),
        detalle: `Base legal: ${anios.articulo}`,
      });
    }
    if (base && typeof base.valor === 'number') {
      cifras.push({
        etiqueta: 'Pensión reconocida de la que se parte, sin complemento a mínimos',
        valor: eurosMes(base.valor),
        detalle: `Base legal: ${base.articulo}`,
      });
    }
    if (porcentaje && typeof porcentaje.valor === 'number') {
      cifras.push({
        etiqueta: 'Porcentaje de la pensión compatible con el trabajo',
        valor: `${formatearNumero(porcentaje.valor)} %`,
        detalle: `Base legal: ${porcentaje.articulo}${porcentaje.detalle === undefined ? '' : `. ${porcentaje.detalle}`}`,
      });
    }
    return cifras;
  }
  if (modalidad === 'flexible') {
    const base = pasoDe(pasos, 'flexible-pension-base');
    const reduccion = pasoDe(pasos, 'flexible-reduccion');
    const porcentajeCuentaPropia = pasoDe(pasos, 'flexible-porcentaje');
    const incremento = pasoDe(pasos, 'flexible-incremento');
    const jornada = valorDe(d.requisitos, 'jornada-flexible');
    if (base && typeof base.valor === 'number') {
      cifras.push({
        etiqueta:
          'Pensión que se percibía antes de la jubilación flexible, sin complemento a mínimos',
        valor: eurosMes(base.valor),
        detalle: `Base legal: ${base.articulo}`,
      });
    }
    if (jornada) {
      cifras.push({
        etiqueta: 'Jornada de la actividad por cuenta ajena',
        valor: `${formatearNumero(jornada.valor)} %`,
        detalle: `Base legal: ${jornada.articulo}`,
      });
    }
    if (reduccion && typeof reduccion.valor === 'number') {
      cifras.push({
        etiqueta: 'Parte de la pensión que se mantiene, en proporción inversa a la jornada',
        valor: `${formatearNumero(reduccion.valor)} %`,
        detalle: `Base legal: ${reduccion.articulo}`,
      });
    }
    if (porcentajeCuentaPropia && typeof porcentajeCuentaPropia.valor === 'number') {
      cifras.push({
        etiqueta: 'Parte de la pensión que se percibe con actividad por cuenta propia',
        valor: `${formatearNumero(porcentajeCuentaPropia.valor)} %`,
        detalle: `Base legal: ${porcentajeCuentaPropia.articulo}`,
      });
    }
    if (incremento && typeof incremento.valor === 'number') {
      cifras.push({
        etiqueta: 'Incremento sobre la pensión que se percibía antes',
        valor: `${formatearNumero(incremento.valor)} %`,
        detalle: `Base legal: ${incremento.articulo}`,
      });
    }
    return cifras;
  }
  const anticipo = valorDe(d.requisitos, 'anticipacion')?.valor;
  if (anticipo !== undefined) {
    cifras.push({ etiqueta: 'Adelanto respecto de la edad ordinaria', valor: dur(anticipo) });
  }
  const coef = pasoDe(pasos, 'coeficiente-reductor') ?? pasoDe(pasos, 'coeficiente-sobre-limite');
  if (coef && typeof coef.valor === 'number') {
    cifras.push({
      etiqueta:
        coef.id === 'coeficiente-sobre-limite'
          ? 'Coeficiente reductor sobre el límite de la pensión'
          : 'Coeficiente reductor',
      valor: pct(coef.valor),
      detalle: `Base legal: ${coef.articulo}`,
    });
  }
  const salvaguarda = pasoDe(pasos, 'salvaguarda-dt34');
  if (salvaguarda) {
    cifras.push({
      etiqueta: 'Salvaguarda de la disposición transitoria trigésima cuarta',
      valor: 'Aplicada',
      detalle: `Base legal: ${salvaguarda.articulo}`,
    });
  }
  const tope = pasoDe(pasos, 'tope-trimestres');
  if (tope && typeof tope.valor === 'number') {
    cifras.push({
      etiqueta: 'Tope de la pensión reducido por trimestre de adelanto',
      valor: eurosMes(tope.valor),
      detalle: `Base legal: ${tope.articulo}`,
    });
  }
  return cifras;
}

function efectoDe(
  modalidad: ModalidadConModelo,
  c: ComparativaModalidad,
  r: ResultadoOk<'jubilacion'>,
): ModeloModalidad['efecto'] {
  const elegida = c.puntos.find((p) => p.elegido && p.modalidad === modalidad);
  const filas: FilaEfecto[] = [
    {
      concepto: 'Jubilación ordinaria a la edad ordinaria',
      fecha: mesYAnio(c.fechaOrdinaria),
      edad: dur(c.edadOrdinariaMeses),
      pension: c.ordinaria.pensionMensual,
      cambioEuros: null,
      cambioRelativo: null,
    },
  ];
  if (elegida && c.diferencia) {
    filas.push({
      concepto: TITULOS[modalidad],
      fecha: mesYAnio(elegida.fechaJubilacion),
      edad: dur(elegida.edadMeses),
      pension: r.detalle.pensionMensual,
      cambioEuros: c.diferencia.euros,
      cambioRelativo: c.diferencia.porcentaje === undefined ? null : c.diferencia.porcentaje / 100,
    });
  }
  return { filas };
}

function curvaDe(modalidad: ModalidadConCurva, c: ComparativaModalidad): ModeloModalidad['curva'] {
  const base = c.ordinaria.pensionMensual;
  const filas: FilaCurva[] = c.puntos.map((p) => ({
    edad: dur(p.edadMeses),
    fecha: mesYAnio(p.fechaJubilacion),
    modalidad: p.modalidad === 'ordinaria' ? 'Ordinaria' : TITULOS[modalidad],
    pension: p.pensionMensual,
    cambioRelativo:
      p.modalidad === 'ordinaria' || base === 0 ? null : (p.pensionMensual - base) / base,
  }));
  const puntos: PuntoGrafico[] = c.puntos.map((p) => ({
    anios: p.edadMeses / 12,
    pension: p.pensionMensual,
    elegido: p.elegido && p.modalidad === modalidad,
    ordinaria: p.modalidad === 'ordinaria',
  }));
  return { filas, puntos };
}

function opcionesDemoraDe(
  opciones: readonly ResultadoOpcionDemora[],
  elegida: OpcionDemora,
): NonNullable<ModeloModalidad['opcionesDemora']> {
  const T = TEXTOS_MODALIDAD;
  const filas = opciones.map((o): FilaOpcionDemora => {
    const forma =
      o.opcion === elegida
        ? `${T.demoraOpciones[o.opcion]} (${T.demoraOpcionesElegida})`
        : T.demoraOpciones[o.opcion];
    if (!o.ok) {
      const motivo = o.error ? traducirError(o.error, 'jubilacion').mensaje : o.mensaje;
      return {
        forma,
        pension: `${T.demoraOpcionesNoDisponible}: ${motivo}`,
        porcentaje: '—',
        pagoUnico: '—',
        cantidadAnual: '—',
      };
    }
    return {
      forma,
      pension: eurosMes(o.pensionMensual),
      porcentaje: pct(o.porcentaje),
      pagoUnico: o.pagoUnico > 0 ? euros(o.pagoUnico) : '—',
      cantidadAnual: o.cantidadAnual > 0 ? euros(o.cantidadAnual) : '—',
    };
  });
  const hayMixta = opciones.some((o) => o.opcion === 'mixta' && o.ok);
  return { filas, ...(hayMixta ? { lectura: T.demoraMixtaLectura } : {}) };
}

export interface ArgumentosModalidad {
  readonly modalidad: ModalidadConModelo;
  readonly resultado: ResultadoOk<'jubilacion'>;
  /** `undefined` si no se pidió (la entrada no es válida). */
  readonly comparativa: ResultadoComparativa | undefined;
  readonly tope: EfectoTope | undefined;
  /** Solo en la anticipada voluntaria por encima de la máxima. */
  readonly dosLecturasDT34: DosLecturasDT34 | undefined;
  /** Solo en la demora: las tres formas de cobrar el complemento y la elegida. */
  readonly opcionesDemora?: readonly ResultadoOpcionDemora[] | undefined;
  readonly opcionDemora?: OpcionDemora | undefined;
}

/** Modelo de vista del bloque de la modalidad (anticipada o demora) junto al resultado. */
export function presentarModalidad(a: ArgumentosModalidad): ModeloModalidad {
  const { modalidad, resultado, comparativa, tope, dosLecturasDT34, opcionesDemora, opcionDemora } =
    a;
  const d = resultado.detalle;
  const sinDerecho = !d.cumpleRequisitos;
  let efecto: ModeloModalidad['efecto'];
  let curva: ModeloModalidad['curva'];
  let sinComparacion: string | undefined;
  if (comparativa?.ok === true) {
    if (!sinDerecho) efecto = efectoDe(modalidad, comparativa.comparativa, resultado);
    if (modalidad !== 'parcial' && modalidad !== 'activa' && modalidad !== 'flexible') {
      curva = curvaDe(modalidad, comparativa.comparativa);
    }
  } else if (comparativa?.ok === false) {
    sinComparacion = comparativa.error
      ? traducirError(comparativa.error, 'jubilacion').mensaje
      : comparativa.mensaje;
  }
  const dt34 =
    dosLecturasDT34 !== undefined &&
    Math.abs(dosLecturasDT34.lecturaA - dosLecturasDT34.lecturaB) >= 0.005
      ? {
          frase: FRASE_DT34,
          filas: [
            {
              lectura: 'Lectura A (por defecto; la norma admite otra lectura)',
              pension: eurosMes(dosLecturasDT34.lecturaA),
            },
            { lectura: 'Lectura B', pension: eurosMes(dosLecturasDT34.lecturaB) },
          ],
        }
      : undefined;
  return {
    modalidad,
    titulo: TITULOS[modalidad],
    frase: `Pensión inicial de ${nombreModalidad(modalidad)} a la edad elegida, frente a la jubilación ordinaria a la edad ordinaria.`,
    incumplidos: incumplidos(d.requisitos, modalidad, resultado.prestaciones[0]?.pasos ?? d.pasos),
    aplicado: sinDerecho ? [] : aplicado(modalidad, resultado),
    ...(efecto === undefined ? {} : { efecto }),
    ...(opcionesDemora === undefined || opcionesDemora.length === 0
      ? {}
      : { opcionesDemora: opcionesDemoraDe(opcionesDemora, opcionDemora ?? 'porcentaje') }),
    ...(tope === undefined || tope.diferencia < 0.005
      ? {}
      : {
          tope: `El límite de la pensión máxima reduce la pensión inicial en ${eurosMes(tope.diferencia)}: sin el límite sería ${eurosMes(tope.sinLimite)} y con él, ${eurosMes(tope.conLimite)}.`,
        }),
    ...(dt34 === undefined ? {} : { dt34 }),
    ...(curva === undefined ? {} : { curva }),
    ...(sinComparacion === undefined ? {} : { sinComparacion }),
    avisoEuros: 'Cada importe está en euros del año de su jubilación.',
  };
}
