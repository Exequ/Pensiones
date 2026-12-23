import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { GRUPOS_NAVEGACION } from '../src/modules/navegacion.ts';
import { ANCLA_FINANCIERO, ANCLA_SALDOS } from '../src/modules/proyecciones/ids-financiero.ts';
import { SECCIONES } from '../src/modules/secciones.ts';

/** Todas las rutas de la web (HashRouter: van tras «#»). */
export const RUTAS: readonly string[] = [
  '/',
  ...SECCIONES.map((s) => `/${s.slug}`),
  '/fuentes',
  '/cambios',
  '/diseno',
];

export const url = (ruta: string): string => `./#${ruta}`;

export interface Registro {
  readonly errores: string[];
  readonly externas: string[];
}

/** Registra errores de consola, excepciones y peticiones a dominios externos. */
export function vigilar(page: Page): Registro {
  const registro: Registro = { errores: [], externas: [] };
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') registro.errores.push(mensaje.text());
  });
  page.on('pageerror', (error) => {
    registro.errores.push(`Excepción: ${error.message}`);
  });
  page.on('request', (peticion) => {
    const destino = new URL(peticion.url());
    if (destino.protocol === 'data:' || destino.protocol === 'blob:') return;
    if (!['localhost', '127.0.0.1'].includes(destino.hostname)) {
      registro.externas.push(peticion.url());
    }
  });
  return registro;
}

/** Nombres de los tokens de color definidos en tokens.css. */
export function tokensColor(): string[] {
  const css = readFileSync(path.resolve(import.meta.dirname, '../src/styles/tokens.css'), 'utf8');
  return [...css.matchAll(/(--color-[a-z0-9-]+)\s*:/g)].map((m) => m[1]!);
}

