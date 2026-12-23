/**
 * Fase R13: «Cobrado frente a cotizado». Ejemplos visibles antes de los selectores, confianza visible,
 * estado en la dirección (recarga incluida), índice y enlace al contraste, enlaces desde «Mitos» y
 * «Calcula tu pensión», sin desbordes ni peticiones externas, y axe sin violaciones (con los desplegables
 * abiertos) a 1360, 768, 390 y 360 px.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { abrirIndice, abrirPlegables, esperarPagina, url, vigilar } from './utilidades.ts';

const RUTA = '/cobrado-frente-a-cotizado';
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function abrir(page: Page, ruta = RUTA): Promise<void> {
  await page.goto(url(ruta));
  await esperarPagina(page);
  await page.getByTestId('cc-resultado').waitFor();
}

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

/** Cada texto del gráfico cabe en el lienzo y no toca ninguna barra. */
async function comprobarEtiquetas(svgs: Locator): Promise<void> {
  const n = await svgs.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const problemas = await svgs.nth(i).evaluate((svg) => {
      const lienzo = svg.getBoundingClientRect();
      const barras = [...svg.querySelectorAll('rect')].map((r) => r.getBoundingClientRect());
      const textos = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim() !== '');
      const salida: string[] = [];
      if (barras.length === 0 || textos.length === 0) salida.push('sin barras o sin etiquetas');
      for (const t of textos) {
        const c = t.getBoundingClientRect();
        const nombre = t.textContent.slice(0, 30);
        if (c.left < lienzo.left - 0.5 || c.right > lienzo.right + 0.5)
          salida.push(`«${nombre}» sale del lienzo por los lados`);
        if (c.top < lienzo.top - 0.5 || c.bottom > lienzo.bottom + 0.5)
          salida.push(`«${nombre}» sale del lienzo por arriba o abajo`);
        if (c.right > window.innerWidth + 0.5) salida.push(`«${nombre}» sale de la ventana`);
        for (const b of barras) {
          const cruza =
            c.left < b.right && c.right > b.left && c.top < b.bottom && c.bottom > b.top;
          if (cruza) salida.push(`«${nombre}» se cruza con una barra`);
        }
      }
      return salida;
    });
    expect(problemas, `etiquetas del gráfico ${i}`).toEqual([]);
  }
}

test.describe('«Cobrado frente a cotizado» (R13)', () => {
  test('los ejemplos se ven primero y la confianza va junto al contraste, sin errores ni peticiones externas', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrir(page);
    await expect(page.getByTestId('cc-confianza')).toContainText(/tienen confianza baja\.$/);
    await expect(page.locator('.pagina-cabecera')).not.toContainText(/onfianza/);
    const ejemplos = page.getByRole('region', { name: 'Dos ejemplos' });
    await expect(ejemplos.getByRole('figure')).toHaveCount(2);
    await expect(ejemplos.getByText(/Por cada euro cotizado para la jubilación/)).toHaveCount(2);
    const yEjemplos = (await ejemplos.boundingBox())?.y ?? 0;
    const yPersona =
      (await page.getByRole('group', { name: 'Persona tipo' }).boundingBox())?.y ?? 0;
    expect(yEjemplos).toBeLessThan(yPersona);
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('los selectores escriben la dirección y la recarga la conserva', async ({ page }) => {
    await abrir(page);
    const antes = await page.getByTestId('cc-resultado').textContent();
    await page.getByRole('radio', { name: 'Base mínima' }).click();
    await page.getByRole('radio', { name: 'Con viudedad' }).click();
    await page.getByRole('radio', { name: 'Pensionistas (aproximación)' }).click();
    await page.getByRole('radio', { name: '0 %' }).click();
    await expect(page).toHaveURL(/persona=minima&viudedad=si&mortalidad=pensionistas&descuento=0/);
    await expect(page.getByTestId('cc-resultado')).not.toHaveText(antes ?? '');
    await expect(page.getByTestId('cc-complemento')).toContainText(
      'El complemento lo paga el Estado, no las cotizaciones.',
    );
    await expect(page.getByText(/La mortalidad de pensionistas es una aproximación/)).toBeVisible();
    await page.reload();
    await esperarPagina(page);
    await expect(page.getByRole('radio', { name: 'Base mínima' })).toBeChecked();
    await expect(page.getByRole('radio', { name: '0 %' })).toBeChecked();
  });

  test('el índice lleva a cada apartado', async ({ page }) => {
    await abrir(page);
    const indice = await abrirIndice(page);
    await indice
      .getByRole('link', { name: 'Un cálculo publicado con las altas de jubilación' })
      .click();
    await expect(page.locator('#cc-devesa')).toBeFocused();
    await expect(page).toHaveURL(/#\/cobrado-frente-a-cotizado$/);
    await (
      await abrirIndice(page)
    )
      .getByRole('link', { name: 'Cómo leer estas cifras y sus límites' })
      .click();
    await expect(page.locator('#cc-lectura')).toBeFocused();
  });

  test('se llega desde la tarjeta de «Mitos» y desde «Calcula tu pensión»', async ({ page }) => {
    await page.goto(url('/mitos-y-realidades'));
    await esperarPagina(page);
    const tarjeta = page.locator('#jubilados-cobran-mas-de-lo-cotizado');
    await tarjeta.locator('h2 > button').click();
    await tarjeta.getByRole('link', { name: /Ver el cálculo completo/ }).click();
    await expect(page).toHaveURL(/#\/cobrado-frente-a-cotizado/);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await page.getByRole('link', { name: 'Cobrado frente a cotizado' }).last().click();
    await expect(page).toHaveURL(/#\/cobrado-frente-a-cotizado/);
  });

  for (const ancho of [1360, 768, 390, 360]) {
    test(`las etiquetas de las barras de los ejemplos no se cruzan con ellas ni se cortan a ${ancho} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await abrir(page);
      const ejemplos = page.getByRole('region', { name: 'Dos ejemplos' });
      await ejemplos.scrollIntoViewIfNeeded();
      await comprobarEtiquetas(ejemplos.locator('svg[class^="plot-"]'));
      // Vista ampliada del primer ejemplo.
      await ejemplos
        .getByRole('button', { name: /^Ampliar: / })
        .first()
        .click();
      const dialogo = page.getByRole('dialog');
      await expect(dialogo).toBeVisible();
      await comprobarEtiquetas(dialogo.locator('svg[class^="plot-"]'));
      await dialogo.getByRole('button', { name: 'Cerrar' }).click();
      await expect(dialogo).toBeHidden();
    });

    test(`axe sin violaciones y sin desborde a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await abrir(page, `${RUTA}?viudedad=si&persona=minima`);
      await sinDesborde(page);
      await abrirPlegables(page);
      await sinDesborde(page);
      const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });
  }
});
