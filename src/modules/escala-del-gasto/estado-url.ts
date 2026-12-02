/**
 * Estado de la página «Escala del gasto en pensiones» en la dirección (enlaces compartibles con
 * `HashRouter`: los parámetros van tras la ruta, dentro del «#»). Lógica pura: lee y escribe
 * `URLSearchParams` y descarta lo que no sea un valor admitido, sin interpolar ni corregir.
 */
export const PESTANAS = ['tiempo', 'recaudacion'] as const;
export type Pestana = (typeof PESTANAS)[number];

/** Valor de «concepto» que muestra todas las divisiones a la vez (opción neutra). */
export const TODAS_LAS_DIVISIONES = 'todas';

export interface EstadoEscala {
  readonly pestana: Pestana;
  /** Año elegido, o `null` si la dirección no lo trae o no es uno de los admitidos. */
  readonly anio: number | null;
  /** Código de división o «todas». */
  readonly concepto: string;
}

/** Código de una división COFOG de primer nivel: GF01 a GF10. */
const PATRON_DIVISION = /^GF(?:0[1-9]|10)$/;

/**
 * Lee el estado de la dirección. Solo comprueba el formato (año de cuatro cifras, código de división
 * o «todas»): que el año tenga datos lo comprueba cada pestaña con los suyos, que vuelve al último
 * año con datos si no los hay.
 */
export function leerEstado(parametros: URLSearchParams): EstadoEscala {
  const pestanaCrudo = parametros.get('pestana');
  const pestana = PESTANAS.find((p) => p === pestanaCrudo) ?? 'tiempo';
  const anioCrudo = parametros.get('anio') ?? '';
  const conceptoCrudo = parametros.get('concepto') ?? '';
  return {
    pestana,
    anio: /^\d{4}$/.test(anioCrudo) ? Number(anioCrudo) : null,
    concepto: PATRON_DIVISION.test(conceptoCrudo) ? conceptoCrudo : TODAS_LAS_DIVISIONES,
  };
}

/** Parámetros de la dirección para un estado: lo que es el valor por defecto no se escribe. */
export function escribirEstado(estado: EstadoEscala): URLSearchParams {
  const p = new URLSearchParams();
  if (estado.pestana !== 'tiempo') p.set('pestana', estado.pestana);
  if (estado.anio !== null) p.set('anio', String(estado.anio));
  if (estado.concepto !== TODAS_LAS_DIVISIONES) p.set('concepto', estado.concepto);
  return p;
}
