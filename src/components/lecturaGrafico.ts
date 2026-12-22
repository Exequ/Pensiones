/**
 * Lectura punto a punto de un gráfico (fase UX5, propuesta E2): qué posiciones se recorren (años,
 * edades, países) y qué valores tiene cada una. El mismo contenido sirve al ratón, al dedo, al
 * teclado y al lector de pantalla.
 */
import type { Scale } from '@observablehq/plot';

export interface ValorLectura {
  /** Nombre de la serie. */
  readonly etiqueta: string;
  /** Valor ya formateado, en la unidad del eje. */
  readonly texto: string;
  /** Color de la serie. */
  readonly color: string;
  /** Valor en la escala perpendicular, para marcar el punto; sin él, no se marca. */
  readonly valor?: number;
}

export interface PosicionLectura {
  /** Rótulo de la posición: el año, el grupo de edad, el país… */
  readonly rotulo: string;
  /** Valor en la escala del eje que se recorre. */
  readonly desde: number | string;
  /** Último valor, si la posición ocupa un tramo (grupos de barras). */
  readonly hasta?: number | string;
  readonly valores: readonly ValorLectura[];
}

export interface LecturaGrafico {
  /** Eje que se recorre: horizontal por defecto; vertical en barras horizontales y pirámides. */
  readonly eje?: 'x' | 'y';
  /** Unidad de los valores, para que la cifra no quede sin medida. */
  readonly unidad: string;
  readonly posiciones: readonly PosicionLectura[];
}

/** Tramo en píxeles que ocupa una posición sobre su eje. */
export interface TramoPx {
  readonly desde: number;
  readonly hasta: number;
}

/** Píxeles de cada posición, con la banda completa en las escalas de barras. */
export function tramosEnPixeles(
  escala: Scale | undefined,
  posiciones: readonly PosicionLectura[],
): TramoPx[] {
  return posiciones.map((p) => {
    if (escala === undefined) return { desde: 0, hasta: 0 };
    const banda = escala.bandwidth ?? 0;
    const a = Number(escala.apply(p.desde));
    const b = p.hasta === undefined ? a : Number(escala.apply(p.hasta));
    return { desde: Math.min(a, b), hasta: Math.max(a, b) + banda };
  });
}

/** Índice de la posición más cercana a un punto (px) del eje. */
export function posicionMasCercana(tramos: readonly TramoPx[], px: number): number {
  let mejor = 0;
  let distancia = Number.POSITIVE_INFINITY;
  tramos.forEach((t, i) => {
    const d = Math.abs((t.desde + t.hasta) / 2 - px);
    if (d < distancia) {
      distancia = d;
      mejor = i;
    }
  });
  return mejor;
}

/** Frase que oye el lector de pantalla: «2015. Ingresos: 130,0; Gastos: 141,2 (miles de millones)». */
export function textoDePosicion(p: PosicionLectura, unidad: string): string {
  const valores = p.valores.map((v) => `${v.etiqueta}: ${v.texto}`).join('; ');
  return `${p.rotulo}. ${valores} (${unidad.toLowerCase()})`;
}
