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

test.describe('Calcula tu pensión · jubilación activa y flexible (RS3)', () => {
  test('activa con dos años de demora: porcentaje de la escala, norma y comparación con la ordinaria', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await page.getByRole('radio', { name: 'Activa', exact: true }).check();
    await elegirEdad(page, '67');
    await calcular(page);
    const bloque = page.locator('.tp-modalidad');
    await expect(bloque.getByRole('heading', { name: 'Jubilación activa' })).toBeVisible();
    await expect(
      bloque.getByText('Porcentaje de la pensión compatible con el trabajo'),
    ).toBeVisible();
    await expect(bloque).toContainText('55 %');
    await expect(bloque).toContainText('art. 214.2 TRLGSS');
    await expect(
      bloque.getByRole('heading', { name: 'Frente a la jubilación ordinaria' }),
    ).toBeVisible();
    // La activa no dibuja una curva por edad.
    await expect(
      bloque.getByRole('heading', { name: 'Pensión según la edad de jubilación' }),
    ).toHaveCount(0);
    // Los meses ya en activa suben el porcentaje.
    await page.getByLabel('Meses ininterrumpidos ya en jubilación activa').fill('24');
    await calcular(page);
    await expect(bloque).toContainText('65 %');
    expect(registro.errores).toEqual([]);
  });

  test('activa sin un año de demora: dice qué falla y la norma', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await page.getByRole('radio', { name: 'Activa', exact: true }).check();
    await elegirEdad(page, '65', '6');
    await calcular(page);
    const aviso = page.locator('.tp-incumplidos');
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText('art. 214.1 TRLGSS');
  });

  test('flexible por cuenta ajena: la pensión se reduce en proporción inversa a la jornada', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await page.getByRole('radio', { name: 'Flexible', exact: true }).check();
    await elegirEdad(page, '65');
    await page.getByLabel('Jornada de la actividad por cuenta ajena (%)').fill('50');
    await calcular(page);
    const bloque = page.locator('.tp-modalidad');
    await expect(bloque.getByRole('heading', { name: 'Jubilación flexible' })).toBeVisible();
    await expect(bloque).toContainText('proporción inversa');
    await expect(bloque).toContainText('art. 4.1 RD 416/2026');
    // Con el trabajo desde seis meses después, se añade el incremento del tramo de jornada.
    await page.getByLabel('Meses entre la jubilación y el inicio de la actividad').fill('6');
    await calcular(page);
    await expect(bloque).toContainText('Incremento sobre la pensión que se percibía antes');
    await expect(bloque).toContainText('15 %');
    expect(registro.errores).toEqual([]);
  });

  test('flexible: una jornada fuera del margen no cumple y por cuenta propia pide el alta previa', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await page.getByRole('radio', { name: 'Flexible', exact: true }).check();
    await elegirEdad(page, '65');
    await page.getByLabel('Jornada de la actividad por cuenta ajena (%)').fill('90');
    await calcular(page);
    const aviso = page.locator('.tp-incumplidos');
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText('art. 3.1 RD 416/2026');
    await page
      .getByRole('group', { name: /La actividad es por cuenta propia/ })
      .getByRole('radio', { name: 'Sí', exact: true })
      .check();
    await expect(page.getByLabel('Jornada de la actividad por cuenta ajena (%)')).toHaveCount(0);
    await page
      .getByRole('group', { name: /alta como persona trabajadora por cuenta propia/ })
      .getByRole('radio', { name: 'Sí', exact: true })
      .check();
    await calcular(page);
    await expect(page.locator('.tp-incumplidos')).toContainText('art. 3.2 RD 416/2026');
  });

  test('el estado se guarda en la dirección y se recupera al recargar', async ({ page }) => {
    await page.goto(url(`/tu-pension?${COMUN}&mod=act&edad=67-0&mea=24&aut=0`));
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(page.getByRole('radio', { name: 'Activa', exact: true })).toBeChecked();
    await expect(page.getByLabel('Meses ininterrumpidos ya en jubilación activa')).toHaveValue(
      '24',
    );
    await expect(page.locator('.tp-modalidad')).toBeVisible();
    const enlace = await copiarEnlace(page);
    expect(enlace).toContain('mod=act');
    expect(enlace).toContain('mea=24');
    await page.goto(url(`/tu-pension?${COMUN}&mod=flx&edad=65-0&fcp=0&jor=50&fmi=6`));
    await page.reload();
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(page.getByRole('radio', { name: 'Flexible', exact: true })).toBeChecked();
    await expect(page.getByLabel('Jornada de la actividad por cuenta ajena (%)')).toHaveValue('50');
    const enlace2 = await copiarEnlace(page);
    expect(enlace2).toContain('mod=flx');
    expect(enlace2).toContain('jor=50');
    expect(enlace2).toContain('fmi=6');
  });

  for (const ancho of [1360, 390]) {
    test(`axe y sin desbordes a ${String(ancho)} px, con la activa y la flexible`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      for (const extra of [
        'mod=act&edad=67-0',
        'mod=act&edad=67-0&mea=24&aut=1',
        'mod=act&edad=65-6',
        'mod=flx&edad=65-0&fcp=0&jor=50&fmi=0',
        'mod=flx&edad=65-0&fcp=0&jor=50&fmi=6',
        'mod=flx&edad=65-0&fcp=1&fal=0',
        'mod=flx&edad=65-0&fcp=1&fal=1',
        'mod=flx&edad=65-0&fcp=0&jor=90&fmi=0',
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
