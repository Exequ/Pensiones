/**
 * Fase RBC: brecha contributiva comparada en «Otros sistemas». A 1360 y 390 px (los dos proyectos de
 * Playwright): el apartado se carga al llegar a él, da la conclusión de España primero, pinta el gráfico
 * de barras con su tabla, una línea por país con su mecanismo de ajuste y la tabla del Ageing Report, no
 * desborda la página y pasa axe con el desplegable «Qué entra en cada país» abierto.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirPlegables, esperarPagina, url, vigilar } from './utilidades.ts';

const ID = 'cotizaciones-y-gasto';
const SECCION = `section[aria-labelledby="${ID}"]`;

async function abrir(page: Page): Promise<void> {
  await page.goto(url('/otros-sistemas'));
  await esperarPagina(page);
  await page.locator(`#${ID}`).scrollIntoViewIfNeeded();
  await expect(
    page
      .locator(SECCION)
      .getByRole('table', { name: /Cotizaciones, gasto contributivo y diferencia por país/ }),
  ).toBeVisible();
  await abrirPlegables(page);
}

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

test.describe('«Otros sistemas»: brecha contributiva comparada (RBC)', () => {
  test('el apartado da la conclusión, el gráfico, la tabla, los mecanismos y el Ageing Report', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrir(page);
    const seccion = page.locator(SECCION);
    await expect(seccion.locator('h2')).toHaveText(
      '¿Cuánto del gasto en pensiones contributivas pagan las cotizaciones en otros países?',
    );
    await expect(seccion).toContainText('En España, las cotizaciones pagan el');
    await expect(seccion.locator('figure svg').first()).toBeVisible();
    const tabla = seccion.getByRole('table', {
      name: /Cotizaciones, gasto contributivo y diferencia por país/,
    });
    await expect(tabla.locator('tbody tr')).toHaveCount(5);
    await expect(seccion.locator('ul').first().locator(':scope > li')).toHaveCount(5);
    await expect(seccion.getByRole('table', { name: /Gasto en pensiones/ })).toBeAttached();
    await expect(seccion).toContainText('Según Itinerari Previdenziali');
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('«Fuentes» de la tabla nombra el informe, sin cita ni página', async ({ page }) => {
    await abrir(page);
    const boton = page
      .locator(SECCION)
      .getByRole('button', { name: /^Fuentes?: Cotizaciones, gasto contributivo/ });
    await boton.scrollIntoViewIfNeeded();
    await boton.click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toContainText('Itinerari Previdenziali');
    await expect(dialogo).not.toContainText('Ubicación en el documento');
    await expect(dialogo).not.toContainText('página');
    await sinDesborde(page);
    await dialogo.getByRole('button', { name: 'Cerrar' }).click();
    await expect(dialogo).toBeHidden();
  });

  test('axe sin violaciones con el apartado cargado y los desplegables abiertos', async ({
    page,
  }) => {
    await abrir(page);
    const etiquetas = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
    const r = await new AxeBuilder({ page }).include(SECCION).withTags(etiquetas).analyze();
    expect(
      r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
});
