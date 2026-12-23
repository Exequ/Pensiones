import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { abrirPlegables, comprobarFuente, esperarPagina, url, vigilar } from './utilidades.ts';

/**
 * Fase RN: la sección «¿Quién recibe más dinero no cotizado?» de «Cobrado frente a cotizado» y la
 * tarjeta «Las pensiones sirven para ayudar a los más necesitados» de «Mitos y realidades». Se ven sin
 * desplegar, el gráfico no desborda ni cruza sus etiquetas, el enlace de la tarjeta lleva a la sección,
 * y no hay errores, peticiones externas ni infracciones de axe (con los desplegables abiertos) a 1360 y
 * 390 px (los dos proyectos de Playwright) y, además, a 768 y 360 px. Las cifras no se escriben aquí:
 * las comprueban las pruebas de unidad.
 */

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const RUTA_COBRADO = '/cobrado-frente-a-cotizado';
const RUTA_MITOS = '/mitos-y-realidades';
const SECCION = '#cc-no-cotizado';
const TARJETA = '#pensiones-ayudan-a-los-mas-necesitados';

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

async function axe(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

/** Cada texto del gráfico cabe en el lienzo y no toca ninguna barra. */
async function comprobarEtiquetas(svg: Locator): Promise<void> {
  const problemas = await svg.evaluate((el) => {
    const lienzo = el.getBoundingClientRect();
    const barras = [...el.querySelectorAll('rect')].map((r) => r.getBoundingClientRect());
    const textos = [...el.querySelectorAll('text')].filter((t) => t.textContent.trim() !== '');
    const salida: string[] = [];
    if (barras.length === 0 || textos.length === 0) salida.push('sin barras o sin etiquetas');
    for (const t of textos) {
      const c = t.getBoundingClientRect();
      const nombre = t.textContent.slice(0, 30);
      if (c.left < lienzo.left - 0.5 || c.right > lienzo.right + 0.5)
        salida.push(`«${nombre}» sale del lienzo por los lados`);
      if (c.right > window.innerWidth + 0.5) salida.push(`«${nombre}» sale de la ventana`);
      for (const b of barras) {
        if (c.left < b.right && c.right > b.left && c.top < b.bottom && c.bottom > b.top)
          salida.push(`«${nombre}» se cruza con una barra`);
      }
    }
    return salida;
  });
  expect(problemas).toEqual([]);
}

async function abrirCobrado(page: Page): Promise<void> {
  await page.goto(url(RUTA_COBRADO));
  await esperarPagina(page);
  await expect(page.locator(SECCION)).toBeVisible();
}

async function abrirMitos(page: Page): Promise<void> {
  await page.goto(url(RUTA_MITOS));
  await esperarPagina(page);
  await expect(page.locator(`${TARJETA}-titulo`)).toBeAttached();
}

test.describe('«¿Quién recibe más dinero no cotizado?» (fase RN)', () => {
  test('se ve sin desplegar, con las tres lecturas, el gráfico y la tabla alternativa', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirCobrado(page);
    const seccion = page.getByRole('region', { name: '¿Quién recibe más dinero no cotizado?' });
    expect(await seccion.evaluate((e) => e.closest('details') === null)).toBe(true);
    for (const id of ['cc-nc-frase', 'cc-nc-por-euro', 'cc-nc-total'])
      await expect(page.getByTestId(id)).toBeVisible();
    await expect(page.getByTestId('cc-nc-frase')).not.toContainText(/en promedio/i);
    await expect(page.getByTestId('cc-nc-total')).toContainText('no recibe dinero no cotizado');
    await expect(seccion.locator('figure')).toHaveCount(1);
    await expect(seccion.locator('figure table')).toHaveCount(1);
    await comprobarEtiquetas(seccion.locator('figure svg[class^="plot-"]').first());
    await comprobarFuente(seccion.locator('figure'));
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  for (const ancho of [1360, 768, 390, 360]) {
    test(`axe sin violaciones y sin desborde a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await abrirCobrado(page);
      await sinDesborde(page);
      await abrirPlegables(page);
      await sinDesborde(page);
      expect(await axe(page)).toEqual([]);
    });
  }
});

test.describe('tarjeta «Las pensiones sirven para ayudar a los más necesitados» (fase RN)', () => {
  test('la respuesta se ve sin abrir nada, el ejemplo y la tabla, al abrirla, y el enlace lleva a la sección', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirMitos(page);
    const tarjeta = page.locator(TARJETA);
    await tarjeta.scrollIntoViewIfNeeded();
    await expect(tarjeta.getByRole('heading', { level: 2 })).toHaveText(
      '«Las pensiones sirven para ayudar a los más necesitados.»',
    );
    await expect(tarjeta.locator('.mito-respuesta')).toContainText(/^En su mayor parte, no\./);
    await tarjeta.locator('h2 > button').click();
    await expect(tarjeta.getByTestId('mn-resumen')).toBeVisible();
    await expect(tarjeta.getByTestId('mn-ejemplo')).toBeVisible();
    await expect(tarjeta.getByTestId('mn-redistribucion')).toBeVisible();
    await expect(tarjeta.locator('.mito-tabla table')).toBeVisible();
    // La confianza del modelo va solo en el desplegable.
    await expect(tarjeta.locator('.mito-respuesta')).not.toContainText(/confianza/i);
    await expect(tarjeta.getByTestId('mn-resumen')).not.toContainText(/confianza/i);
    await expect(tarjeta.getByTestId('mn-ejemplo')).not.toContainText(/confianza/i);
    await sinDesborde(page);
    await tarjeta
      .getByRole('link', { name: /¿Quién recibe más dinero no cotizado\?/ })
      .first()
      .click();
    await expect(page).toHaveURL(/cobrado-frente-a-cotizado/);
    await expect(page.locator(SECCION)).toBeVisible();
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  for (const ancho of [1360, 768, 390, 360]) {
    test(`axe sin violaciones y sin desborde a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await abrirMitos(page);
      await sinDesborde(page);
      await abrirPlegables(page);
      await sinDesborde(page);
      expect(await axe(page)).toEqual([]);
    });
  }
});
