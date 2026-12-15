/**
 * Fase RN: lectura de la salida `m7-no-cotizado` de M7 («Cobrado frente a cotizado»). Lógica pura, sin
 * React ni DOM. No calcula ninguna medida nueva: elige filas de la tabla (validada con
 * `ArchivoSalidaM7`) y las compara. El importe no cotizado es el valor actual de las pensiones menos el
 * valor actual de lo cotizado, a la edad de jubilación; se compara con el valor actual de una pensión no
 * contributiva con el mismo factor de renta vitalicia y la misma mortalidad (lo calcula el modelo).
 */
import {
  deTabla,
  num,
  PERSONAS,
  SEXOS,
  TIPOS_COTIZACION,
  uno,
  type Celda,
  type Persona,
  type Sexo,
  type TipoCotizacion,
} from './cobrado-cotizado';

const PORCIENTO = 100;

/** Una fila de `m7-no-cotizado`: persona tipo, sexo, tipo de cotización y tipo de descuento. */
export interface FilaNoCotizado {
  readonly cohorte: number;
  readonly persona: Persona;
  readonly sexo: Sexo;
  readonly tipoCotizacion: TipoCotizacion;
  /** Tipo de descuento real como fracción (0,02 = 2 %). */
  readonly descuento: number;
  readonly pensionMensual: number;
  readonly estadoMotor: string;
  readonly factorRenta: number;
  /** Valor actual de las pensiones de jubilación a la edad de jubilación. */
  readonly cobrado: number;
  /** Valor de lo cotizado llevado a la edad de jubilación. */
  readonly cotizado: number;
  /** Cobrado menos cotizado (negativo si se ha cotizado más de lo que se cobra). */
  readonly noCotizado: number;
  readonly cobradoPorEuroCotizado: number;
  readonly pncImporteAnual: number;
  readonly pncValorActual: number;
  readonly noCotizadoMenosPnc: number;
  readonly noCotizadoSobrePnc: number;
}

/** Convierte las filas de `m7-no-cotizado` en `FilaNoCotizado`. */
export function leerFilasNoCotizado(
  columnas: readonly { readonly id: string }[],
  filas: readonly (readonly Celda[])[],
): FilaNoCotizado[] {
  return filas.map((celdas) => {
    const c = deTabla(columnas, celdas);
    const n = (id: string) => num(c(id), id);
    return {
      cohorte: n('cohorte'),
      persona: uno(PERSONAS, c('persona'), 'persona'),
      sexo: uno(SEXOS, c('sexo'), 'sexo'),
      tipoCotizacion: uno(TIPOS_COTIZACION, c('tipo_cotizacion'), 'tipo_cotizacion'),
      descuento: n('descuento') / PORCIENTO,
      pensionMensual: n('pension_mensual'),
      estadoMotor: String(c('estado_motor')),
      factorRenta: n('factor_renta'),
      cobrado: n('cobrado'),
      cotizado: n('cotizado'),
      noCotizado: n('no_cotizado'),
      cobradoPorEuroCotizado: n('cobrado_por_euro_cotizado'),
      pncImporteAnual: n('pnc_importe_anual'),
      pncValorActual: n('pnc_valor_actual'),
      noCotizadoMenosPnc: n('no_cotizado_menos_pnc'),
      noCotizadoSobrePnc: n('no_cotizado_sobre_pnc'),
    };
  });
}

/** Criterio que identifica una fila de `m7-no-cotizado`. */
export interface CriterioNoCotizado {
  readonly persona: Persona;
  readonly sexo: Sexo;
  readonly tipoCotizacion: TipoCotizacion;
  /** Tipo de descuento real como fracción, tal como figura en la tabla. */
  readonly descuento: number;
}

/** La única fila que cumple el criterio; falla si no hay exactamente una. */
export function buscarFilaNoCotizado(
  filas: readonly FilaNoCotizado[],
  criterio: CriterioNoCotizado,
): FilaNoCotizado {
  const halladas = filas.filter(
    (f) =>
      f.persona === criterio.persona &&
      f.sexo === criterio.sexo &&
      f.tipoCotizacion === criterio.tipoCotizacion &&
      Math.abs(f.descuento - criterio.descuento) < Number.EPSILON * PORCIENTO,
  );
  const [fila] = halladas;
  if (fila === undefined || halladas.length !== 1) {
    throw new Error(
      `m7-no-cotizado debe tener una fila para ${JSON.stringify(criterio)} y tiene ${String(halladas.length)}`,
    );
  }
  return fila;
}

/** `true` si el importe no cotizado de la fila supera al de la pensión no contributiva. */
export const recibeMasQueLaPnc = (f: FilaNoCotizado): boolean => f.noCotizado > f.pncValorActual;

/** Mínimo y máximo de una magnitud de varias filas. */
export function rangoDe(
  filas: readonly FilaNoCotizado[],
  medida: (f: FilaNoCotizado) => number,
): { readonly minimo: number; readonly maximo: number } {
  if (filas.length === 0) throw new Error('No hay filas de las que sacar un rango');
  const valores = filas.map(medida);
  return { minimo: Math.min(...valores), maximo: Math.max(...valores) };
}
