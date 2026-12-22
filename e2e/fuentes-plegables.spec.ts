/**
 * Fase RT (3.ª tanda): «Fuentes» agrupa el catálogo en un desplegable cerrado por organismo. Cada
 * ancla (el índice «Organismos» y el enlace compartible `?organismo=`) abre su desplegable y lleva
 * hasta él; los títulos no desbordan a 360 px; axe sin infracciones con uno abierto. Fase R17b: el
 * desplegable es un acordeón (`<h2>` con un botón `aria-expanded` que controla el panel), que se abre
 * y se cierra con Intro y Espacio.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrirIndice, esperarPagina, url, vigilar } from './utilidades.ts';

test('«Fuentes»: un desplegable por organismo, cerrado, con nombre y número de fuentes', async ({
  page,
}) => {
  const registro = vigilar(page);
  await page.goto(url('/fuentes'));
  await esperarPagina(page);
  const botones = page.locator('h2[id^="org-"] > button.fue-resumen');
  expect(await botones.count()).toBeGreaterThan(3);
  expect(await page.locator('.fue-resumen[aria-expanded="true"]').count()).toBe(0);
  const primero = botones.first();
  const cuenta = page.locator(`#${(await primero.getAttribute('aria-describedby')) ?? ''}`);
  await expect(cuenta).toHaveText(/^\d+ fuentes?$/);
  const panel = page.locator(`#${(await primero.getAttribute('aria-controls')) ?? ''}`);
  await expect(panel.locator('a.fue-titulo').first()).toBeHidden();
  // Nombre accesible y estado: un botón dentro del encabezado de nivel 2.
  await expect(
    page.getByRole('heading', { level: 2 }).getByRole('button', { expanded: false }).first(),
  ).toBeVisible();
  // Teclado: Tab llega al botón, Intro abre, Espacio cierra; el foco se ve.
  await primero.focus();
  await expect(primero).toBeFocused();
  const contorno = await primero.evaluate((b) => getComputedStyle(b).outlineWidth);
  expect(parseFloat(contorno)).toBeGreaterThanOrEqual(3);
  await page.keyboard.press('Enter');
  await expect(primero).toHaveAttribute('aria-expanded', 'true');
  await expect(panel.locator('a.fue-titulo').first()).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(panel.locator('a').first()).toBeFocused();
  await primero.focus();
  await page.keyboard.press('Space');
  await expect(primero).toHaveAttribute('aria-expanded', 'false');
  await expect(panel.locator('a.fue-titulo').first()).toBeHidden();
  expect(registro.errores).toEqual([]);
  expect(registro.externas).toEqual([]);
});

test('«Fuentes»: el índice de organismos abre el desplegable y lleva hasta él', async ({
  page,
}) => {
  await page.goto(url('/fuentes'));
  await esperarPagina(page);
  const enlaces = (await abrirIndice(page, 'Organismos')).getByRole('link');
  const n = await enlaces.count();
  expect(n).toBeGreaterThan(3);
  for (const i of [n > 5 ? 5 : 1, n - 2]) {
    // La lista de la barra se cierra al elegir un organismo (fase UX7).
    await abrirIndice(page, 'Organismos');
    const enlace = enlaces.nth(i);
    const destino = (await enlace.getAttribute('href')) ?? '';
    await enlace.click();
    const encabezado = page.locator('h2[id^="org-"]').nth(i);
    await expect(encabezado).toBeInViewport();
    await expect(encabezado.locator('button')).toHaveAttribute('aria-expanded', 'true');
    expect(destino).not.toBe('');
  }
});

test('«Fuentes»: el enlace compartible abre solo el organismo pedido', async ({ page }) => {
  await page.goto(url('/fuentes?organismo=ine'));
  await esperarPagina(page);
  const ine = page.locator('#org-ine');
  await expect(ine.locator('button')).toHaveAttribute('aria-expanded', 'true');
  await expect(ine).toBeInViewport();
  await expect(ine).toBeFocused();
  await expect(page.locator('.fue-resumen[aria-expanded="true"]')).toHaveCount(1);
  await expect(page.locator('#org-ine-fuentes a.fue-titulo').first()).toBeVisible();
  const axe = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test('«Fuentes»: a 360 px los títulos de los desplegables no desbordan', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(url('/fuentes'));
  await esperarPagina(page);
  const r = await page.evaluate(() => ({
    ancho: document.documentElement.scrollWidth,
    resumenes: [...document.querySelectorAll<HTMLElement>('.fue-resumen')].filter(
      (s) => s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().right > innerWidth + 1,
    ).length,
  }));
  expect(r.ancho).toBeLessThanOrEqual(360);
  expect(r.resumenes).toBe(0);
});
