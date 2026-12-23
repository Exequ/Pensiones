/**
 * «Fuentes» (fase UX9c, propuesta H7): una tabla corta de organismos; cada fila abre su lista en el
 * sitio y un campo de texto la filtra. El enlace compartible `?organismo=` abre su organismo y lleva
 * hasta él. El botón de cada fila se maneja con Intro y Espacio; nada desborda a 360 px; axe sin
 * infracciones con un organismo abierto.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { esperarPagina, url, vigilar } from './utilidades.ts';

const axe = async (page: Page) =>
  (
    await new AxeBuilder({ page })
      .include('main')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
  ).violations.map((v) => v.id);

test('«Fuentes»: una fila por organismo, cerrada, con nombre y número de fuentes', async ({
  page,
}) => {
  const registro = vigilar(page);
  await page.goto(url('/fuentes'));
  await esperarPagina(page);
  const botones = page.locator('.fue-tabla th[id^="org-"] > button.fue-resumen');
  expect(await botones.count()).toBeGreaterThan(3);
  expect(await page.locator('.fue-resumen[aria-expanded="true"]').count()).toBe(0);
  const primero = botones.first();
  const cuenta = page.locator(`#${(await primero.getAttribute('aria-describedby')) ?? ''}`);
  await expect(cuenta).toHaveText(/^\d+ fuentes?$/);
  const panel = page.locator(`#${(await primero.getAttribute('aria-controls')) ?? ''}`);
  await expect(panel.locator('a.fue-titulo').first()).toBeHidden();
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

test('«Fuentes»: el filtro por texto deja a la vista lo que coincide', async ({ page }) => {
  await page.goto(url('/fuentes'));
  await esperarPagina(page);
  const total = await page.locator('a.fue-titulo').count();
  const organismos = await page.locator('tbody.fue-organismo').count();
  const campo = page.getByRole('searchbox', { name: /Filtrar/ });
  await campo.fill('eurostat');
  await expect(page.locator('tbody.fue-organismo:visible').first()).toBeVisible();
  expect(await page.locator('tbody.fue-organismo:visible').count()).toBeLessThan(organismos);
  await expect(page.getByRole('status')).toHaveText(/^Se muestran? \d/);
  await campo.fill('mortalidad');
  await expect(page.locator('#org-ine button')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#org-ine-fuentes a.fue-titulo:visible').first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await campo.fill('zzzz');
  await expect(page.getByRole('status')).toHaveText('Ninguna fuente coincide con «zzzz».');
  await expect(page.locator('tbody.fue-organismo:visible')).toHaveCount(0);
  await campo.fill('');
  await expect(page.locator('tbody.fue-organismo:visible')).toHaveCount(organismos);
  await expect(page.locator('a.fue-titulo')).toHaveCount(total);
  await expect(page.locator('.fue-resumen[aria-expanded="true"]')).toHaveCount(0);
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
  expect(await axe(page)).toEqual([]);
});

test('«Fuentes»: a 360 px no desborda, ni cerrada ni con todo abierto', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(url('/fuentes'));
  await esperarPagina(page);
  const desborde = () =>
    page.evaluate(() => ({
      ancho: document.documentElement.scrollWidth,
      fuera: [...document.querySelectorAll<HTMLElement>('.fue-resumen, .fue-fuente a')].filter(
        (s) => s.getBoundingClientRect().right > innerWidth + 1,
      ).length,
    }));
  expect((await desborde()).ancho).toBeLessThanOrEqual(360);
  await page.getByRole('button', { name: 'Abrir todos los desplegables' }).click();
  await expect(page.locator('.fue-resumen[aria-expanded="false"]')).toHaveCount(0);
  const r = await desborde();
  expect(r.ancho).toBeLessThanOrEqual(360);
  expect(r.fuera).toBe(0);
});
