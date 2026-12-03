/**
 * Fase RT (3.ª tanda): «Fuentes» agrupa el catálogo en un desplegable cerrado por organismo. Cada
 * ancla (el índice «Organismos» y el enlace compartible `?organismo=`) abre su desplegable y lleva
 * hasta él; los títulos no desbordan a 360 px; axe sin infracciones con uno abierto.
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
  const plegables = page.locator('details.fue-plegable');
  expect(await plegables.count()).toBeGreaterThan(3);
  expect(await page.locator('details.fue-plegable[open]').count()).toBe(0);
  await expect(plegables.first().locator('summary')).toContainText(/\d+ fuentes?/);
  await expect(plegables.first().locator('a.fue-titulo').first()).toBeHidden();
  expect(registro.errores).toEqual([]);
  expect(registro.externas).toEqual([]);
});

test('«Fuentes»: el índice de organismos abre el desplegable y lleva hasta él', async ({
  page,
}) => {
  await page.goto(url('/fuentes'));
  await esperarPagina(page);
  const indice = await abrirIndice(page, 'Organismos');
  const enlaces = indice.getByRole('link');
  const n = await enlaces.count();
  expect(n).toBeGreaterThan(3);
  for (const i of [n > 5 ? 5 : 1, n - 2]) {
    const enlace = enlaces.nth(i);
    const destino = (await enlace.getAttribute('href')) ?? '';
    await enlace.click();
    const encabezado = page.locator('h2[id^="org-"]').nth(i);
    await expect(encabezado).toBeInViewport();
    await expect(encabezado.locator('xpath=ancestor::details[1]')).toHaveAttribute('open', '');
    expect(destino).not.toBe('');
  }
});

test('«Fuentes»: el enlace compartible abre solo el organismo pedido', async ({ page }) => {
  await page.goto(url('/fuentes?organismo=ine'));
  await esperarPagina(page);
  const ine = page.locator('#org-ine');
  await expect(ine.locator('xpath=ancestor::details[1]')).toHaveAttribute('open', '');
  await expect(ine).toBeInViewport();
  await expect(ine).toBeFocused();
  await expect(page.locator('details.fue-plegable[open]')).toHaveCount(1);
  await expect(
    ine.locator('xpath=ancestor::details[1]').locator('a.fue-titulo').first(),
  ).toBeVisible();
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
