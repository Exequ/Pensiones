/**
 * Fase RC: «Escala del gasto en pensiones». Las dos pestañas, el enlace compartible con año y
 * división, el teclado en las pestañas, los cuerpos diferidos, sin desbordes, sin peticiones externas
 * y axe sin violaciones en cada pestaña, a 1360 y 390 px.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { esperarPagina, url, vigilar } from './utilidades.ts';

async function abrir(page: Page, ruta = '/escala-del-gasto'): Promise<void> {
  await page.goto(url(ruta));
  await esperarPagina(page);
  await page.getByRole('table').first().waitFor();
}

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('«Escala del gasto en pensiones» (RC)', () => {
  test('carga la primera pestaña con las diez divisiones por código, sin errores ni peticiones externas', async ({
    page,
  }) => {
    const registro = vigilar(page);
    const peticiones: string[] = [];
    page.on('request', (r) => peticiones.push(r.url()));
    await abrir(page);
    const filas = page.getByRole('table', { name: /por división/ }).getByRole('row');
    await expect(filas).toHaveCount(11);
    const codigos = await page
      .getByRole('table', { name: /por división/ })
      .getByRole('rowheader')
      .allTextContents();
    expect(codigos).toEqual([...codigos].sort());
    expect(peticiones.some((u) => /CuerpoRecaudacion/.test(u))).toBe(false);
    await expect(page.getByLabel('División', { exact: true })).toHaveValue('todas');
    await expect(page.getByText(/Incluye las pensiones del denominador/)).toHaveCount(1);
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('el enlace compartible fija año y división y los selectores actualizan la dirección', async ({
    page,
  }) => {
    await abrir(page, '/escala-del-gasto?anio=2020&concepto=GF10');
    await expect(page.getByLabel('Año', { exact: true })).toHaveValue('2020');
    await expect(page.getByLabel('División', { exact: true })).toHaveValue('GF10');
    await expect(page.getByRole('table', { name: /por división/ }).getByRole('row')).toHaveCount(2);
    await page.getByLabel('División', { exact: true }).selectOption('GF01');
    await expect(page).toHaveURL(/concepto=GF01/);
    await page.reload();
    await esperarPagina(page);
    await expect(page.getByLabel('División', { exact: true })).toHaveValue('GF01');
  });

  test('las pestañas se manejan con el teclado y la segunda carga su cuerpo al elegirla', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrir(page);
    const primera = page.getByRole('tab', { name: /Gasto anual en tiempo de pensiones/ });
    await primera.focus();
    await page.keyboard.press('ArrowRight');
    const segunda = page.getByRole('tab', { name: /Saldo sobre los ingresos por un impuesto/ });
    await expect(segunda).toHaveAttribute('aria-selected', 'true');
    await expect(segunda).toBeFocused();
    const tabla = page.getByRole('table', { name: /porcentaje de los ingresos por impuestos/ });
    await expect(tabla).toBeVisible();
    await expect(page).toHaveURL(/pestana=recaudacion/);
    await expect(tabla.getByText('No convertible').first()).toBeVisible();
    await page.keyboard.press('Home');
    await expect(primera).toHaveAttribute('aria-selected', 'true');
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
  });

  test('el importe propio da el mismo resultado sin guardar nada', async ({ page }) => {
    await abrir(page);
    await page.getByLabel('Importe anual (euros)').fill('abc');
    await expect(page.getByText(/El importe no es válido/)).toBeVisible();
    await page.getByLabel('Importe anual (euros)').fill('0');
    await expect(page.getByText(/a 0 días, 0 horas y 0 minutos/)).toBeVisible();
    const guardado = await page.evaluate(() => localStorage.length + sessionStorage.length);
    expect(guardado).toBe(0);
  });

  test('«Fuentes» de la tabla no trae el rótulo de la división', async ({ page }) => {
    await abrir(page);
    const linea = page.locator('.escala-cuerpo > .linea-fuente').first();
    await linea.getByRole('button', { name: /^Fuentes?/ }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toBeVisible();
    await expect(dialogo).not.toContainText('Social protection');
    await expect(dialogo.getByRole('link').first()).toBeVisible();
    await sinDesborde(page);
  });

  for (const pestana of ['tiempo', 'recaudacion']) {
    test(`axe sin violaciones en la pestaña «${pestana}»`, async ({ page }) => {
      await abrir(page, `/escala-del-gasto?pestana=${pestana}`);
      const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });
  }
});
