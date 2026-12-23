/**
 * Fase R10b: «Otros sistemas» ampliado. A 1360 y 390 px (los dos proyectos de Playwright): los apartados de
 * carga diferida se cargan al llegar a ellos, sus tablas se ven sin desbordar la página, «Fuentes» trae la
 * cita y la ubicación que el cuerpo no muestra, y una pasada de axe con todos los apartados cargados.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { esperarPagina, url, vigilar, abrirPlegables } from './utilidades.ts';

const APARTADOS = ['perimetro', 'fichas', 'principios', 'ajuste', 'fondos'] as const;

async function abrir(page: Page): Promise<void> {
  await page.goto(url('/otros-sistemas'));
  await esperarPagina(page);
  await abrirPlegables(page);
}

/** Fase UX8e: el perímetro está en la primera pestaña y los demás apartados, en la de organización. */
async function abrirPestanaDe(page: Page, id: (typeof APARTADOS)[number]): Promise<void> {
  const nombre = id === 'perimetro' ? 'Gasto en pensiones' : 'Cómo se organizan los sistemas';
  const pestana = page.getByRole('tab', { name: nombre });
  await pestana.click();
  // El panel se muestra un instante después: hasta entonces no hay adonde desplazarse.
  await expect(
    page.locator(`#${(await pestana.getAttribute('aria-controls')) ?? ''}`),
  ).not.toHaveAttribute('hidden');
}

async function cargarApartados(page: Page): Promise<void> {
  for (const id of APARTADOS) {
    await abrirPestanaDe(page, id);
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await expect(
      page.locator(`section[aria-labelledby="${id}"] .sistemas-diferida table`).first(),
    ).toBeAttached();
  }
  // Fase UX10: la tabla de una comparativa está plegada bajo ella.
  await abrirPlegables(page);
}

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

test.describe('«Otros sistemas» ampliado (R10b)', () => {
  test('al cargar la página los apartados diferidos no han descargado sus datos y al llegar a ellos aparecen sus tablas', async ({
    page,
  }) => {
    const registro = vigilar(page);
    const peticiones: string[] = [];
    page.on('request', (r) => peticiones.push(r.url()));
    await abrir(page);
    await page.waitForLoadState('networkidle');
    expect(peticiones.some((u) => /CuerpoFichas|CuerpoFondos/.test(u))).toBe(false);
    for (const id of APARTADOS) await expect(page.locator(`#${id}`)).toHaveCount(1);
    await cargarApartados(page);
    expect(peticiones.some((u) => /CuerpoFichas/.test(u))).toBe(true);
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('el perímetro, las cinco preguntas y el ajuste automático tienen la forma pedida', async ({
    page,
  }) => {
    await abrir(page);
    await cargarApartados(page);
    const perimetro = page.locator('section[aria-labelledby="perimetro"] table').first();
    await expect(perimetro.locator('tbody tr')).toHaveCount(8);
    await expect(perimetro.locator('thead th')).toHaveText([
      'Qué se mira',
      'ESSPROS (Eurostat)',
      'Ageing Report (Comisión Europea)',
      'OCDE',
    ]);
    await expect(page.locator('section[aria-labelledby="principios"] tbody tr')).toHaveCount(5);
    await expect(page.locator('section[aria-labelledby="ajuste"] tbody tr')).toHaveCount(5);
    await expect(page.locator('section[aria-labelledby="fondos"]')).toContainText(
      'Tercer trimestre de 2034',
    );
    await expect(page.locator('section[aria-labelledby="fondos"]')).toContainText(
      'Hipótesis intermedias',
    );
    await sinDesborde(page);
  });

  test('«Fuentes» de una ficha nombra la fuente; la cita y la ubicación no se ven (quedan en /data)', async ({
    page,
  }) => {
    await abrir(page);
    await cargarApartados(page);
    const suecia = page.locator('article[aria-label="Ficha de Suecia"]');
    await suecia.scrollIntoViewIfNeeded();
    await expect(suecia).not.toContainText('notionally defined contribution');
    const boton = suecia.getByRole('button', { name: /^Fuentes?: Ficha de Suecia/ });
    await boton.click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toBeVisible();
    await expect(dialogo).not.toContainText('notionally defined contribution');
    await expect(dialogo).not.toContainText('Ubicación en el documento');
    await expect(dialogo.getByRole('link').first()).toBeVisible();
    await sinDesborde(page);
    await dialogo.getByRole('button', { name: 'Cerrar' }).click();
    await expect(dialogo).toBeHidden();
  });

  test('una definición del glosario cita su fuente sin la cita literal en «Fuentes»', async ({
    page,
  }) => {
    await abrir(page);
    await abrirPestanaDe(page, 'fichas');
    const def = page.locator('#definicion-reparto');
    await def.scrollIntoViewIfNeeded();
    await def.getByRole('button', { name: /^Fuentes?:/ }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toBeVisible();
    await expect(dialogo).not.toContainText('fördelningssystem');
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
