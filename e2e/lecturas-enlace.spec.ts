import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { esperarPagina, url, vigilar } from './utilidades.ts';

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

async function calcular(page: Page) {
  await rellenar(page);
  await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
  await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
}

const pensionPrincipal = (page: Page) => page.locator('.tp-cifra-principal dd');

test.describe('Calcula tu pensión: interpretaciones de la norma (fase RV3)', () => {
  test('no hay selector, estados ni comparación de lecturas, y el resultado es el de siempre', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await calcular(page);
    await expect(pensionPrincipal(page)).toHaveText('2.721,39 €');
    await expect(page.getByRole('heading', { name: 'Supuestos y lecturas' })).toHaveCount(0);
    await expect(page.getByRole('group', { name: /^Cómo se lee:/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Restablecer lecturas' })).toHaveCount(0);
    await expect(page.locator('.tp-comparacion')).toHaveCount(0);
    await expect(page.getByText(/Estado: /)).toHaveCount(0);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones externas').toEqual([]);
  });

  test('un enlace antiguo con una lectura se abre sin aviso y se aplica', async ({ page }) => {
    const registro = vigilar(page);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await calcular(page);
    await page.getByRole('button', { name: 'Copiar enlace' }).click();
    const enlace = await page.getByLabel('Enlace a esta simulación').inputValue();
    expect(enlace).toContain('#/tu-pension?v=1&');
    expect(enlace).not.toContain('lec=');
    await page.goto(`${enlace}&lec=jubilacion.actualizacionFactorMinimo:sin-suelo`);
    await esperarPagina(page);
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    await expect(page.getByText('Qué se ha ignorado del enlace')).toHaveCount(0);
    await expect(page.getByLabel('Enlace a esta simulación')).toHaveValue(
      /lec=jubilacion\.actualizacionFactorMinimo:sin-suelo/,
    );
    await expect(page.getByRole('group', { name: /^Cómo se lee:/ })).toHaveCount(0);
    expect(registro.errores, 'errores de consola').toEqual([]);
  });

  test('sin desbordes en escritorio y en móvil, y axe sin violaciones', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await calcular(page);
    for (const ancho of [1360, 390]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      const problemas = await page.evaluate(() => {
        const salida: string[] = [];
        const raiz = document.documentElement;
        if (raiz.scrollWidth > raiz.clientWidth) salida.push('desborde horizontal del documento');
        for (const el of document.querySelectorAll<HTMLElement>('.tp-boton, .tp-enlace textarea')) {
          const caja = el.getBoundingClientRect();
          if (caja.height < 43.5) salida.push(`${el.className}: alto ${caja.height}`);
        }
        return salida;
      });
      expect(problemas, `ancho ${ancho}`).toEqual([]);
      const resultado = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        resultado.violations.map(
          (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
        `axe a ${ancho} px`,
      ).toEqual([]);
    }
  });
});

test.describe('Calcula tu pensión: enlace compartible', () => {
  test('copiar el enlace y abrirlo en una pestaña nueva da el mismo resultado', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await calcular(page);
    const pension = await pensionPrincipal(page).innerText();

    await page.getByRole('button', { name: 'Copiar enlace' }).click();
    await expect(page.getByText('Enlace copiado al portapapeles.')).toBeVisible();
    const enlace = await page.evaluate(() => navigator.clipboard.readText());
    expect(enlace).toContain('#/tu-pension?v=1&');
    expect(await page.getByLabel('Enlace a esta simulación').inputValue()).toBe(enlace);

    const nueva = await context.newPage();
    const registro = vigilar(nueva);
    await nueva.goto(enlace);
    await esperarPagina(nueva);
    await expect(nueva.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    await expect(nueva.getByLabel('Año de nacimiento')).toHaveValue('1961');
    await expect(nueva.getByLabel('Base mensual de cotización (euros)')).toHaveValue('2500');
    await expect(nueva.locator('.tp-cifra-principal dd')).toHaveText(pension);
    await expect(nueva.getByText('Qué se ha ignorado del enlace')).toHaveCount(0);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones externas').toEqual([]);
  });

  test('un enlace de carrera por tramos se abre con sus tramos y el mismo resultado', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await page.getByLabel('Mes de nacimiento').selectOption('11');
    await page.getByLabel('Año de nacimiento').fill('1961');
    await page.getByRole('radio', { name: 'Hombre' }).check();
    await page.getByLabel('Mes de jubilación').selectOption('11');
    await page.getByLabel('Año de jubilación').fill('2026');
    await page.getByRole('radio', { name: 'Carrera por tramos' }).check();
    await page
      .getByRole('button', { name: /Cargar la persona «Carrera con bases máximas»/ })
      .click();
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    const pension = await page.locator('.tp-resultado .tp-cifra').first().textContent();
    await page.getByRole('button', { name: 'Copiar enlace' }).click();
    const enlace = await page.evaluate(() => navigator.clipboard.readText());
    expect(enlace).toMatch(/car=t&.*tr=/);
    const nueva = await context.newPage();
    await nueva.goto(enlace);
    await esperarPagina(nueva);
    await expect(nueva.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    await expect(nueva.locator('.tp-resultado .tp-cifra').first()).toHaveText(pension ?? '');
    await expect(nueva.getByLabel('Tramo 1, Base: referencia')).toHaveValue('maxima');
    await expect(nueva.getByText('Persona-ejemplo cargada:')).toBeVisible();
  });

  test('un enlace inválido carga los valores por defecto y avisa de qué se ha ignorado', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(
      url('/tu-pension?v=1&nac=1961-13&jub=2026-11&lec=jubilacion.noExiste:x&ipc=500'),
    );
    await esperarPagina(page);
    const aviso = page.locator('.tp-aviso-enlace');
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText('Qué se ha ignorado del enlace');
    await expect(aviso.getByRole('listitem')).toHaveCount(3);
    await expect(aviso).toContainText('jubilacion.noExiste');
    // Lo válido del enlace se carga; lo ignorado queda en su valor por defecto; la página no falla.
    await expect(page.getByLabel('Año de jubilación')).toHaveValue('2026');
    await expect(page.getByLabel('Año de nacimiento')).toHaveValue('');
    await expect(page.getByLabel('IPC anual supuesto (%)')).toHaveValue('2');
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toHaveCount(0);
    expect(registro.errores, 'errores de consola').toEqual([]);
  });

  test('una versión desconocida o un enlace roto no rompen la página', async ({ page }) => {
    const registro = vigilar(page);
    for (const ruta of [
      '/tu-pension?v=99&nac=1961-11',
      '/tu-pension?%E0%A4%A',
      '/tu-pension?basura',
    ]) {
      await page.goto(url(ruta));
      await esperarPagina(page);
      await expect(
        page.getByRole('heading', { level: 1, name: 'Calcula tu pensión' }),
      ).toBeVisible();
      await expect(page.locator('.tp-aviso-enlace')).toContainText('se ha ignorado entero');
      await expect(page.getByLabel('Año de nacimiento')).toHaveValue('');
    }
    expect(registro.errores, 'errores de consola').toEqual([]);
  });

  test('axe sin violaciones con el aviso de enlace inválido', async ({ page }) => {
    await page.goto(url('/tu-pension?v=1&nac=xx&lec=jubilacion.noExiste:x'));
    await esperarPagina(page);
    await expect(page.locator('.tp-aviso-enlace')).toBeVisible();
    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      resultado.violations.map(
        (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
      ),
    ).toEqual([]);
  });
});
