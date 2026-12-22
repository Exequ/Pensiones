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

async function elegirModalidad(page: Page, nombre: string, anios: string, meses = '0') {
  await page.getByRole('radio', { name: nombre, exact: true }).check();
  await page.getByLabel('Edad de jubilación: años cumplidos').fill(anios);
  await page.getByLabel('Edad de jubilación: meses cumplidos').fill(meses);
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

test.describe('Calcula tu pensión · jubilación anticipada y demorada', () => {
  test('la ordinaria sigue igual y las demás modalidades se ofrecen en un selector', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    const grupo = page.getByRole('group', { name: 'Modalidad' });
    await expect(grupo.getByRole('radio', { name: 'Ordinaria' })).toBeChecked();
    await expect(grupo.getByRole('radio')).toHaveCount(7);
    await expect(page.getByLabel('Mes de jubilación')).toBeVisible();
  });

  for (const caso of [
    { nombre: 'Anticipada voluntaria', anios: '64', titulo: 'Jubilación anticipada voluntaria' },
    {
      nombre: 'Anticipada involuntaria',
      anios: '63',
      titulo: 'Jubilación anticipada por causa no imputable',
    },
    { nombre: 'Demorada', anios: '67', titulo: 'Jubilación demorada' },
  ]) {
    test(`${caso.nombre}: resultado con comparación, gráfico por edad y apoyo plegado`, async ({
      page,
    }) => {
      const registro = vigilar(page);
      await page.goto(url('/tu-pension'));
      await esperarPagina(page);
      await verComoFormulario(page);
      await rellenarBase(page);
      await elegirModalidad(page, caso.nombre, caso.anios);
      if (caso.nombre === 'Anticipada involuntaria') {
        await page.getByLabel(/demandante de empleo/).fill('6');
        await page
          .getByRole('group', { name: /El cese es por una de las causas/ })
          .getByRole('radio', { name: 'Sí', exact: true })
          .check();
      }
      await calcular(page);
      const bloque = page.locator('.tp-modalidad');
      await expect(bloque.getByRole('heading', { name: caso.titulo })).toBeVisible();
      await expect(
        bloque.getByRole('heading', { name: 'Frente a la jubilación ordinaria' }),
      ).toBeVisible();
      await expect(
        bloque.getByRole('heading', { name: 'Pensión según la edad de jubilación' }),
      ).toBeVisible();
      await expect(bloque.locator('figure')).toBeVisible();
      await expect(bloque.getByRole('table').first()).toBeAttached();
      // El apoyo está en desplegables cerrados.
      for (const titulo of [/^Requisitos de/, /^Cómo se ha calculado/]) {
        const resumen = page.locator('summary', { hasText: titulo }).first();
        await expect(resumen).toBeVisible();
        expect(await resumen.evaluate((s) => (s.parentElement as HTMLDetailsElement).open)).toBe(
          false,
        );
      }
      await expect(page.locator('summary', { hasText: /^Lecturas que intervienen/ })).toHaveCount(
        0,
      );
      expect(registro.errores, 'errores de consola').toEqual([]);
      expect(registro.externas, 'peticiones externas').toEqual([]);
    });
  }

  test('requisitos que no se cumplen: se dice cuál y por qué', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await elegirModalidad(page, 'Anticipada voluntaria', '60');
    await calcular(page);
    const aviso = page.locator('.tp-incumplidos');
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText('No se cumple');
    await expect(aviso.locator('li').first()).toContainText(/art/i);
  });

  test('errores de la edad: se anuncian y no hay resultado', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await elegirModalidad(page, 'Demorada', '', '15');
    await calcular(page);
    await expect(page.getByRole('alert').first()).toContainText('Hay datos que revisar');
    await expect(page.locator('.tp-modalidad')).toHaveCount(0);
  });

  test('DT 34.ª: el resultado aplica el suelo con la pensión máxima de entonces y una línea dice cuánto sería con la otra lectura', async ({
    page,
  }) => {
    const enlace = `/tu-pension?${COMUN.replace('base=2500', 'base=20000')}&mod=av&edad=64-0&min=0`;
    const importe = (texto: string) => /[\d.]+,\d{2}/.exec(texto)?.[0] ?? '';
    await page.goto(url(enlace));
    await esperarPagina(page);
    await verComoFormulario(page);
    const linea = page.locator('.tp-interpretaciones p', { hasText: 'por encima de la máxima' });
    await expect(linea).toHaveCount(1);
    await expect(linea).toContainText('Se aplica «Suelo de las normas de 2021');
    await expect(linea).toContainText('con la pensión máxima actualizada');
    const porDefecto = importe(await page.locator('.tp-cifra-principal dd').innerText());
    // Un enlace antiguo con la otra lectura da el importe que anunciaba la línea.
    await page.goto(url(`${enlace}&lec=jubilacion.salvaguardaDT34:A`));
    await esperarPagina(page);
    await verComoFormulario(page);
    const conA = importe(await page.locator('.tp-cifra-principal dd').innerText());
    expect(conA).not.toBe('');
    expect(conA).not.toBe(porDefecto);
    await page.goto(url(enlace));
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(linea).toContainText(conA);
  });

  test('incapacidad sin periodo suficiente: el resultado avisa de las pagas extraordinarias', async ({
    page,
  }) => {
    await page.goto(
      url(
        '/tu-pension?v=1&p=inc&nac=1981-03&hc=2026-03&gr=tot&or=ec&sex=h&car=s&ini=2025-01&base=2000',
      ),
    );
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(page.locator('.tp-aviso-periodo')).toContainText(
      'pagas extraordinarias también cuentan',
    );
  });

  test('el estado se guarda en la dirección y se recupera al recargar', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenarBase(page);
    await elegirModalidad(page, 'Anticipada voluntaria', '64', '6');
    await calcular(page);
    await expect(page.locator('.tp-modalidad')).toBeVisible();
    const enlace = await copiarEnlace(page);
    expect(enlace).toContain('mod=av');
    expect(enlace).toContain('edad=64-6');
    await page.goto(enlace);
    await page.reload();
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(
      page.getByRole('radio', { name: 'Anticipada voluntaria', exact: true }),
    ).toBeChecked();
    await expect(page.getByLabel('Edad de jubilación: años cumplidos')).toHaveValue('64');
    await expect(page.getByLabel('Edad de jubilación: meses cumplidos')).toHaveValue('6');
    await expect(page.locator('.tp-modalidad')).toBeVisible();
  });

  test('los enlaces antiguos (sin modalidad) siguen funcionando', async ({ page }) => {
    await page.goto(url(`/tu-pension?${COMUN}&jub=2029-06`));
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(page.getByRole('radio', { name: 'Ordinaria' })).toBeChecked();
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    await expect(page.locator('.tp-modalidad')).toHaveCount(0);
  });

  test('involuntaria algo por encima de la máxima: aviso del criterio, importe y desglose (fase RA7)', async ({
    page,
  }) => {
    const registro = vigilar(page);
    const caso = (base: string) =>
      url(
        `/tu-pension?v=1&nac=1961-09&sex=h&car=s&ini=1989-11&base=${base}&ipc=2&mod=ai&edad=64-10&dem=6&cese=1`,
      );
    const aviso = page.getByText(
      'La Seguridad Social aplica aquí los coeficientes de la jubilación voluntaria porque dan una pensión mayor. Es un criterio suyo, no una regla de la ley.',
      { exact: true },
    );
    await page.goto(caso('3300'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(aviso).toBeVisible();
    await expect(page.locator('.tp-modalidad')).toContainText(/3\.053,88\s€/);
    await sinDesborde(page);
    const r = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(informe(r)).toEqual([]);

    // Por debajo de la máxima rige la regla de la ley y no hay aviso.
    await page.goto(caso('3000'));
    await page.reload();
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(page.locator('.tp-modalidad')).toBeVisible();
    await expect(aviso).toHaveCount(0);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones externas').toEqual([]);
  });

  for (const ancho of [1360, 768, 390, 360]) {
    test(`axe y sin desbordes a ${String(ancho)} px, con el resultado de cada modalidad`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      for (const [mod, edad] of [
        ['av', '64-0'],
        ['ai', '63-0'],
        ['dem', '67-0'],
      ] as const) {
        const extra = mod === 'ai' ? '&dem=6&cese=1' : '';
        await page.goto(url(`/tu-pension?${COMUN}&mod=${mod}&edad=${edad}${extra}`));
        await esperarPagina(page);
        await verComoFormulario(page);
        await expect(page.locator('.tp-modalidad')).toBeVisible();
        await sinDesborde(page);
        const r = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(informe(r), `${mod} a ${String(ancho)} px`).toEqual([]);
      }
    });
  }
});
