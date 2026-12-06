/**
 * Auditoría de accesibilidad y móvil (fase R17b). Sirve `dist/` con `vite preview` en un puerto
 * libre y, para cada ruta y cada ancho, ejecuta axe (WCAG 2.0, 2.1 y 2.2 A/AA) en dos estados: el
 * inicial (todo plegado, tras recorrer la página para cargar lo diferido) y con todos los `<details>`
 * abiertos. Además, en cada estado, busca desbordes horizontales, objetivos táctiles de menos de
 * 24 × 24 px y tablas desplazables sin indicación.
 *
 * Uso: `npm run build && npx tsx scripts/auditar-accesibilidad.ts [salida.json] [anchos]`
 * (anchos separados por comas; por defecto, 1360,768,390,360).
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { chromium, type Page } from '@playwright/test';
import { SECCIONES } from '../src/modules/secciones.ts';

const PUERTO = 4198;
const BASE = `http://localhost:${PUERTO}/Pensiones/`;
const RUTAS = ['/', ...SECCIONES.map((s) => `/${s.slug}`), '/fuentes'];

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
      // Sin desplazamiento suave (`scroll-behavior: smooth`): cada paso debe llegar de verdad.
      window.scrollBy({ top: window.innerHeight, behavior: 'instant' });
      return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    });
    await page.waitForTimeout(40);
    if (fin) break;
  }
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

async function problemasMovil(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const salida: string[] = [];
    const raiz = document.documentElement;
    if (raiz.scrollWidth > raiz.clientWidth)
      salida.push(`documento: scrollWidth ${raiz.scrollWidth} > ${raiz.clientWidth}`);
    const ancho = raiz.clientWidth;
    const dentroDeDesplazable = (el: Element): boolean => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if (o === 'auto' || o === 'scroll') return true;
      }
      return false;
    };
    const nombre = (el: Element) =>
      `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${(el.getAttribute('class') ?? '').split(' ').slice(0, 2).join('.')}`;
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('.visualmente-oculto, .saltar-al-contenido')) continue;
      const caja = el.getBoundingClientRect();
      if (caja.width === 0 || caja.height === 0) continue;
      if ((caja.right > ancho + 1 || caja.left < -1) && !dentroDeDesplazable(el))
        salida.push(`${nombre(el)}: fuera (${Math.round(caja.left)}–${Math.round(caja.right)})`);
      const e = getComputedStyle(el);
      if (
        ['hidden', 'clip'].includes(e.overflowX) &&
        el instanceof HTMLElement &&
        el.scrollWidth > el.clientWidth + 1
      )
        salida.push(`${nombre(el)}: texto cortado`);
    }
    // Objetivos táctiles: controles interactivos visibles de menos de 24 × 24 px que no son enlaces
    // dentro de un texto (excepción «en línea» de WCAG 2.5.8).
    const interactivos = document.querySelectorAll(
      'a[href], button, summary, input, select, textarea, [role="button"], [tabindex="0"]',
    );
    for (const el of interactivos) {
      const caja = el.getBoundingClientRect();
      if (caja.width === 0 || caja.height === 0) continue;
      if (getComputedStyle(el).visibility === 'hidden') continue;
      if (el.closest('.visualmente-oculto')) continue;
      if (caja.width >= 24 && caja.height >= 24) continue;
      const enTexto =
        el.tagName === 'A' &&
        getComputedStyle(el).display === 'inline' &&
        (el.parentElement?.textContent.trim().length ?? 0) > el.textContent.trim().length + 3;
      if (enTexto) continue;
      salida.push(
        `objetivo ${Math.round(caja.width)}×${Math.round(caja.height)}: ${nombre(el)} «${el.textContent.trim().slice(0, 40)}»`,
      );
    }
    // Contenedores desplazables en horizontal sin nombre ni foco (WCAG 2.1.1 con tablas anchas).
    for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
      const o = getComputedStyle(el).overflowX;
      if (o !== 'auto' && o !== 'scroll') continue;
      if (el.scrollWidth <= el.clientWidth + 1) continue;
      if (el.closest('nav')) continue;
      const enfocable = el.tabIndex >= 0;
      if (!enfocable) salida.push(`desplazable sin foco: ${nombre(el)}`);
    }
    return salida;
  });
}

/** Abre todos los `<details>` y los acordeones de «Fuentes». */
function abrirTodo(): void {
  for (const d of document.querySelectorAll('details')) d.open = true;
  for (const b of document.querySelectorAll<HTMLButtonElement>(
    'button[aria-expanded="false"][aria-controls]',
  )) {
    const panel = document.getElementById(b.getAttribute('aria-controls') ?? '');
    if (panel?.hasAttribute('data-plegable-panel')) b.click();
  }
}

async function axe(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return r.violations.map(
    (v) =>
      `${v.id} [${v.impact ?? ''}] (${v.tags.includes('best-practice') ? 'buena práctica' : 'WCAG'}): ${v.nodes
        .slice(0, 6)
        .map((n) => n.target.join(' '))
        .join(' | ')}${v.nodes.length > 6 ? ` … (${v.nodes.length})` : ''}`,
  );
}

async function principal(): Promise<void> {
  const salidaJson = process.argv[2];
  const anchos = (process.argv[3] ?? '1360,768,390,360').split(',').map(Number);
  const servidor = spawn(
    'node_modules/.bin/vite',
    ['preview', '--port', String(PUERTO), '--strictPort'],
    {
      stdio: 'ignore',
    },
  );
  const resultado: Record<string, Record<string, Record<string, string[]>>> = {};
  try {
    await esperarServidor();
    const navegador = await chromium.launch();
    for (const ancho of anchos) {
      for (const ruta of RUTAS) {
        const contexto = await navegador.newContext({
          viewport: { width: ancho, height: 900 },
          locale: 'es-ES',
          hasTouch: ancho < 960,
        });
        // tsx conserva los nombres de las funciones con `__name`, que no existe en la página.
        await contexto.addInitScript('globalThis.__name = (f) => f;');
        const page = await contexto.newPage();
        const errores: string[] = [];
        page.on('pageerror', (e) => errores.push(e.message));
        await page.goto(`${BASE}#${ruta}`);
        await page.locator('h1').first().waitFor();
        await recorrer(page);
        const inicial = [...(await axe(page)), ...(await problemasMovil(page))];
        await page.evaluate(abrirTodo);
        await recorrer(page);
        await page.evaluate(abrirTodo);
        await page.waitForTimeout(200);
        const abiertos = [...(await axe(page)), ...(await problemasMovil(page))];
        (resultado[ruta] ??= {})[String(ancho)] = { inicial, abiertos, errores };
        console.log(
          `${ancho} ${ruta}: inicial ${inicial.length}, abiertos ${abiertos.length}, errores ${errores.length}`,
        );
        await contexto.close();
      }
    }
    await navegador.close();
  } finally {
    servidor.kill();
  }
  if (salidaJson) writeFileSync(salidaJson, JSON.stringify(resultado, null, 2));
}

await principal();
