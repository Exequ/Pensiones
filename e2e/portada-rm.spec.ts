import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirPlegables, comprobarFuente, esperarPagina, url, vigilar } from './utilidades.ts';

/**
 * Fase RM: bloque «Lo esencial» de la portada y línea nueva de la tarjeta del déficit en «Mitos y
 * realidades». Se ve sin desplegar, cada cifra lleva su enlace y su fuente, el desplegable «Por qué lo
 * decimos» está cerrado y se abre con el teclado, y no hay desbordes ni infracciones de axe a 1360,
 * 768, 390 y 360 px. Las cifras no se escriben aquí: las comprueban las pruebas de unidad.
 */

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const TARJETA_DEFICIT = '#sistema-en-deficit';

async function abrirPortada(page: Page): Promise<void> {
  await page.goto(url('/'));
  await esperarPagina(page);
  await expect(page.locator('#esencial-titulo')).toBeVisible();
  await page.waitForLoadState('networkidle');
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

test.describe('portada: bloque «Lo esencial» (fase RM)', () => {
  test('se ve sin desplegar, antes del índice, con cuatro cifras con enlace y fuente', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirPortada(page);
    const bloque = page.locator('section.esencial');
    await expect(
      bloque.getByRole('heading', {
        level: 2,
        name: 'Tu pensión futura no está garantizada por lo que cotizas',
      }),
    ).toBeVisible();
    // El bloque no está dentro de ningún desplegable y va antes del índice de secciones.
    expect(await bloque.evaluate((e) => e.closest('details') === null)).toBe(true);
    const antesDelIndice = await bloque.evaluate((e) => {
      const indice = document.querySelector('#titulo-indice');
      return (
        indice !== null &&
        Boolean(e.compareDocumentPosition(indice) & Node.DOCUMENT_POSITION_FOLLOWING)
      );
    });
    expect(antesDelIndice).toBe(true);
    const cifras = bloque.locator('li.esencial-cifra');
    await expect(cifras).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const cifra = cifras.nth(i);
      await expect(cifra.locator('.esencial-titular')).toBeVisible();
      await expect(cifra.locator('.esencial-titular')).toHaveText(/\d/);
      await expect(cifra.locator('.esencial-enlace a')).toHaveAttribute('href', /^#\/[a-z-]+/);
      await expect(cifra.locator('.linea-fuente')).toHaveCount(1);
    }
    // Fase RM3: la cuarta cifra da solo el aumento de la diferencia, sin el nivel de ningún año.
    // Fase RV3: el titular es el número con su sujeto y se lee solo; debajo va el resto de la frase.
    await expect(cifras.nth(0).locator('.esencial-titular')).toHaveText(
      /^\d+,\d\s%\sdel gasto en prestaciones contributivas de \d{4}$/,
    );
    await expect(cifras.nth(1).locator('.esencial-titular')).toHaveText(
      /^\d+ leyes y decretos-leyes$/,
    );
    await expect(cifras.nth(2).locator('.esencial-titular')).toHaveText(
      /^\d+,\d{2} a \d+,\d{2} euros cobrados por cada euro cotizado$/,
    );
    await expect(cifras.nth(3).locator('.esencial-titular')).toHaveText(
      /^\d+,\d{2} puntos del PIB más en \d{4} que en \d{4}$/,
    );
    await expect(cifras.nth(3).locator('.esencial-texto')).toContainText(
      /^es lo que la proyección de la web/,
    );
    await expect(bloque.locator('.esencial-aviso')).toHaveCount(0);
    await expect(bloque.locator('.esencial-conclusion')).toBeVisible();
    await expect(bloque.locator('.esencial-conclusion')).toContainText('Conclusión de la web');
    await expect(bloque.locator('.esencial-conclusion')).toContainText(
      /las cotizaciones que las pagan, sin Clases Pasivas, aumenta \d+,\d{2} puntos del PIB hasta \d{4}/,
    );
    await comprobarFuente(cifras.first());
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('«Por qué lo decimos» está cerrado y se abre con el teclado', async ({ page }) => {
    await abrirPortada(page);
    const plegable = page.locator('section.esencial details');
    await expect(plegable).toHaveCount(1);
    await expect(plegable).not.toHaveAttribute('open', '');
    const resumen = plegable.locator('summary').first();
    await expect(resumen).toHaveText('Por qué lo decimos');
    await resumen.focus();
    await page.keyboard.press('Enter');
    await expect(plegable).toHaveAttribute('open', '');
    for (const titulo of ['Qué garantiza la Constitución', 'Qué no garantiza']) {
      await expect(plegable.getByRole('heading', { level: 3, name: titulo })).toBeVisible();
    }
    await expect(plegable).toContainText('art. 41');
    await expect(plegable).toContainText('art. 50');
    await expect(plegable).toContainText('art. 53.3');
    await expect(plegable).toContainText('134/1987');
  });

  test('el enlace de la primera cifra lleva a la tarjeta del déficit en «Mitos y realidades»', async ({
    page,
  }) => {
    await abrirPortada(page);
    await page.locator('section.esencial li.esencial-cifra').first().locator('a').first().click();
    await expect(page).toHaveURL(/#\/mitos-y-realidades$/);
    await expect(page.locator(`${TARJETA_DEFICIT}-titulo`)).toBeInViewport();
    // Fase UX8a: el enlace abre la afirmación.
    await expect(page.locator(`${TARJETA_DEFICIT}-titulo > button`)).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.locator(`${TARJETA_DEFICIT} .mito-resumen`)).toBeVisible();
  });

  for (const ancho of [1360, 768, 390, 360]) {
    test(`portada y tarjeta del déficit: axe sin infracciones y sin desborde a ${ancho} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await abrirPortada(page);
      await sinDesborde(page);
      expect(await axe(page, 'section.esencial')).toEqual([]);
      await abrirPlegables(page);
      await sinDesborde(page);
      expect(await axe(page, 'section.esencial')).toEqual([]);

      await page.goto(url('/mitos-y-realidades'));
      await esperarPagina(page);
      const tarjeta = page.locator(TARJETA_DEFICIT);
      await expect(tarjeta).toBeVisible();
      await tarjeta.locator('h2 > button').click();
      await expect(tarjeta.locator('.mito-resumen')).toBeVisible();
      await expect(tarjeta.locator('.mito-resumen')).toContainText('préstamo del Estado');
      await expect(tarjeta.locator('.mito-resumen')).toContainText('tesorería');
      await sinDesborde(page);
      await tarjeta.evaluate((e) => {
        for (const d of e.querySelectorAll('details')) d.open = true;
      });
      await sinDesborde(page);
      expect(await axe(page, TARJETA_DEFICIT)).toEqual([]);
    });
  }
});
