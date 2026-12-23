/**
 * Anclas internas compatibles con `HashRouter`. Un enlace «#id» normal cambiaría de ruta (el hash
 * es la ruta), así que el desplazamiento y el foco se mueven a mano y la dirección no cambia: ni la
 * ruta ni el query del hash (enlaces compartibles con `v=1`, `p=…`).
 */

import { reponiendoPosicion } from './posicion.ts';

/** Encabezado de destino de un apartado: el `<h2>` (o `<h3>`) con `id` y `tabIndex={-1}`. */
export interface EntradaIndice {
  /** `id` del encabezado de destino. */
  readonly destino: string;
  /** Texto del enlace: el mismo texto que pinta el encabezado. */
  readonly titulo: string;
  /** Resumen opcional de una línea. */
  readonly resumen?: string;
}

/** Distancia desde arriba (px) a partir de la cual un encabezado cuenta como «ya alcanzado». */
export const UMBRAL_VISIBLE = 160;

/**
 * Índice del último apartado cuyo encabezado ha pasado el umbral superior de la ventana, o `null`
 * si todavía no se ha llegado a ninguno. Función pura: recibe la posición de cada encabezado.
 */
export function apartadoVisible(
  posiciones: readonly (number | null)[],
  umbral = UMBRAL_VISIBLE,
): number | null {
  let activo: number | null = null;
  for (const [i, arriba] of posiciones.entries()) {
    if (arriba !== null && arriba <= umbral) activo = i;
  }
  return activo;
}

/** `true` si el usuario ha pedido reducir el movimiento. */
export function movimientoReducido(): boolean {
  if (typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Abre los desplegables (`<details>`) que contienen un elemento, del más externo al más interno, para
 * que un enlace o un índice que apunta a contenido plegado lo muestre (fase RT). Devuelve cuántos ha
 * abierto.
 */
export function abrirPlegablesQueContienen(elemento: Element): number {
  const cerrados: HTMLDetailsElement[] = [];
  for (let p = elemento.parentElement; p; p = p.parentElement) {
    if (p instanceof HTMLDetailsElement && !p.open) cerrados.push(p);
  }
  if (elemento instanceof HTMLDetailsElement && !elemento.open) cerrados.unshift(elemento);
  for (const d of cerrados.reverse()) d.open = true;
  return cerrados.length;
}

/** Atributo de los paneles que solo muestran uno a la vez (pestañas, fase UX7). */
export const ATRIBUTO_PANEL = 'data-panel-pestana';

/** Evento que recibe un panel de pestaña cuando se muestra porque contiene el destino de un enlace. */
export const EVENTO_PANEL = 'pensiones:panel';

/**
 * Deja a la vista un panel de pestaña y oculta los demás de su grupo, sin esperar a React: quien lo
 * llama mide y desplaza la página a continuación. El componente `TabPanel` pone después el mismo
 * estado.
 */
export function mostrarPanel(panel: Element): void {
  for (const otro of panel.parentElement?.children ?? []) {
    if (otro !== panel && otro.hasAttribute(ATRIBUTO_PANEL) && !otro.hasAttribute('hidden'))
      otro.setAttribute('hidden', 'until-found');
  }
  panel.removeAttribute('hidden');
}

/** Muestra los paneles de pestaña ocultos que contienen un elemento (fase UX7). */
export function mostrarPanelesQueContienen(elemento: Element): void {
  for (let p: Element | null = elemento; p; p = p.parentElement) {
    if (!p.hasAttribute(ATRIBUTO_PANEL) || !p.hasAttribute('hidden')) continue;
    mostrarPanel(p);
    p.dispatchEvent(new Event(EVENTO_PANEL));
  }
}

/**
 * Evento que `irAEncabezado` lanza sobre el destino antes de llevar el foco: lo escucha un componente
 * que pliega su contenido con estado propio (los organismos de «Fuentes», fase R17b) para abrirse.
 */
export const EVENTO_DESTINO = 'pensiones:destino';

/** Distancia máxima (px) desde arriba a la que se da por bien colocado el encabezado de destino. */
export const MARGEN_SUPERIOR_ANCLA = 200;

/** Tiempo (ms) que se vigila que lo que se carga al pasar no aparte el destino de un enlace. */
const PLAZO_RECOLOCAR = 3000;

/** Lo que hace el lector para moverse por su cuenta: desde ese momento, la página no se recoloca. */
const GESTOS_DEL_LECTOR = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/** Deja de vigilar el destino del enlace anterior. */
let dejarDeRecolocar: (() => void) | undefined;

/**
 * Fase R17b: lo diferido que se carga al pasar por encima mueve el contenido y aparta el destino. Desde
 * que termina el desplazamiento suave se recoloca de golpe, también cada vez que la página cambia de
 * alto (fase UX7: los gráficos pueden llegar después), hasta que vence el plazo o el lector se mueve.
 */
function recolocarAlTerminar(destino: HTMLElement): void {
  dejarDeRecolocar?.();
  const recolocar = () => {
    const arriba = destino.getBoundingClientRect().top;
    if (arriba < 0 || arriba > MARGEN_SUPERIOR_ANCLA)
      destino.scrollIntoView({ behavior: 'instant', block: 'start' });
  };
  // jsdom no implementa `ResizeObserver`.
  const alto = typeof ResizeObserver === 'function' ? new ResizeObserver(recolocar) : undefined;
  const alTerminar = () => {
    window.removeEventListener('scrollend', alTerminar);
    window.clearTimeout(plazo);
    plazo = window.setTimeout(terminar, PLAZO_RECOLOCAR);
    recolocar();
    alto?.observe(document.body);
  };
  const terminar = () => {
    dejarDeRecolocar = undefined;
    alto?.disconnect();
    // En las pruebas (jsdom) el entorno puede haberse desmontado ya cuando vence el plazo.
    if (typeof window === 'undefined') return;
    window.clearTimeout(plazo);
    window.removeEventListener('scrollend', alTerminar);
    for (const g of GESTOS_DEL_LECTOR) window.removeEventListener(g, terminar);
  };
  let plazo = window.setTimeout(terminar, PLAZO_RECOLOCAR);
  window.addEventListener('scrollend', alTerminar);
  for (const g of GESTOS_DEL_LECTOR) window.addEventListener(g, terminar, { passive: true });
  dejarDeRecolocar = terminar;
}

/**
 * Desplaza la página hasta el elemento `id` y le pasa el foco, sin cambiar la dirección. Con
 * movimiento reducido, el desplazamiento es inmediato. Devuelve `false` si el elemento no existe o si,
 * al refrescar, se está volviendo al punto donde estaba el lector.
 */
export function irAEncabezado(id: string): boolean {
  if (reponiendoPosicion()) return false;
  const destino = document.getElementById(id);
  if (!destino) return false;
  mostrarPanelesQueContienen(destino);
  abrirPlegablesQueContienen(destino);
  destino.dispatchEvent(new Event(EVENTO_DESTINO));
  if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
  // jsdom no implementa `scrollIntoView`.
  if (typeof destino.scrollIntoView === 'function') {
    const suave = !movimientoReducido();
    destino.scrollIntoView({ behavior: suave ? 'smooth' : 'instant', block: 'start' });
    if (suave) recolocarAlTerminar(destino);
  }
  destino.focus({ preventScroll: true });
  return true;
}