/** Espera a que la página esté pintada con sus fuentes. */
export async function esperarPagina(page: Page): Promise<void> {
  await page.locator('h1').first().waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

/**
 * Abre la primera fuente de un contenedor con un clic normal, comprueba que enseña título con enlace y
 * que no enseña fecha de descarga ni confianza, y la cierra. En un gráfico es un panel de su fila de
 * botones; en una tabla o un texto, un desplegable que se cierra con «Cerrar» y devuelve el foco.
 */
export async function comprobarFuente(contenedor: Locator): Promise<void> {
  const linea = contenedor.locator('.linea-fuente, .grafico-pie').first();
  const boton = linea.getByRole('button', { name: /^Fuentes?\b/ });
  const enGrafico = (await boton.getAttribute('aria-haspopup')) === null;
  await boton.scrollIntoViewIfNeeded();
  await boton.click();
  const fuentes = enGrafico ? linea.locator('.grafico-panel--fuente') : linea.getByRole('dialog');
  await expect(fuentes).toBeVisible();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await expect(fuentes.getByRole('link').first()).toBeVisible();
  await expect(fuentes).not.toContainText('Identificador del documento');
  await expect(fuentes).not.toContainText(/descargad|confianza/i);
  if (enGrafico) await boton.click();
  else await fuentes.getByRole('button', { name: 'Cerrar' }).click();
  await expect(fuentes).toBeHidden();
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await expect(boton).toBeFocused();
}

/** Navegación principal («Secciones»). */
export const menu = (page: Page): Locator => page.getByRole('navigation', { name: 'Secciones' });

/** Grupo del menú que contiene un enlace (por su texto). */
function grupoDe(titulo: string) {
  const grupo = GRUPOS_NAVEGACION.find((g) => g.enlaces.some((e) => e.titulo === titulo));
  if (!grupo) throw new Error(`El menú no tiene el enlace «${titulo}»`);
  return grupo;
}

/** En móvil y tableta (< 1200 px) abre el menú tras el botón «Menú», si está plegado. */
export async function abrirMenuMovil(page: Page): Promise<void> {
  const boton = page.getByRole('button', { name: 'Menú' });
  if (await boton.isVisible()) {
    await boton.click();
    await expect(page.getByRole('button', { name: 'Cerrar' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  }
}

/**
 * Llega a una página desde el menú, como un usuario con ratón: abre el menú en móvil, despliega el
 * grupo del enlace (si no es un enlace directo) y pulsa el enlace. Único sitio de las pruebas que
 * sabe en qué grupo está cada enlace (lo dice `GRUPOS_NAVEGACION`). Cuando lo que se prueba no es el
 * menú, basta con `page.goto(url(ruta))`.
 */
export async function irPorMenu(page: Page, titulo: string): Promise<void> {
  await abrirMenuMovil(page);
  const grupo = grupoDe(titulo);
  if (!grupo.directo) {
    const boton = menu(page).getByRole('button', { name: grupo.titulo });
    if ((await boton.getAttribute('aria-expanded')) !== 'true') await boton.click();
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
  }
  const enlace = menu(page).getByRole('link', { name: titulo, exact: true });
  await expect(enlace).toBeVisible();
  await enlace.click();
}

/** Lo mismo que `irPorMenu`, solo con el teclado (foco, Intro y Tab). */
export async function irPorMenuConTeclado(page: Page, titulo: string): Promise<void> {
  const botonMenu = page.getByRole('button', { name: 'Menú' });
  if (await botonMenu.isVisible()) {
    await botonMenu.focus();
    await page.keyboard.press('Enter');
  }
  const grupo = grupoDe(titulo);
  if (grupo.directo) {
    const enlace = menu(page).getByRole('link', { name: titulo, exact: true });
    await enlace.focus();
    await expect(enlace).toBeFocused();
  } else {
    const boton = menu(page).getByRole('button', { name: grupo.titulo });
    await boton.focus();
    await page.keyboard.press('Enter');
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
    for (const e of grupo.enlaces) {
      await page.keyboard.press('Tab');
      await expect(menu(page).getByRole('link', { name: e.titulo, exact: true })).toBeFocused();
      if (e.titulo === titulo) break;
    }
  }
  await page.keyboard.press('Enter');
}

/** Barra fija con la parte que se lee y el botón «Índice» (fase UX7). */
export const barraIndice = (page: Page, nombre = 'En esta página'): Locator =>
  page.getByRole('navigation', { name: `Índice: ${nombre}`, exact: true });

/**
 * Devuelve el índice de la página («En esta página» o el nombre que tenga): la línea de paradas o, en
 * móvil, la lista de la barra de abajo, que se abre con su botón.
 */
export async function abrirIndice(page: Page, nombre = 'En esta página'): Promise<Locator> {
  const linea = page.getByRole('navigation', { name: nombre, exact: true });
  if (await linea.isVisible()) return linea;
  const indice = barraIndice(page, nombre);
  const boton = indice.getByRole('button', { name: 'Índice', exact: true });
  if ((await boton.getAttribute('aria-expanded')) !== 'true') await boton.click();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await expect(indice.getByRole('link').first()).toBeVisible();
  return indice;
}

/**
 * Fase RT: abre todos los desplegables de apoyo («Cómo leerlo», «Definiciones»…), como hace quien
 * quiere leer el detalle. Para las pruebas que comprueban el contenido de lo plegado; el estado
 * inicial (todo cerrado) lo comprueba `e2e/plegables-rt.spec.ts`.
 */
export async function abrirPlegables(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const d of document.querySelectorAll<HTMLDetailsElement>('details[data-plegable]'))
      d.open = true;
    // Fase R17b: acordeones de «Fuentes» (botón con `aria-expanded` que controla un panel).
    for (const b of document.querySelectorAll<HTMLButtonElement>(
      'button[aria-expanded="false"][aria-controls]',
    )) {
      const panel = document.getElementById(b.getAttribute('aria-controls') ?? '');
      if (panel?.hasAttribute('data-plegable-panel')) b.click();
    }
  });
}

/**
 * Fase R17b: el bloque del modelo financiero de «Proyecciones» se descarga cuando hace falta. Abre la
 * pestaña «Gasto» o «Saldos y Fondo», lleva su encabezado (que está siempre) a la pantalla y espera a que el bloque
 * haya sustituido a su reserva.
 */
export async function cargarBloqueFinanciero(
  page: Page,
  parte: 'gasto' | 'saldos' = 'gasto',
): Promise<void> {
  const titulo = page.locator(`#${parte === 'gasto' ? ANCLA_FINANCIERO : ANCLA_SALDOS}`);
  await expect(titulo).toBeAttached();
  const panel = page.locator('[role="tabpanel"]', { has: titulo });
  if ((await panel.count()) > 0)
    await page.locator(`#${(await panel.getAttribute('aria-labelledby')) ?? ''}`).click();
  // En un solo paso: el bloque puede sustituir el encabezado de la reserva en cualquier momento.
  await titulo.evaluate((h) => {
    h.scrollIntoView();
  });
  await expect(page.getByText('Cargando el bloque financiero…')).toHaveCount(0, {
    timeout: 30_000,
  });
}

/**
 * Abre todos los desplegables y la tabla de datos de cada gráfico, para revisar la página con todo a
 * la vista.
 */
export async function abrirDesplegablesYTablas(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const d of document.querySelectorAll('details')) d.open = true;
    for (const b of document.querySelectorAll<HTMLElement>(
      'figure.grafico .grafico-boton--tabla[aria-expanded="false"]',
    ))
      b.click();
  });
  // Al abrirse, cada tabla mide si desborda y, si es así, admite el foco (`useAnchoDeTabla`): en
  // una página larga tarda unos fotogramas.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.querySelectorAll<HTMLElement>('.tabla-datos-desplazable')].filter(
            (t) => t.checkVisibility() && t.scrollWidth > t.clientWidth + 1 && t.tabIndex !== 0,
          ).length,
      ),
    )
    .toBe(0);
}

