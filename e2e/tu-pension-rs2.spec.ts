import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { copiarEnlace, esperarPagina, url, verComoFormulario, vigilar } from './utilidades.ts';

/** Nacido en junio de 1964, cotizando desde enero de 1986 a 2.500 euros al mes. */
const COMUN = 'v=1&nac=1964-06&sex=h&car=s&ini=1986-01&base=2500&ipc=2';

async function rellenarBase(page: Page) {
  await page.getByLabel('Mes de nacimiento').selectOption('6');
  await page.getByLabel('Año de nacimiento').fill('1964');
  await page.getByRole('radio', { name: 'Hombre' }).check();
  await page.getByLabel('Mes de inicio de la cotización').selectOption('1');
  await page.getByLabel('Año de inicio de la cotización').fill('1986');
  await page.getByLabel('Base mensual de cotización (euros)').fill('2500');
}

const calcular = (page: Page) => page.getByRole('button', { name: 'Calcular mi pensión' }).click();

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

async function elegirEdad(page: Page, anios: string, meses = '0') {
  await page.getByLabel('Edad de jubilación: años cumplidos').fill(anios);
  await page.getByLabel('Edad de jubilación: meses cumplidos').fill(meses);
}

test.describe('Calcula tu pensión · jubilación parcial y demora con pago único (RS2)', () => {
  test('parcial sin relevo: reducción de jornada, resultado y comparación con la ordinaria', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await page.getByRole('radio', { name: 'Parcial', exact: true }).check();
    await elegirEdad(page, '65');
    await page.getByLabel('Reducción de la jornada de trabajo (%)').fill('50');
    await calcular(page);
    const bloque = page.locator('.tp-modalidad');
    await expect(bloque.getByRole('heading', { name: 'Jubilación parcial' })).toBeVisible();
    await expect(bloque.getByText('Reducción de la jornada de trabajo')).toBeVisible();
    await expect(
      bloque.getByRole('heading', { name: 'Frente a la jubilación ordinaria' }),
    ).toBeVisible();
    // No hay curva por edad en la parcial.
    await expect(
      bloque.getByRole('heading', { name: 'Pensión según la edad de jubilación' }),
    ).toHaveCount(0);
    expect(registro.errores).toEqual([]);
  });

  test('parcial con relevo: pide antigüedad y, si no se cumple, dice qué falla y la norma', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await page.getByRole('radio', { name: 'Parcial', exact: true }).check();
    await expect(page.getByLabel('Antigüedad en la empresa (meses)')).toHaveCount(0);
    await page
      .getByRole('group', { name: /contrato de relevo/ })
      .getByRole('radio', { name: 'Sí', exact: true })
      .check();
    await elegirEdad(page, '63');
    await page.getByLabel('Reducción de la jornada de trabajo (%)').fill('50');
    await page.getByLabel('Antigüedad en la empresa (meses)').fill('12');
    await calcular(page);
    const aviso = page.locator('.tp-incumplidos');
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText('antigüedad en la empresa');
    await expect(aviso).toContainText('art. 215');
  });

  test('demora: las tres formas de cobrar el complemento con la elegida señalada', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await page.getByRole('radio', { name: 'Demorada', exact: true }).check();
    await elegirEdad(page, '68');
    await page.getByRole('radio', { name: 'Tanto alzado', exact: true }).check();
    await calcular(page);
    const bloque = page.locator('.tp-modalidad');
    const tabla = bloque.getByRole('table', {
      name: /Pensión inicial y pago único según la forma de cobrar/,
    });
    await expect(tabla).toBeVisible();
    await expect(tabla.getByRole('row')).toHaveCount(4);
    await expect(tabla).toContainText('Tanto alzado (elegida)');
    await expect(tabla).toContainText('Combinada');
  });

  test('el estado de las dos modalidades se guarda en la dirección y se recupera al recargar', async ({
    page,
  }) => {
    await page.goto(url(`/tu-pension?${COMUN}&mod=par&edad=65-0&red=40&rel=0`));
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(page.getByRole('radio', { name: 'Parcial', exact: true })).toBeChecked();
    await expect(page.getByLabel('Reducción de la jornada de trabajo (%)')).toHaveValue('40');
    await expect(page.locator('.tp-modalidad')).toBeVisible();
    const enlace = await copiarEnlace(page);
    expect(enlace).toContain('mod=par');
    expect(enlace).toContain('red=40');
    await page.goto(url(`/tu-pension?${COMUN}&mod=dem&edad=68-0&dop=m`));
    await page.reload();
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(page.getByRole('radio', { name: 'Combinada', exact: true })).toBeChecked();
    const enlace2 = await copiarEnlace(page);
    expect(enlace2).toContain('dop=m');
  });

  for (const ancho of [1360, 768, 390, 360]) {
    test(`axe y sin desbordes a ${String(ancho)} px, con las modalidades nuevas`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      for (const extra of [
        'mod=par&edad=65-0&red=50&rel=0',
        'mod=par&edad=63-0&red=50&rel=1&ant=84&dis=0',
        'mod=par&edad=63-0&red=50&rel=1&ant=12&dis=0',
        'mod=dem&edad=68-0&dop=p',
        'mod=dem&edad=68-0&dop=t',
        'mod=dem&edad=68-0&dop=m',
      ]) {
        await page.goto(url(`/tu-pension?${COMUN}&${extra}`));
        await esperarPagina(page);
        await verComoFormulario(page);
        await expect(page.locator('.tp-modalidad')).toBeVisible();
        await sinDesborde(page);
        const r = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(informe(r), `${extra} a ${String(ancho)} px`).toEqual([]);
      }
    });
  }
});
