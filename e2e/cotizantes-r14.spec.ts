/**
 * Fase R14: «Cotizantes y pensionistas» con la serie larga de afiliados por pensión, los afiliados por
 * nacionalidad y el efecto sustitución. A 1360 y 390 px: los apartados diferidos se cargan al llegar a
 * ellos, no desbordan la página, «Fuentes» trae la cita que el cuerpo no muestra y axe no encuentra
 * violaciones con todo cargado.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { esperarPagina, url, vigilar, abrirPlegables } from './utilidades.ts';

const APARTADOS = ['serie-larga', 'nacionalidad', 'efecto-sustitucion'] as const;

async function abrir(page: Page): Promise<void> {
  await page.goto(url('/cotizantes-y-pensionistas'));
  await esperarPagina(page);
  await abrirPlegables(page);
}

async function cargarApartados(page: Page): Promise<void> {
  for (const id of APARTADOS) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await expect(
      page.locator(`section[aria-labelledby="${id}"] .sistemas-diferida figure`).first(),
    ).toBeVisible();
  }
  await abrirPlegables(page);
}

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

test.describe('«Cotizantes y pensionistas» (R14)', () => {
  test('los apartados diferidos se cargan al llegar a ellos, sin errores ni peticiones externas', async ({
    page,
  }) => {
    const registro = vigilar(page);
    const peticiones: string[] = [];
    page.on('request', (r) => peticiones.push(r.url()));
    await abrir(page);
    await page.waitForLoadState('networkidle');
    expect(peticiones.some((u) => /CuerpoSustitucion/.test(u))).toBe(false);
    await cargarApartados(page);
    expect(peticiones.some((u) => /CuerpoSustitucion/.test(u))).toBe(true);
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('la definición de la serie larga cita en «Fuentes» solo las fuentes, sin la nota literal', async ({
    page,
  }) => {
    await abrir(page);
    await cargarApartados(page);
    const def = page.locator('#definicion-afiliados-por-pension-serie-larga');
    await def.scrollIntoViewIfNeeded();
    await expect(def).not.toContainText('situaciones que generan obligación de cotizar');
    await def.getByRole('button', { name: /^Fuentes?:/ }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toBeVisible();
    await expect(dialogo).not.toContainText('situaciones que generan obligación de cotizar');
    await expect(dialogo.getByRole('link').first()).toBeVisible();
    await sinDesborde(page);
  });

  test('axe sin violaciones con todos los apartados cargados', async ({ page }) => {
    await abrir(page);
    await cargarApartados(page);
    const etiquetas = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
    const r = await new AxeBuilder({ page }).withTags(etiquetas).analyze();
    expect(
      r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
});