/** Abre los apartados plegados de «Hucha» (préstamos, transferencias, contraste…; fase UX10). */
export async function abrirApartados(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const d of document.querySelectorAll<HTMLDetailsElement>('details.plegable-apartado'))
      d.open = true;
  });
}

/** Comprueba la fila de botones de un gráfico: tabla, «Cómo leerlo», fuente, «Descargar» y «Ampliar». */
export async function comprobarFilaDeBotones(figura: Locator): Promise<void> {
  for (const nombre of [/^Tabla: /, /^Cómo leerlo: /, /^Fuentes?: /, /^Descargar: /, /^Ampliar: /])
    await expect(figura.getByRole('button', { name: nombre })).toHaveCount(1);
  await expect(figura.locator('.grafico-panel--tabla table')).toHaveCount(1);
  await expect(figura.locator('.etiquetas-tipo')).toBeVisible();
}

/**
 * «Calcula tu pensión» se abre con los datos en una frase (fase UX6): pasa al formulario, con todos los campos
 * a la vista. En la viudedad y la orfandad, que ya se abren en él, no hace nada.
 */
export async function verComoFormulario(page: Page): Promise<void> {
  const boton = page.getByRole('button', { name: 'Ver como formulario' });
  if ((await boton.count()) > 0) await boton.click();
}

/** Pulsa el botón de compartir de «Calcula tu pensión» y devuelve el enlace que ha copiado. */
export async function copiarEnlace(page: Page): Promise<string> {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copiar enlace con mis datos' }).click();
  await expect(page.getByText('Enlace copiado. Lleva los datos de tu simulación')).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
}

/**
 * Fase UX10: marca un país en el selector de «Otros sistemas», que está plegado. La selección va en la
 * dirección y la casilla se marca al cambiar esta, un instante después de pulsarla.
 */
export async function elegirPais(page: Page, nombre: string): Promise<void> {
  await page.locator('summary', { hasText: 'Elegir países' }).click();
  const casilla = page.getByRole('checkbox', { name: nombre });
  await casilla.click();
  await expect(casilla).toBeChecked();
}
