/**
 * Fase UX8e: «Otros sistemas» en pestañas. A 1360 y 390 px (los dos proyectos de Playwright): cada
 * pestaña tiene su dirección y sigue al recargar; los apartados de la demás están en la página, ocultos,
 * y el índice lleva a ellos; el selector de países es común; no desborda y pasa axe en cada pestaña.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { barraIndice, esperarPagina, url, vigilar } from './utilidades.ts';

const PESTANAS = [
  {
    nombre: 'Gasto en pensiones',
    consulta: '',
    ids: ['gasto', 'perimetro', 'cotizaciones-y-gasto'],
  },
  { nombre: 'Edad de jubilación', consulta: '?pestana=edad', ids: ['edad', 'edad-espana'] },
  {
    nombre: 'Tasa de reposición teórica',
    consulta: '?pestana=reposicion',
    ids: ['reposicion', 'reposicion-supuestos', 'reposicion-sensibilidad', 'reposicion-espana'],
  },
  {
    nombre: 'Cómo se organizan los sistemas',
    consulta: '?pestana=organizacion',
    ids: ['estructura', 'fichas', 'principios', 'ajuste', 'fondos'],
  },
] as const;

async function abrir(page: Page, consulta = ''): Promise<void> {
  await page.goto(url(`/otros-sistemas${consulta}`));
  await esperarPagina(page);
}

const panelVisible = (page: Page) => page.locator('[role="tabpanel"]:not([hidden])');

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

test.describe('«Otros sistemas» en pestañas', () => {
  test('cada pestaña muestra lo suyo, con su dirección, y sigue al recargar', async ({ page }) => {
    const registro = vigilar(page);
    await abrir(page);
    for (const p of PESTANAS) {
      const pestana = page.getByRole('tab', { name: p.nombre });
      await pestana.click();
      await expect(pestana).toHaveAttribute('aria-selected', 'true');
      await expect(page).toHaveURL(
        new RegExp(`#/otros-sistemas${p.consulta.replace('?', '\\?')}$`),
      );
      await expect(panelVisible(page)).toHaveCount(1);
      for (const id of p.ids) await expect(panelVisible(page).locator(`#${id}`)).toBeVisible();
      await sinDesborde(page);
    }
    await page.reload();
    await esperarPagina(page);
    await expect(page.getByRole('tab', { name: 'Cómo se organizan los sistemas' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('el enlace antiguo abre la primera pestaña, con todos los apartados en la página', async ({
    page,
  }) => {
    await abrir(page);
    await expect(page.getByRole('tab', { name: 'Gasto en pensiones' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#comparar')).toBeVisible();
    for (const id of PESTANAS.flatMap((p) => p.ids)) {
      // Los `h3` de los apartados de carga diferida no son de esta lista: estos están desde el principio.
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });

  test('el índice lleva a un apartado de otra pestaña y la abre', async ({ page }) => {
    await abrir(page);
    await page.locator('#cotizaciones-y-gasto').scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 600);
    // Lo de las demás pestañas está en la barra fija, bajo «Otros apartados».
    const indice = barraIndice(page);
    await indice.getByRole('button', { name: 'Índice', exact: true }).click();
    await indice.getByRole('link', { name: 'Fondos colchón' }).click();
    await expect(page.getByRole('tab', { name: 'Cómo se organizan los sistemas' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#fondos')).toBeInViewport();
    await expect(page.locator('#fondos')).toBeFocused();
  });

  test('el selector de países se aplica a las demás pestañas', async ({ page }) => {
    await abrir(page);
    await page.getByRole('checkbox', { name: 'Polonia' }).check();
    await page.getByRole('tab', { name: 'Cómo se organizan los sistemas' }).click();
    await expect(page.getByRole('heading', { level: 3, name: 'Polonia' })).toBeVisible();
  });

  for (const p of PESTANAS) {
    test(`axe sin violaciones en «${p.nombre}»`, async ({ page }) => {
      await abrir(page, p.consulta);
      await page.waitForLoadState('networkidle');
      const r = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });
  }
});
