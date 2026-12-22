/**
 * Lecturas abiertas de cada prestación, con su valor elegido, su estado y el motivo del registro,
 * más su efecto en el cálculo concreto de la persona. Desde la fase RV3 el panel y el selector ya no
 * se ven: la interfaz solo usa las alternativas medidas de las lecturas con aviso que cambian el
 * importe (`InterpretacionesAplicadas`), y «Cómo se calcula» las describe. La elección sigue en el
 * formulario (viene de los enlaces antiguos). El efecto de
 * cada alternativa se mide volviendo a llamar al motor con una configuración que solo cambia esa
 * lectura respecto a la elección actual; no se calcula nada fuera del motor.
 */
import type { ConfiguracionMotor, EntradaJubilacion, Motor } from '../../engine/fachada';
import { formatearEuros } from '../../engine/formato';
import {
  ejecutarJubilacion,
  lecturasOfrecidas,
  valoresElegidos,
  type EjecutorPrestacion,
  type MotorOfrecido,
  type ResultadoComparable,
  importePrincipal,
} from '../../engine/comparar-lecturas';
import { type LecturaAbierta } from '../../engine/lecturas';
import { ID_LECTURA_OPCION25, textoLecturaOpcion25 } from './texto-opcion25';
import { ID_LECTURA_DT34, textoLecturaDT34 } from './texto-dt34';
import { TEXTOS_LECTURAS, type TextoLectura } from './textos-lecturas';

export type EstadoLecturaVista = LecturaAbierta['estado'];

export const ETIQUETA_ESTADO: Record<EstadoLecturaVista, string> = {
  decidida: 'Decidida',
  provisional: 'Provisional',
  pendiente: 'Pendiente de decidir',
};

export const EXPLICACION_ESTADO: Record<EstadoLecturaVista, string> = {
  decidida: 'Lectura firme: la duda de interpretación está cerrada.',
  provisional:
    'Lectura adoptada con confianza baja o media; hay otra lectura posible, que se muestra como alternativa.',
  pendiente:
    'Lectura sin fijar: el cálculo usa la opción más sencilla y se muestra el efecto de las demás.',
};

export interface OpcionLecturaVista {
  readonly valor: string;
  readonly etiqueta: string;
  readonly queCambia: string;
  /** Línea propia junto al resultado cuando se aplica esta opción (`textos-lecturas.ts`). */
  readonly aviso?: string;
  readonly esPorDefecto: boolean;
}

export interface LecturaVista {
  readonly id: string;
  readonly titulo: string;
  /** Frase propia del aviso con la alternativa (`TextoLectura.siNoSeAplica`), si la tiene. */
  readonly siNoSeAplica?: string;
  readonly descripcion: string;
  /** Valor elegido (el del registro si la persona no ha cambiado nada). */
  readonly valorActual: string;
  readonly valorPorDefecto: string;
  /** Todos los valores del registro, el de por defecto incluido. */
  readonly opciones: readonly OpcionLecturaVista[];
  /** `true` si el valor elegido difiere del de por defecto. */
  readonly cambiada: boolean;
  readonly estado: EstadoLecturaVista;
  /** `true` si se avisa junto al resultado cuando la alternativa cambia el importe (fase RA5). */
  readonly aviso: boolean;
  readonly etiquetaEstado: string;
  readonly explicacionEstado: string;
  readonly motivo: string | null;
  readonly fechaEstado: string;
  /** Efecto en el resultado de la persona, o `undefined` si no se ha podido medir. */
  readonly efecto?: string;
  readonly afectaAlResultado: boolean;
  /** Alternativas que cambian el importe de la persona, con el importe que darían. */
  readonly alternativas: readonly AlternativaMedida[];
  /** Lo que mide el importe de las alternativas («la pensión mensual»). */
  readonly importeNombre: string;
}

/** Lecturas que ofrece el simulador (jubilación), en el orden del registro. */
export function lecturasDeJubilacion(): readonly LecturaAbierta[] {
  return lecturasOfrecidas();
}

