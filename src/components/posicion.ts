/**
 * Volver al mismo punto al refrescar (fase UX10).
 *
 * El navegador repone la posición en cuanto se carga la página, pero entonces solo hay cabecera, aviso de
 * carga y pie: recorta la posición al final de ese documento corto y, al llegar el contenido, mantiene a la
 * vista lo que se veía, que era el pie. Por eso, solo en esa primera carga, la repone la web, cuando el
 * contenido ya está pintado: abre lo que estaba abierto y coloca el mismo elemento a la misma altura. En
 * lo demás (enlaces, menú, atrás y adelante dentro de la web) no interviene.
 */

const CLAVE = 'pensiones:posicion';

/** Tiempo (ms) que se espera a que aparezca el contenido de la posición guardada. */
const PLAZO_CONTENIDO = 10_000;

/** Tiempo (ms) que se mantiene la posición, una vez repuesta, mientras terminan de llegar los gráficos. */
const PLAZO_ASENTAR = 3000;

/** Lo que hace el lector para moverse por su cuenta: desde ese momento no se toca la página. */
const GESTOS = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'click'] as const;

/** Referencias que se guardan. */
const MAX_REFERENCIAS = 8;

/** Elementos que sirven de referencia: los que empiezan una línea de contenido. */
const REFERENCIAS =
  'h1, h2, h3, h4, h5, p, li, dt, dd, tr, figure, figcaption, summary, legend, button';

/** Cómo volver a encontrar un elemento: su camino desde `<main>`, su etiqueta y el principio de su texto. */
interface Huella {
  readonly camino: readonly number[];
  readonly etiqueta: string;
  readonly texto: string;
}

interface Referencia extends Huella {
  readonly arriba: number;
}

interface Posicion {
  readonly hash: string;
  readonly y: number;
  /**
   * Lo que se veía, de arriba abajo, y a qué altura de la ventana estaba cada cosa. Son varias porque al
   * refrescar puede haber a la vista un aviso de carga, que ya no estará.
   */
  readonly referencias: readonly Referencia[];
  /** Desplegables, acordeones y paneles de gráfico abiertos. */
  readonly abiertos: readonly Huella[];
  /** El lector había pulsado «Abrir todos los desplegables». */
  readonly todos: boolean;
}

const principal = (): HTMLElement | null => document.getElementById('contenido');

/** Principio del texto, sin cifras: el contador de la portada cambia solo. */
const textoDe = (e: Element): string => e.textContent.replace(/[\d.,\s]+/g, ' ').slice(0, 60);

export function huellaDe(elemento: Element, raiz: Element): Huella {
  const camino: number[] = [];
  for (let e = elemento; e !== raiz && e.parentElement; e = e.parentElement)
    camino.unshift([...e.parentElement.children].indexOf(e));
  return { camino, etiqueta: elemento.tagName, texto: textoDe(elemento) };
}

export function elementoDe(huella: Huella, raiz: Element): Element | null {
  let e: Element | undefined = raiz;
  for (const i of huella.camino) e = e?.children[i];
  return e !== undefined && e.tagName === huella.etiqueta && textoDe(e) === huella.texto ? e : null;
}

const seVe = (e: Element): boolean =>
  typeof e.checkVisibility !== 'function' || e.checkVisibility();

/** Desplegables y botones de acordeón o de gráfico; no los diálogos ni la barra del índice, que es fija. */
const plegables = (raiz: Element): Element[] =>
  [...raiz.querySelectorAll('details, button[aria-expanded]:not([aria-haspopup])')].filter(
    (e) => e.closest('.indice-barra') === null,
  );

const estaAbierto = (e: Element): boolean =>
  e instanceof HTMLDetailsElement ? e.open : e.getAttribute('aria-expanded') === 'true';

export function leerPosicion(): Posicion | null {
  const raiz = principal();
  if (raiz === null) return null;
  // Primero lo que empieza dentro de la ventana; después, lo que queda más cerca por encima.
  const cercania = (arriba: number) => (arriba >= 0 ? arriba : window.innerHeight - arriba);
  const referencias = [...raiz.querySelectorAll(REFERENCIAS)]
    .map((e) => ({ e, caja: e.getBoundingClientRect() }))
    .filter(({ e, caja }) => caja.height > 0 && e.closest('.indice-barra') === null && seVe(e))
    .sort((a, b) => cercania(a.caja.top) - cercania(b.caja.top))
    .slice(0, MAX_REFERENCIAS);
  return {
    hash: window.location.hash,
    y: window.scrollY,
    referencias: referencias.map(({ e, caja }) => ({ ...huellaDe(e, raiz), arriba: caja.top })),
    abiertos: plegables(raiz)
      .filter(estaAbierto)
      .map((e) => huellaDe(e, raiz)),
    todos: raiz.querySelector('[data-todos-abiertos]') !== null,
  };
}

