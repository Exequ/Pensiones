import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirPlegables, comprobarFuente, esperarPagina, url, vigilar } from './utilidades.ts';

/**
 * Fase RCG: contador de gasto público de la portada. Va antes de «Lo esencial»; Pensiones, Sanidad y
 * Educación se ven siempre, también en móvil y sin desplegar; la cifra crece con el reloj de la página
 * (reloj falso de Playwright), se detiene con la pestaña oculta, se actualiza cada diez segundos con
 * movimiento reducido y vuelve a cero al empezar el mes. No hay desbordes ni infracciones de axe a
 * 1360, 768, 390 y 360 px. Las cifras no se escriben aquí: las comprueban las pruebas de unidad.
 */

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** Las 15:15 de Madrid del 15 de diciembre de 2026 (CET, UTC+1). */
const T0 = Date.parse('2026-12-15T14:15:00Z');
const OBLIGATORIAS = ['Pensiones', 'Sanidad', 'Educación'];

async function abrirPortada(page: Page, hora: number = T0, congelar = true): Promise<void> {
  await page.clock.install({ time: hora });
  await page.goto(url('/'));
  await esperarPagina(page);
  await expect(page.locator('#contador-titulo')).toBeVisible();
  await page.waitForLoadState('networkidle');
  // Congela el reloj para avanzarlo a mano con `runFor` (axe necesita los temporizadores en marcha).
  if (congelar) await page.clock.pauseAt(hora + 30_000);
}

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