/**
 * Textos de una lectura: los de `textos-lecturas.ts` (sin cifras) o, para la opción de la DT 4.ª.7 y la
 * DT 34.ª, los construidos con las cifras de /data (`texto-opcion25.ts` y `texto-dt34.ts`).
 */
export function textosDeLectura(id: string): TextoLectura | undefined {
  if (id === ID_LECTURA_OPCION25) return textoLecturaOpcion25();
  if (id === ID_LECTURA_DT34) return textoLecturaDT34();
  return TEXTOS_LECTURAS[id];
}

const etiquetaDe = (id: string, valor: string): string =>
  textosDeLectura(id)?.valores[valor]?.etiqueta ?? valor;

const euros = (v: number): string => formatearEuros(v, { decimales: 2, conSigno: true });
const eurosSinSigno = (v: number): string => formatearEuros(v, { decimales: 2 });
const IGUAL = 0.005;

/** Lo que da una alternativa de una lectura cuando cambia el importe de la persona. */
export interface AlternativaMedida {
  readonly valor: string;
  readonly etiqueta: string;
  /** Importe con esa alternativa (el que mide `importe`), en euros. */
  readonly importe: number;
  /** Pago único por demora con esa alternativa, solo si cambia. */
  readonly pagoUnico?: number;
  /** Cantidad anual por demora con esa alternativa, solo si cambia. */
  readonly cantidadAnual?: number;
}

/** Lo que se cobra por la demora aparte de la pensión y cambia con una alternativa. */
function demoraQueCambia(
  antes: ResultadoComparable['detalle'],
  despues: ResultadoComparable['detalle'],
): Pick<AlternativaMedida, 'pagoUnico' | 'cantidadAnual'> {
  const cambio = (a = 0, d = 0): number | undefined => (Math.abs(d - a) >= IGUAL ? d : undefined);
  const pagoUnico = cambio(antes.pagoUnicoDemora, despues.pagoUnicoDemora);
  const cantidadAnual = cambio(antes.cantidadAnualDemora, despues.cantidadAnualDemora);
  return {
    ...(pagoUnico === undefined ? {} : { pagoUnico }),
    ...(cantidadAnual === undefined ? {} : { cantidadAnual }),
  };
}

/** Efecto de una lectura: el texto, si cambia el resultado y las alternativas que cambian el importe. */
export interface EfectoLectura {
  readonly texto: string;
  readonly afecta: boolean;
  /** Alternativas que cambian lo que se cobra (no incluye las que solo cambian la base). */
  readonly alternativas: readonly AlternativaMedida[];
  /** «la pensión mensual», «la cantidad a tanto alzado»: lo que mide el importe de las alternativas. */
  readonly importeNombre: string;
}

/**
 * Efecto de cada alternativa de cada lectura en la pensión y en la base reguladora. Cada
 * alternativa se evalúa con una configuración que solo cambia esa lectura.
 */
