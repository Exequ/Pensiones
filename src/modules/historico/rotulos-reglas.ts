/**
 * Sitio de los rótulos que van sobre el trazado de un gráfico («Proyección →», rupturas de serie,
 * momentos señalados), para que no tapen ninguna línea a ningún ancho (fase UX7). Lógica pura, en
 * píxeles del trazado: `x` desde la izquierda e `y` desde arriba.
 */

export interface PuntoPx {
  readonly x: number;
  readonly y: number;
}

/** Rótulo por colocar: tramo horizontal que ocupa y su alto. */
export interface CajaRotulo {
  readonly x0: number;
  readonly x1: number;
  readonly alto: number;
}

/** Aire (px) entre un rótulo y lo que tiene alrededor. */
const AIRE = 4;
/** Distancia (px) entre dos puntos seguidos al recorrer una línea. */
const PASO = 3;

/** Puntos de una línea, también entre dato y dato; con `escalones`, el valor cambia de golpe. */
export function recorrerLinea(puntos: readonly PuntoPx[], escalones = false): PuntoPx[] {
  const primero = puntos[0];
  if (primero === undefined) return [];
  const salida: PuntoPx[] = [primero];
  const unir = (a: PuntoPx, b: PuntoPx) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / PASO);
    for (let i = 1; i <= n; i++)
      salida.push({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n });
  };
  puntos.slice(1).forEach((b, i) => {
    const a = puntos[i] ?? b;
    const codo = { x: b.x, y: a.y };
    if (escalones) {
      unir(a, codo);
      unir(codo, b);
    } else unir(a, b);
  });
  return salida;
}

/** `true` si ninguna línea pasa por la caja que empieza en `arriba`. */
export const estaLibre = (caja: CajaRotulo, arriba: number, lineas: readonly PuntoPx[]): boolean =>
  !lineas.some(
    (p) =>
      p.x > caja.x0 - AIRE &&
      p.x < caja.x1 + AIRE &&
      p.y > arriba - AIRE &&
      p.y < arriba + caja.alto + AIRE,
  );

const seCruzan = (a: CajaRotulo, b: CajaRotulo): boolean =>
  a.x0 < b.x1 + AIRE && b.x0 < a.x1 + AIRE;

/** Reparte las cajas en filas en las que no se cruzan: la fila de cada una. */
export function repartirEnFilas(cajas: readonly CajaRotulo[]): number[] {
  const filas: CajaRotulo[][] = [];
  return cajas.map((caja) => {
    const libre = filas.findIndex((f) => !f.some((o) => seCruzan(o, caja)));
    if (libre >= 0) {
      filas[libre]?.push(caja);
      return libre;
    }
    return filas.push([caja]) - 1;
  });
}

interface OpcionesColocacion {
  readonly cajas: readonly CajaRotulo[];
  /** Líneas dibujadas si el eje deja libres `reserva` píxeles sobre ellas. */
  readonly lineasCon: (reserva: number) => readonly PuntoPx[];
  readonly altoTrazado: number;
  /** Alto (px) que ocupa arriba la lista de series; cero si van al lado. */
  readonly techo: number;
}

export interface Colocacion {
  /** Píxeles que el eje deja libres sobre las líneas para los rótulos que no caben entre ellas. */
  readonly reserva: number;
  /** Borde superior de cada rótulo. */
  readonly arriba: readonly number[];
}

/**
 * Cada rótulo va abajo si allí no tapa nada; si no, arriba; y si tampoco cabe, en una franja que el
 * eje deja libre entre la lista de series y las líneas.
 */
export function colocarRotulos({
  cajas,
  lineasCon,
  altoTrazado,
  techo,
}: OpcionesColocacion): Colocacion {
  const alto = Math.max(0, ...cajas.map((c) => c.alto)) + AIRE;
  const enFranja = new Set<number>();
  for (;;) {
    const indices = [...enFranja].sort((a, b) => a - b);
    const filas = repartirEnFilas(indices.flatMap((i) => cajas[i] ?? []));
    const reserva = indices.length === 0 ? 0 : (Math.max(...filas) + 1) * alto + AIRE;
    const lineas = lineasCon(reserva);
    const colocadas = new Map<number, { readonly caja: CajaRotulo; readonly arriba: number }>();
    const cabe = (caja: CajaRotulo, y: number) =>
      estaLibre(caja, y, lineas) &&
      ![...colocadas.values()].some((o) => Math.abs(o.arriba - y) < alto && seCruzan(o.caja, caja));
    const sinSitio = cajas.findIndex((caja, i) => {
      if (enFranja.has(i)) return false;
      const abajo = altoTrazado - caja.alto - AIRE;
      const sitio = [abajo, ...(enFranja.size === 0 ? [techo + AIRE] : [])].find((y) =>
        cabe(caja, y),
      );
      if (sitio === undefined) return true;
      colocadas.set(i, { caja, arriba: sitio });
      return false;
    });
    if (sinSitio < 0)
      return {
        reserva,
        arriba: cajas.map(
          (_, i) =>
            colocadas.get(i)?.arriba ?? techo + AIRE + (filas[indices.indexOf(i)] ?? 0) * alto,
        ),
      };
    enFranja.add(sinSitio);
  }
}