function guardar(): void {
  // Mientras no se ha repuesto la anterior, la página está a medias: se conserva la que había.
  if (pendiente !== null) return;
  try {
    const posicion = leerPosicion();
    if (posicion !== null) window.sessionStorage.setItem(CLAVE, JSON.stringify(posicion));
  } catch {
    // Sin almacenamiento de sesión, al refrescar se empieza por arriba.
  }
}

function guardada(): Posicion | null {
  try {
    const p = JSON.parse(window.sessionStorage.getItem(CLAVE) ?? 'null') as Posicion | null;
    return p !== null && p.hash === window.location.hash ? p : null;
  } catch {
    return null;
  }
}

/** Posición que falta por reponer. */
let pendiente: Posicion | null = null;

/** `true` mientras se repone la posición: ningún enlace guardado en la navegación debe mover la página. */
export const reponiendoPosicion = (): boolean => pendiente !== null;

/** Abre lo que estaba abierto y ya ha llegado a la página; devuelve lo que falta por aparecer. */
function abrir(huellas: readonly Huella[], raiz: Element): readonly Huella[] {
  return huellas.filter((h) => {
    const e = elementoDe(h, raiz);
    if (e === null) return true;
    if (e instanceof HTMLDetailsElement) e.open = true;
    else if (!estaAbierto(e)) (e as HTMLButtonElement).click();
    return false;
  });
}

function reponer(p: Posicion, terminar: () => void): () => void {
  const inicio = performance.now();
  let fotograma = 0;
  let porAbrir = p.abiertos;
  let todos = p.todos;
  let repuestaEn: number | null = null;
  /** Referencia con la que se ha colocado la página: si llega una mejor, se usa esa. */
  let usada = p.referencias.length;
  let anterior: { y: number; alto: number } | null = null;

  const mover = (y: number) => {
    window.scrollTo({ top: y, behavior: 'instant' });
  };
  const paso = () => {
    fotograma = window.requestAnimationFrame(paso);
    const raiz = principal();
    const ahora = performance.now();
    // El `<h1>` lo pinta la página, no el aviso de carga.
    if (raiz?.querySelector('h1')) {
      if (todos) {
        raiz.querySelector<HTMLButtonElement>('.abrir-todos-boton')?.click();
        todos = false;
      }
      porAbrir = abrir(porAbrir, raiz);
      const encontrada = p.referencias
        .map((h, i) => ({ i, arriba: h.arriba, e: elementoDe(h, raiz) }))
        .find(({ e }) => e !== null && seVe(e));
      if (encontrada?.e) {
        if (encontrada.i < usada) {
          usada = encontrada.i;
          repuestaEn = null;
        }
        const falta = encontrada.e.getBoundingClientRect().top - encontrada.arriba;
        const alto = document.documentElement.scrollHeight;
        // La página se ha movido sin cambiar de alto: es el lector (la barra de desplazamiento).
        if (anterior !== null && anterior.alto === alto && anterior.y !== window.scrollY) {
          terminar();
          return;
        }
        if (Math.abs(falta) >= 1) mover(window.scrollY + falta);
        repuestaEn ??= ahora;
        anterior = { y: window.scrollY, alto };
      }
    }
    if (repuestaEn !== null && ahora - repuestaEn > PLAZO_ASENTAR) terminar();
    else if (repuestaEn === null && ahora - inicio > PLAZO_CONTENIDO) {
      mover(p.y);
      terminar();
    }
  };
  fotograma = window.requestAnimationFrame(paso);
  return () => {
    window.cancelAnimationFrame(fotograma);
  };
}

/**
 * Se llama una vez, antes de pintar la aplicación. Guarda la posición al salir de la página y, si se ha
 * llegado refrescando o volviendo desde otra web, la repone.
 */
export function iniciarPosicion(): void {
  window.addEventListener('pagehide', guardar);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') guardar();
  });

  const [entrada] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (entrada?.type !== 'reload' && entrada?.type !== 'back_forward') return;

  window.history.scrollRestoration = 'manual';
  const devolverAlNavegador = () => {
    window.history.scrollRestoration = 'auto';
  };
  const p = guardada();
  pendiente = p;
  if (p === null) {
    window.addEventListener('load', devolverAlNavegador, { once: true });
    return;
  }
  const terminar = () => {
    parar();
    pendiente = null;
    for (const g of GESTOS) window.removeEventListener(g, alMoverse, true);
    if (document.readyState === 'complete') devolverAlNavegador();
    else window.addEventListener('load', devolverAlNavegador, { once: true });
  };
  // Los clics de `abrir` no son del lector.
  const alMoverse = (evento: Event) => {
    if (evento.isTrusted) terminar();
  };
  for (const g of GESTOS) window.addEventListener(g, alMoverse, { capture: true, passive: true });
  const parar = reponer(p, terminar);
}