async function axe(page: Page, incluir: string): Promise<string[]> {
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).include(incluir).analyze();
  return r.violations.map(
    (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

/** Euros que enseña la cifra de una partida, como número. */
async function cifra(page: Page, id: string): Promise<number> {
  const texto = await page
    .locator(`[data-contador="${id}"]`)
    .evaluate((e) => e.getAttribute('data-valor') ?? '');
  return Number(texto.replace(/[^\d]/g, ''));
}

/** Euros por segundo que enseña el texto estático de una partida. */
async function ritmo(page: Page, id: string): Promise<number> {
  const texto = await page
    .locator(`li[data-partida="${id}"] .contador-ritmo`)
    .evaluate((e) => e.textContent);
  return Number(/^([\d.]+) euros por segundo/.exec(texto)?.[1]?.replace(/\./g, ''));
}

const IDS = ['pensiones', 'sanidad', 'educacion', 'defensa', 'transporte', 'idi', 'deuda'];

test.describe('portada: contador de gasto público (fase RCG)', () => {
  test('va antes de «Lo esencial» y del índice, y muestra siete partidas con su ritmo y su fuente', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirPortada(page);
    const bloque = page.locator('section.contador');
    await expect(
      bloque.getByRole('heading', { level: 2, name: 'Gasto público desde el 1 de diciembre' }),
    ).toBeVisible();
    expect(await bloque.evaluate((e) => e.closest('details') === null)).toBe(true);
    const orden = await bloque.evaluate((e) => {
      const esencial = document.querySelector('section.esencial');
      const indice = document.querySelector('#titulo-indice');
      const antes = (otro: Element | null): boolean =>
        otro !== null &&
        Boolean(e.compareDocumentPosition(otro) & Node.DOCUMENT_POSITION_FOLLOWING);
      return { esencial: antes(esencial), indice: antes(indice) };
    });
    expect(orden).toEqual({ esencial: true, indice: true });
    const filas = bloque.locator('li.contador-partida');
    await expect(filas).toHaveCount(7);
    for (let i = 0; i < 7; i++) {
      const fila = filas.nth(i);
      await expect(fila.locator('.contador-cifra')).toHaveAttribute('data-valor', /^[\d.]+\s€$/);
      await expect(fila.locator('.contador-cifra')).toHaveAttribute('aria-hidden', 'true');
      await expect(fila.locator('.contador-ritmo')).toHaveText(
        /^[\d.]+ euros por segundo, al ritmo de \d{4}$/,
      );
      await expect(fila.locator('.linea-fuente')).toHaveCount(1);
    }
    await expect(bloque.locator('[aria-live], [role="status"], [role="alert"]')).toHaveCount(0);
    await comprobarFuente(filas.first());
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('Pensiones, Sanidad y Educación se ven siempre, sin desplegar nada', async ({ page }) => {
    await abrirPortada(page);
    const bloque = page.locator('section.contador');
    for (const nombre of OBLIGATORIAS) {
      const titulo = bloque.getByRole('heading', { level: 3, name: nombre, exact: true });
      await expect(titulo, nombre).toBeVisible();
      expect(await titulo.evaluate((e) => e.closest('details') === null), nombre).toBe(true);
      const fila = bloque.locator('li.contador-partida', { hasText: nombre });
      await expect(fila.locator('.contador-cifra')).toBeVisible();
      await expect(fila.locator('.contador-ritmo')).toBeVisible();
    }
    const nombres = await bloque.locator('li.contador-partida h3').allTextContents();
    expect(nombres.slice(0, 3)).toEqual(OBLIGATORIAS);
    await expect(bloque.locator('details')).not.toHaveAttribute('open', '');
  });

  test('la cifra crece cada cinco segundos al ritmo que dice el texto', async ({ page }) => {
    await abrirPortada(page);
    for (const id of IDS) {
      const antes = await cifra(page, id);
      const r = await ritmo(page, id);
      await page.clock.runFor(5000);
      const despues = await cifra(page, id);
      // Cinco segundos al ritmo mostrado; el ritmo del texto va redondeado a euros y la cifra al euro.
      expect(despues - antes, id).toBeGreaterThanOrEqual(5 * r - 5 * 0.5 - 1);
      expect(despues - antes, id).toBeLessThanOrEqual(5 * r + 5 * 0.5 + 1);
    }
  });

  test('tras avanzar cinco segundos cambia el valor y no antes', async ({ page }) => {
    await abrirPortada(page);
    const antes = await cifra(page, 'pensiones');
    await page.clock.runFor(4000);
    expect(await cifra(page, 'pensiones')).toBe(antes);
    await page.clock.runFor(1000);
    expect(await cifra(page, 'pensiones')).toBeGreaterThan(antes);
  });

  test('con movimiento normal los dígitos que cambian ruedan; con movimiento reducido no hay animaciones', async ({
    page,
  }) => {
    await abrirPortada(page);
    await page.clock.runFor(5000);
    const animaciones = await page.evaluate(
      () =>
        document.querySelector('section.contador')?.getAnimations({ subtree: true }).length ?? 0,
    );
    expect(animaciones).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await esperarPagina(page);
    await page.clock.runFor(30_000);
    const reducido = await page.evaluate(() => document.getAnimations().length);
    expect(reducido).toBe(0);
    const transiciones = await page.evaluate(() =>
      [...document.querySelectorAll('section.contador *')].some((e) =>
        getComputedStyle(e)
          .transitionDuration.split(',')
          .some((d) => parseFloat(d) > 0),
      ),
    );
    expect(transiciones).toBe(false);
  });

  test('se detiene con la pestaña oculta y recupera el valor del reloj al volver', async ({
    page,
  }) => {
    await abrirPortada(page);
    const ocultar = (visible: boolean) =>
      page.evaluate((v) => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => (v ? 'visible' : 'hidden'),
        });
        document.dispatchEvent(new Event('visibilitychange'));
      }, visible);
    await page.clock.runFor(2000);
    const a = await cifra(page, 'pensiones');
    await ocultar(false);
    // El valor sale del reloj, así que lo que no se pinta es el aviso; con la pestaña oculta no hay
    // actualizaciones aunque pasen cinco segundos.
    await page.clock.runFor(5000);
    expect(await cifra(page, 'pensiones')).toBe(a);
    await ocultar(true);
    // Al volver salta al valor actual sin animar el recorrido.
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    const b = await cifra(page, 'pensiones');
    expect(b - a).toBeGreaterThanOrEqual(5 * (await ritmo(page, 'pensiones')) - 10);
  });

  test('con movimiento reducido se actualiza cada diez segundos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrirPortada(page);
    await page.clock.runFor(1000);
    const a = await cifra(page, 'sanidad');
    await page.clock.runFor(5000);
    expect(await cifra(page, 'sanidad')).toBe(a);
    await page.clock.runFor(6000);
    const b = await cifra(page, 'sanidad');
    expect(b).toBeGreaterThan(a);
    const r = await ritmo(page, 'sanidad');
    // Se ha saltado al reloj, no se ha sumado un solo tic.
    expect(b - a).toBeGreaterThanOrEqual(10 * r - 10);
  });

  test('a las 00:00 de Madrid del día 1 vuelve a cero y cambia el título', async ({ page }) => {
    // Minuto y medio antes de la medianoche del 31 de diciembre en Madrid (22:58:30 UTC). El reloj no
    // puede ser anterior a la descarga de los datos, que los valida.
    const antesDeMedianoche = Date.parse('2026-12-31T22:58:30Z');
    await abrirPortada(page, antesDeMedianoche);
    const bloque = page.locator('section.contador');
    await expect(bloque.locator('h2')).toHaveText('Gasto público desde el 1 de diciembre');
    const casiUnMes = await cifra(page, 'pensiones');
    const r = await ritmo(page, 'pensiones');
    // Casi todo el mes de diciembre, al ritmo de pensiones.
    expect(casiUnMes).toBeGreaterThan(30 * 86_400 * r);
    await page.clock.runFor(60_000);
    await expect(bloque.locator('h2')).toHaveText('Gasto público desde el 1 de enero');
    expect(await cifra(page, 'pensiones')).toBeLessThan(40 * r);
  });

  test('el desplegable de definiciones está cerrado, se abre con el teclado y trae las definiciones', async ({
    page,
  }) => {
    await abrirPortada(page);
    const plegable = page.locator('section.contador details');
    await expect(plegable).toHaveCount(1);
    await expect(plegable).not.toHaveAttribute('open', '');
    const resumen = plegable.locator('summary').first();
    await expect(resumen).toHaveText('Definiciones y límites');
    await resumen.focus();
    await page.keyboard.press('Enter');
    await expect(plegable).toHaveAttribute('open', '');
    for (const titulo of [
      'Cómo se calcula',
      'Pensiones',
      'Sanidad y Educación',
      'Defensa',
      'Transporte',
      'I+D',
      'Intereses de la deuda',
    ]) {
      await expect(plegable.getByRole('heading', { level: 3, name: titulo })).toBeVisible();
    }
    await expect(plegable).toContainText('lo contaría dos veces');
    await expect(plegable).toContainText('OTAN');
    await expect(plegable).toContainText('Las filas se solapan y no se suman');
  });

  for (const ancho of [1360, 768, 390, 360]) {
    test(`axe sin infracciones y sin desborde a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      // Un día antes de acabar el mes: las cifras más largas del contador.
      await abrirPortada(page, Date.parse('2026-12-31T21:00:00Z'), false);
      await sinDesborde(page);
      expect(await axe(page, 'section.contador')).toEqual([]);
      await abrirPlegables(page);
      await sinDesborde(page);
      expect(await axe(page, 'section.contador')).toEqual([]);
    });
  }
});
