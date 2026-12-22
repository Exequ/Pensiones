import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { copiarEnlace, esperarPagina, url, verComoFormulario, vigilar } from './utilidades.ts';

/** Nacido en enero de 1961, autónomo desde enero de 1987 a 1.500 euros al mes. */
const COMUN = 'v=1&nac=1961-01&sex=h&ini=1987-01&base=1500&ipc=2';

const calcular = (page: Page) => page.getByRole('button', { name: 'Calcular mi pensión' }).click();
const regimen = (page: Page, nombre: string) =>
  page
    .getByRole('group', { name: 'Régimen', exact: true })
    .getByRole('radio', { name: nombre, exact: true });

async function sinDesborde(page: Page) {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

const informe = (r: Awaited<ReturnType<AxeBuilder['analyze']>>) =>
  r.violations.map(
    (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );

test.describe('Calcula tu pensión · autónomos (RS4)', () => {
  test('el Régimen General es el valor por defecto y el selector cambia las modalidades y el resultado', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url(`/tu-pension?${COMUN}&jub=2026-01&lag=8&ubi=m`));
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(regimen(page, 'Régimen General')).toBeChecked();
    const pension = page.locator('.tp-cifras dd').first();
    const general = await pension.innerText();
    await expect(page.getByRole('radio', { name: 'Anticipada involuntaria' })).toBeVisible();

    await regimen(page, 'Autónomos').check();
    await expect(
      page.getByText('Régimen Especial de Trabajadores Autónomos (RETA)').first(),
    ).toBeVisible();
    for (const m of ['Anticipada involuntaria', 'Parcial', 'Activa', 'Flexible']) {
      await expect(page.getByRole('radio', { name: m, exact: true })).toHaveCount(0);
    }
    // Fase UX6: al cambiar de régimen, el resultado se actualiza sin pulsar nada.
    await expect(pension).not.toHaveText(general);
    await calcular(page);
    await expect(pension).not.toHaveText(general);
    await expect(page.locator('#contenido, main').first()).toContainText('entran con base cero');
    expect(registro.errores).toEqual([]);
  });

  test('el fin del cese de actividad se valida, sube la pensión y va en el enlace', async ({
    page,
  }) => {
    await page.goto(url(`/tu-pension?${COMUN}&reg=a&jub=2026-01&lag=8&ubi=f`));
    await esperarPagina(page);
    await verComoFormulario(page);
    const pension = page.locator('.tp-cifras dd').first();
    const sin = await pension.innerText();
    const mes = page.getByLabel('Fin del cese de actividad: mes (opcional)');
    await mes.selectOption('4');
    await calcular(page);
    await expect(page.getByRole('alert')).toContainText('cese de actividad');
    await page.getByLabel('Fin del cese de actividad: año (opcional)').fill('2025');
    await calcular(page);
    await expect(pension).not.toHaveText(sin);
    const enlace = await copiarEnlace(page);
    expect(enlace).toContain('reg=a');
    expect(enlace).toContain('fca=2025-04');
  });

  test('la demorada de los autónomos dice cuánto sería sin contar los meses exentos (RA6)', async ({
    page,
  }) => {
    // Caso de oro 21: 40 años cotizados y dos en alta y exento.
    const caso =
      'v=1&nac=1959-01&jub=2026-01&edad=67-0&dop=p&sex=h&car=t&ipc=2' +
      '&tr=1984-01:2022-12:1000~2023-01:2025-12:2000';
    const aviso = page.getByText('Si la Seguridad Social no cuenta estos meses para la demora');
    await page.goto(url(`/tu-pension?${caso}&reg=a&mod=dem`));
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText(/serían [\d.]+,\d{2}\s€ al mes\./);
    await sinDesborde(page);
    // El Régimen General no lleva el aviso.
    await regimen(page, 'Régimen General').check();
    await calcular(page);
    await expect(page.locator('.tp-cifras dd').first()).toBeVisible();
    await expect(aviso).toHaveCount(0);
  });

  test('la anticipada voluntaria y la demorada se comparan con la ordinaria', async ({ page }) => {
    for (const [mod, titulo] of [
      ['mod=av&edad=64-0', 'Jubilación anticipada voluntaria'],
      ['mod=dem&edad=67-0', 'Jubilación demorada'],
    ] as const) {
      await page.goto(url(`/tu-pension?${COMUN}&reg=a&${mod}`));
      await esperarPagina(page);
      await verComoFormulario(page);
      const bloque = page.locator('.tp-modalidad');
      await expect(bloque.getByRole('heading', { name: titulo })).toBeVisible();
      await expect(
        bloque.getByRole('heading', { name: 'Frente a la jubilación ordinaria' }),
      ).toBeVisible();
    }
  });

  for (const ancho of [1360, 390]) {
    test(`axe y sin desbordes a ${String(ancho)} px con autónomos`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      for (const extra of [
        'jub=2026-01&lag=8&ubi=f&fca=2025-04',
        'mod=dem&edad=67-0',
        'jub=2026-01&car=t&tr=1987-01:2012-12:max~2013-01:2025-06:min',
      ]) {
        await page.goto(url(`/tu-pension?${COMUN}&reg=a&${extra}`));
        await esperarPagina(page);
        await verComoFormulario(page);
        await expect(page.locator('.tp-cifras').first()).toBeVisible();
        await sinDesborde(page);
        const r = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(informe(r), `${extra} a ${String(ancho)} px`).toEqual([]);
      }
    });
  }
});
