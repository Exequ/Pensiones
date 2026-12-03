/**
 * Texto visible de cada ruta (fase RT). Sirve una compilación con `vite preview` (por defecto,
 * `dist/`), abre cada ruta con Chromium a 1360 y a 390 px, la recorre hasta el final para que se
 * carguen los apartados diferidos (sin pulsar nada: los desplegables quedan en su estado inicial) y
 * mide, dentro de `<main>`: las palabras visibles (`innerText`, que no cuenta lo plegado), el alto
 * total de la página y los bloques de texto visibles (párrafos, elementos de lista y encabezados
 * fuera de tablas), cada uno con sus primeras palabras y su número de palabras. Con `--dom`, anota
 * también si cada bloque está en el DOM aunque no se vea (para comparar antes y después).
 *
 * Uso: `npm run build && npx tsx scripts/medir-textos.ts salida.json [carpeta-compilada]`.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { chromium, type Page } from '@playwright/test';
import { SECCIONES } from '../src/modules/secciones.ts';

const PUERTO = 4198;
const BASE = `http://localhost:${PUERTO}/Pensiones/`;
const TODAS = ['/', ...SECCIONES.map((s) => `/${s.slug}`), '/fuentes'];
/** `RUTAS=/hucha,/reformas` limita la medida a esas rutas. */
const RUTAS = process.env.RUTAS ? process.env.RUTAS.split(',') : TODAS;
const ANCHOS: readonly number[] = process.env.ANCHOS
  ? process.env.ANCHOS.split(',').map(Number)
  : [1360, 390];

export interface Bloque {
  readonly etiqueta: string;
  readonly inicio: string;
  readonly palabras: number;
}

export interface BloqueLargo {
  readonly tipo: string;
  readonly clase: string;
  readonly inicio: string;
  readonly palabras: number;
}

export interface MedidaTextos {
  readonly ruta: string;
  readonly ancho: number;
  readonly palabras: number;
  /** Palabras de texto de lectura: párrafos, listas, títulos y definiciones visibles. */
  readonly palabrasLectura: number;
  /** Palabras de tablas visibles (accesibles o de contenido). */
  readonly palabrasTablas: number;
  /** Palabras de etiquetas de ejes y leyendas de los gráficos (texto de `svg`). */
  readonly palabrasEtiquetas: number;
  /** Palabras de controles, rótulos y otros textos sueltos (fuera de párrafos y tablas). */
  readonly palabrasInterfaz: number;
  readonly lecturaPorClase: readonly (readonly [string, number])[];
  readonly interfazTop: readonly (readonly [string, number])[];
  /** Los diez bloques visibles más largos, clasificados por contenido. */
  readonly masLargos: readonly BloqueLargo[];
  /** Bloques de texto plegados (`details` cerrados) y su número de palabras. */
  readonly plegados: number;
  readonly alto: number;
  readonly bloques: readonly Bloque[];
  /** Texto completo de `<main>` en el DOM (visible o plegado), normalizado. */
  readonly textoDom: string;
}

async function esperarServidor(): Promise<void> {
  for (let i = 0; i < 100; i += 1) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return;
    } catch {
      // Aún arrancando.
    }
    await new Promise((resolver) => setTimeout(resolver, 200));
  }
  throw new Error('El servidor de vista previa no responde');
}

async function recorrer(page: Page): Promise<void> {
  for (let i = 0; i < 300; i += 1) {
    const fin = await page.evaluate(() => {
      window.scrollBy(0, window.innerHeight);
      return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    });
    await page.waitForTimeout(50);
    if (fin) break;
  }
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
}