export function efectoPorLectura<E = EntradaJubilacion>(
  entrada: E,
  configuracion: ConfiguracionMotor,
  base: ResultadoComparable,
  fabrica: (c: ConfiguracionMotor) => Motor,
  ejecutor: EjecutorPrestacion<E> = ejecutarJubilacion as unknown as EjecutorPrestacion<E>,
  motorLecturas: MotorOfrecido = 'jubilacion',
  /** «la pensión mensual», «la cantidad a tanto alzado»: lo que mide el importe comparado. */
  importe = 'la pensión mensual',
): ReadonlyMap<string, EfectoLectura> {
  const salida = new Map<string, EfectoLectura>();
  const actuales = valoresElegidos(configuracion.lecturas, motorLecturas);
  for (const lectura of lecturasOfrecidas(motorLecturas)) {
    const partes: string[] = [];
    const alternativas: AlternativaMedida[] = [];
    let afecta = false;
    let fallo = false;
    for (const alternativa of lectura.alternativas.filter((a) => a !== actuales[lectura.id])) {
      const nombre = etiquetaDe(lectura.id, alternativa);
      try {
        const motor = fabrica({
          ...configuracion,
          lecturas: { ...configuracion.lecturas, [lectura.id]: alternativa },
        });
        const r = ejecutor(motor, entrada);
        if (!r.ok) {
          fallo = true;
          continue;
        }
        const dPension = importePrincipal(r.detalle) - importePrincipal(base.detalle);
        const dBase = r.detalle.baseReguladora - base.detalle.baseReguladora;
        const demora = demoraQueCambia(base.detalle, r.detalle);
        if (Math.abs(dPension) >= IGUAL || Object.keys(demora).length > 0) {
          afecta = true;
          alternativas.push({
            valor: alternativa,
            etiqueta: nombre,
            importe: importePrincipal(r.detalle),
            ...demora,
          });
          partes.push(
            `con «${nombre}» ${importe} sería ${eurosSinSigno(importePrincipal(r.detalle))} (${euros(dPension)})`,
          );
        } else if (Math.abs(dBase) >= IGUAL) {
          afecta = true;
          partes.push(
            `con «${nombre}» la base reguladora cambiaría ${euros(dBase)} al mes, pero la pensión no cambia (límite aplicado)`,
          );
        } else {
          partes.push(`con «${nombre}» no cambia el resultado`);
        }
      } catch {
        fallo = true;
      }
    }
    const texto =
      partes.length === 0
        ? 'No se ha podido medir su efecto con estos datos.'
        : `${partes.join('; ')}${fallo ? '; alguna alternativa no se ha podido evaluar' : ''}.`;
    salida.set(lectura.id, {
      texto: texto.charAt(0).toUpperCase() + texto.slice(1),
      afecta,
      alternativas,
      importeNombre: importe,
    });
  }
  return salida;
}

/**
 * Filas del panel; con `efectos` se añade el efecto en el resultado de la persona y con `elegidas`
 * (elección de lecturas) se marca el valor elegido de cada una.
 */
export function filasDelPanel(
  efectos?: ReadonlyMap<string, EfectoLectura>,
  elegidas?: Readonly<Record<string, string>>,
  motorLecturas: MotorOfrecido = 'jubilacion',
): readonly LecturaVista[] {
  const valores = valoresElegidos(elegidas, motorLecturas);
  return lecturasOfrecidas(motorLecturas).map((l) => {
    const e = efectos?.get(l.id);
    const textos = textosDeLectura(l.id);
    const valorActual = valores[l.id] ?? l.porDefecto;
    return {
      id: l.id,
      titulo: textos?.titulo ?? l.descripcion,
      ...(textos?.siNoSeAplica === undefined || valorActual !== l.porDefecto
        ? {}
        : { siNoSeAplica: textos.siNoSeAplica }),
      descripcion: l.descripcion,
      valorActual,
      valorPorDefecto: l.porDefecto,
      opciones: l.alternativas.map((valor) => ({
        valor,
        etiqueta: etiquetaDe(l.id, valor),
        queCambia: textos?.valores[valor]?.queCambia ?? '',
        ...(textos?.valores[valor]?.aviso === undefined
          ? {}
          : { aviso: textos.valores[valor].aviso }),
        esPorDefecto: valor === l.porDefecto,
      })),
      cambiada: valorActual !== l.porDefecto,
      estado: l.estado,
      aviso: l.aviso,
      etiquetaEstado: ETIQUETA_ESTADO[l.estado],
      explicacionEstado: EXPLICACION_ESTADO[l.estado],
      motivo: l.motivo,
      fechaEstado: l.fechaEstado,
      ...(e ? { efecto: e.texto } : {}),
      afectaAlResultado: e?.afecta ?? false,
      alternativas: e?.alternativas ?? [],
      importeNombre: e?.importeNombre ?? 'la pensión mensual',
    };
  });
}
