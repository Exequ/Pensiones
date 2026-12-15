/**
 * Fase RBC: qué parte del gasto en prestaciones contributivas pagan las cotizaciones en varios
 * países, con el perímetro más parecido al español. Lógica pura: recibe importes ya leídos de /data
 * (en millones de la moneda de cada país) y devuelve cocientes y diferencias.
 */

/** Importes que se suman y que se restan para formar un agregado (cotizaciones o gasto). */
export interface Partidas {
  readonly sumar: readonly number[];
  readonly restar?: readonly number[];
}

/** Suma de las partidas que se suman menos las que se restan. */
export function totalPartidas(p: Partidas): number {
  const suma = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
  if (p.sumar.length === 0) throw new Error('Un agregado necesita al menos una partida');
  return suma(p.sumar) - suma(p.restar ?? []);
}

export interface EntradaBrechaPais {
  /** Código del país (ISO 3). */
  readonly pais: string;
  readonly anio: number;
  readonly cotizaciones: number;
  readonly gasto: number;
  /** PIB del mismo año, en la misma moneda y unidad que cotizaciones y gasto. */
  readonly pib: number;
}

export interface BrechaPais extends EntradaBrechaPais {
  /** Cotizaciones entre gasto (fracción). */
  readonly cobertura: number;
  /** Gasto menos cotizaciones (positivo si las cotizaciones no alcanzan). */
  readonly brecha: number;
  /** Brecha entre PIB (fracción). */
  readonly brechaPib: number;
}

/** Cobertura, brecha y brecha sobre el PIB de un país. */
export function brechaPais(e: EntradaBrechaPais): BrechaPais {
  if (e.gasto <= 0) throw new Error(`El gasto de ${e.pais} debe ser positivo`);
  if (e.pib <= 0) throw new Error(`El PIB de ${e.pais} debe ser positivo`);
  const brecha = e.gasto - e.cotizaciones;
  return { ...e, cobertura: e.cotizaciones / e.gasto, brecha, brechaPib: brecha / e.pib };
}

/** Filas ordenadas de menor a mayor cobertura (la de España incluida). */
export function ordenarPorCobertura(filas: readonly BrechaPais[]): BrechaPais[] {
  return [...filas].sort((a, b) => a.cobertura - b.cobertura);
}

export interface ResumenCobertura {
  /** Posición del país de referencia de menor a mayor cobertura (1 = la más baja). */
  readonly posicion: number;
  readonly total: number;
  readonly referencia: BrechaPais;
  /** Resto de países, de menor a mayor cobertura. */
  readonly resto: readonly BrechaPais[];
}

/** Dónde queda un país (España) entre los comparados, de menor a mayor cobertura. */
export function resumenCobertura(filas: readonly BrechaPais[], pais: string): ResumenCobertura {
  const ordenadas = ordenarPorCobertura(filas);
  const i = ordenadas.findIndex((f) => f.pais === pais);
  const referencia = ordenadas[i];
  if (referencia === undefined) throw new Error(`Falta ${pais} en la comparación`);
  return {
    posicion: i + 1,
    total: ordenadas.length,
    referencia,
    resto: ordenadas.filter((f) => f.pais !== pais),
  };
}

/** Cambio entre dos años de una magnitud en % del PIB (puntos de PIB). */
export function cambioPuntos(inicio: number, fin: number): number {
  return fin - inicio;
}