async function medir(page: Page, ruta: string, ancho: number): Promise<MedidaTextos> {
  await page.setViewportSize({ width: ancho, height: 900 });
  await page.goto(`${BASE}#${ruta}`);
  await page.waitForLoadState('networkidle');
  await recorrer(page);
  return page.evaluate(
    ({ ruta, ancho }) => {
      const contar = (t: string) => t.split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;
      // Un `details` cerrado conserva cajas en Chromium: se descarta lo que cuelga de uno cerrado.
      const plegado = (el: Element): boolean => {
        for (
          let d = el.closest('details');
          d !== null;
          d = d.parentElement?.closest('details') ?? null
        ) {
          const resumen = d.querySelector(':scope > summary');
          if (!d.open && !(resumen?.contains(el) ?? false)) return true;
        }
        return false;
      };
      const visible = (el: Element) => el.getClientRects().length > 0 && !plegado(el);
      const main = document.querySelector('main') ?? document.body;
      const porClase = new Map<string, number>();
      const bloques: { etiqueta: string; inicio: string; palabras: number }[] = [];
      for (const el of main.querySelectorAll<HTMLElement>('p, li, h1, h2, h3, h4, dt, dd')) {
        if (el.closest('table, nav, svg, dialog')) continue;
        // Solo los bloques hoja: un `li` con párrafos dentro cuenta por sus párrafos.
        if (el.querySelector('p, li, h2, h3, h4, dd')) continue;
        const texto = el.innerText.trim();
        if (texto === '' || !visible(el)) continue;
        const clase = el.closest('[class]')?.className.toString().split(' ')[0] ?? '';
        porClase.set(clase, (porClase.get(clase) ?? 0) + contar(texto));
        bloques.push({
          etiqueta: el.tagName.toLowerCase(),
          inicio: texto.split(/\s+/).slice(0, 8).join(' '),
          palabras: contar(texto),
        });
      }
      // Reparto disjunto de las palabras visibles de `<main>`, por el contenedor de cada nodo de texto.
      const reparto = { lectura: 0, tablas: 0, etiquetas: 0, interfaz: 0 };
      const interfazClases = new Map<string, number>();
      const recorrido = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let n = recorrido.nextNode(); n !== null; n = recorrido.nextNode()) {
        const padre = n.parentElement;
        if (padre === null || padre.closest('style, script, noscript')) continue;
        const palabras = contar(n.textContent ?? '');
        if (palabras === 0) continue;
        // Visible: el padre tiene caja (los `details` cerrados y lo oculto no la tienen).
        if (!padre.closest('svg') && !visible(padre)) continue;
        if (padre.closest('.visualmente-oculto')) continue;
        if (padre.closest('table')) reparto.tablas += palabras;
        else if (padre.closest('svg')) reparto.etiquetas += palabras;
        else if (padre.closest('p, li, dt, dd, h1, h2, h3, h4, figcaption, blockquote'))
          reparto.lectura += palabras;
        else {
          reparto.interfaz += palabras;
          const clave = `${padre.tagName.toLowerCase()}.${padre.className}`;
          interfazClases.set(clave, (interfazClases.get(clave) ?? 0) + palabras);
        }
      }
      const palabrasTablas = reparto.tablas;
      const palabrasEtiquetas = reparto.etiquetas;
      const palabrasLectura = reparto.lectura;
      const palabrasInterfaz = reparto.interfaz;
      const interfazTop = [...interfazClases.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6);
      const clasificar = (el: Element): string => {
        if (el.matches('table')) return 'tabla accesible';
        if (el.matches('svg')) return 'etiquetas de ejes y leyendas';
        if (el.matches('h1, h2, h3, h4')) return 'título';
        if (el.closest('[class*="nota"], .tabla-datos-pie, figcaption')) return 'nota';
        if (el.closest('[class*="ficha"], [class*="tarjeta"], [class*="pais"]'))
          return 'contenido de ficha';
        if (el.closest('summary, button, select, label')) return 'control';
        return 'texto explicativo';
      };
      const candidatos: { tipo: string; clase: string; inicio: string; palabras: number }[] = [];
      for (const el of main.querySelectorAll<HTMLElement | SVGElement>(
        'p, li, dt, dd, h1, h2, h3, h4, figcaption, table, svg',
      )) {
        if (!visible(el)) continue;
        if (el.matches('table, svg') && el.parentElement?.closest('table, svg')) continue;
        if (!el.matches('table, svg') && el.closest('table, svg, nav, dialog')) continue;
        if (!el.matches('table, svg') && el.querySelector('p, li, dd, h2, h3, h4, table')) continue;
        const texto = (
          el instanceof HTMLElement
            ? el.innerText
            : [...el.querySelectorAll('text')].map((t) => t.textContent).join(' ')
        ).trim();
        if (texto === '') continue;
        candidatos.push({
          tipo: clasificar(el),
          clase: el.closest('[class]')?.className.toString().split(' ')[0] ?? '',
          inicio: texto.split(/\s+/).slice(0, 8).join(' '),
          palabras: contar(texto),
        });
      }
      candidatos.sort((a, b) => b.palabras - a.palabras);
      const plegados = [...main.querySelectorAll('details:not([open])')].filter(
        (d) => d.parentElement !== null && visible(d.parentElement) && !plegado(d.parentElement),
      ).length;
      return {
        ruta,
        ancho,
        palabras: contar(main.innerText),
        palabrasLectura,
        palabrasTablas,
        palabrasEtiquetas,
        palabrasInterfaz,
        interfazTop,
        lecturaPorClase: [...porClase.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10),
        masLargos: candidatos.slice(0, 10),
        plegados,
        alto: document.documentElement.scrollHeight,
        bloques,
        textoDom: main.textContent.replace(/\s+/g, ' '),
      };
    },
    { ruta, ancho },
  );
}

async function principal(): Promise<void> {
  const salida = process.argv[2];
  const carpeta = process.argv[3] ?? 'dist';
  // `detached`: el servidor y sus procesos hijos forman un grupo que se termina entero al final.
  const servidor = spawn(
    'npx',
    ['vite', 'preview', '--port', String(PUERTO), '--strictPort', '--outDir', carpeta],
    { stdio: 'ignore', detached: true },
  );
  try {
    await esperarServidor();
    const navegador = await chromium.launch();
    const resultados: MedidaTextos[] = [];
    for (const ruta of RUTAS) {
      for (const ancho of ANCHOS) {
        const contexto = await navegador.newContext({ reducedMotion: 'reduce' });
        // `tsx` conserva los nombres de las funciones con un ayudante `__name` que el navegador no tiene.
        await contexto.addInitScript('globalThis.__name = (f) => f;');
        const page = await contexto.newPage();
        resultados.push(await medir(page, ruta, ancho));
        await contexto.close();
      }
    }
    await navegador.close();
    if (salida) writeFileSync(salida, `${JSON.stringify(resultados)}\n`);
    for (const r of resultados)
      console.log(
        `${r.ruta}\t${r.ancho}\t${r.palabras}\t${r.palabrasLectura}\t${r.palabrasTablas}\t${r.palabrasEtiquetas}\t${r.palabrasInterfaz}\t${r.alto}\t${r.bloques.length}\t${r.plegados}`,
      );
  } finally {
    if (servidor.pid !== undefined) process.kill(-servidor.pid, 'SIGTERM');
  }
}

await principal();
