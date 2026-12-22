import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  cargarBloqueFinanciero,
  esperarPagina,
  url,
  verComoFormulario,
  vigilar,
} from './utilidades.ts';

/**
 * Motor: cambios de la revisión actuarial 3. Lo que ve la persona: la lectura nueva de la salvaguarda
 * de la DT 34.ª en «Calcula tu pensión» (sin selector y sin efecto en una jubilación ordinaria) y el rótulo corregido de la sensibilidad de las mujeres en «Proyecciones».
 */

async function rellenar(page: Page) {
  await page.getByLabel('Mes de nacimiento').selectOption('11');
  await page.getByLabel('Año de nacimiento').fill('1961');
  await page.getByRole('radio', { name: 'Hombre' }).check();
  await page.getByLabel('Mes de jubilación').selectOption('11');
  await page.getByLabel('Año de jubilación').fill('2026');
  await page.getByLabel('Mes de inicio de la cotización').selectOption('11');
  await page.getByLabel('Año de inicio de la cotización').fill('1986');
  await page.getByLabel('Base mensual de cotización (euros)').fill('2500');
}

test.describe('Motor: cambios de la revisión actuarial 3', () => {
  test('«Calcula tu pensión»: la salvaguarda no se ofrece como selector y no afecta a este caso', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenar(page);
    await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    // Fase RV3: sin selector ni estado; la salvaguarda no cambia este caso, así que no se dice nada junto al resultado.
    await expect(page.locator('.tp-lectura')).toHaveCount(0);
    await expect(page.getByText(/Estado: |Pendiente de decidir/)).toHaveCount(0);
    await expect(page.getByText(/Salvaguarda de la disposición transitoria/)).toHaveCount(0);
    await expect(page.getByRole('radio', { name: /Se compara con el resultado/ })).toHaveCount(0);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones externas').toEqual([]);
  });

  test('«Calcula tu pensión»: axe sin violaciones y sin desborde horizontal con la lectura nueva', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenar(page);
    await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      resultado.violations.map(
        (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
      ),
    ).toEqual([]);
    const desborde = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(desborde).toBe(false);
  });

  test('«Proyecciones»: la sensibilidad de las mujeres habla de tasas de afiliación y de cotización', async ({
    page,
  }) => {
    await page.goto(url('/proyecciones'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await cargarBloqueFinanciero(page);
    const tabla = page.getByRole('table', { name: /^Sensibilidades de M4 en / });
    await expect(tabla).toContainText(
      'tasas de afiliación y de cotización de las mujeres de 25 a 64 años igualan a las de los hombres de su tramo',
    );
    await expect(tabla).not.toContainText('tasas de empleo de las mujeres');
  });
});
