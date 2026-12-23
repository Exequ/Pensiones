/**
 * Fase RC: «Escala del gasto en pensiones». Las dos pestañas, el enlace compartible con año y
 * división, el teclado en las pestañas, los cuerpos diferidos, sin desbordes, sin peticiones externas
 * y axe sin violaciones en cada pestaña, a 1360 y 390 px.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { esperarPagina, url, vigilar } from './utilidades.ts';

async function abrir(page: Page, ruta = '/escala-del-gasto'): Promise<void> {
  await page.goto(url(ruta));
  await esperarPagina(page);
  await page.getByRole('table').first().waitFor();
}

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('«Escala del gasto en pensiones» (RC)', () => {
  test('carga la primera pestaña con las diez divisiones por código, sin errores ni peticiones externas', async ({
    page,
  }) => {
    const registro = vigilar(page);
    const peticiones: string[] = [];
    page.on('request', (r) => peticiones.push(r.url()));
    await abrir(page);
    const filas = page.getByRole('table', { name: /por división/ }).getByRole('row');
    await expect(filas).toHaveCount(11);
    const codigos = await page
      .getByRole('table', { name: /por división/ })
      .getByRole('rowheader')
      .allTextContents();
    expect(codigos).toEqual([...codigos].sort());
    expect(peticiones.some((u) => /CuerpoRecaudacion/.test(u))).toBe(false);
    await expect(page.getByLabel('División', { exact: true })).toHaveValue('todas');
    // En la tabla y junto al calendario de la división.
    await expect(page.getByText(/Incluye las pensiones del denominador/)).toHaveCount(2);
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('el calendario tiene un cuadro por día, se lee sin color y cabe en la pantalla', async ({
    page,
  }) => {
    await abrir(page, '/escala-del-gasto?concepto=GF02');
    const figura = page.getByRole('figure', { name: /Calendario del gasto/ });
    await expect(figura.getByRole('listitem')).toHaveCount(1);
    await expect(figura).toContainText('Defensa');
    const anio = Number(await page.getByLabel('Año', { exact: true }).inputValue());
    const dias = new Date(Date.UTC(anio, 1, 29)).getUTCMonth() === 1 ? 366 : 365;
    const cuadros = await figura.locator('.escala-cal-lienzo svg').evaluate((nodo) => {
      const svg = nodo as unknown as SVGSVGElement;
      const trazo = (clase: string) => svg.querySelector<SVGPathElement>(`path.${clase}`)!;
      const vacio = trazo('escala-cal-vacio');
      const lleno = trazo('escala-cal-lleno');
      /** Ancho y alto de cada cuadro de un trazo. */
      const tramos = (p: SVGPathElement) =>
        [...p.getAttribute('d')!.matchAll(/h([\d.]+)v([\d.]+)/g)].map((m) => ({
          ancho: Number(m[1]),
          alto: Number(m[2]),
        }));
      const vacios = tramos(vacio);
      const enteros = tramos(lleno).filter((c) => c.ancho >= c.alto - 0.05);
      const limite = svg.viewBox.baseVal.width + 0.5;
      return {
        total: enteros.length + vacios.length,
        dentro: [vacio, lleno].every((p) => p.getBBox().x + p.getBBox().width <= limite),
        lado: Math.min(...vacios.map((c) => c.alto)),
        // Sin color: el vacío es solo contorno sobre el fondo y el relleno, macizo.
        rellenoVacio: getComputedStyle(vacio).fill,
        rellenoLleno: getComputedStyle(lleno).fill,
      };
    });
    expect(cuadros.total).toBe(dias);
    expect(cuadros.dentro).toBe(true);
    expect(cuadros.lado).toBeGreaterThanOrEqual(5);
    expect(cuadros.rellenoVacio).not.toBe(cuadros.rellenoLleno);
    await sinDesborde(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect
      .poll(() =>
        figura
          .locator('.escala-cal-lienzo')
          .evaluate((n) => n.firstElementChild!.getBoundingClientRect().width <= n.clientWidth),
      )
      .toBe(true);
    await sinDesborde(page);
  });

  test('el enlace compartible fija año y división y los selectores actualizan la dirección', async ({
    page,
  }) => {
    await abrir(page, '/escala-del-gasto?anio=2020&concepto=GF10');
    await expect(page.getByLabel('Año', { exact: true })).toHaveValue('2020');
    await expect(page.getByLabel('División', { exact: true })).toHaveValue('GF10');
    await expect(page.getByRole('table', { name: /por división/ }).getByRole('row')).toHaveCount(2);
    await page.getByLabel('División', { exact: true }).selectOption('GF01');
    await expect(page).toHaveURL(/concepto=GF01/);
    await page.reload();
    await esperarPagina(page);
    await expect(page.getByLabel('División', { exact: true })).toHaveValue('GF01');
  });

  test('las pestañas se manejan con el teclado y la segunda carga su cuerpo al elegirla', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrir(page);
    const primera = page.getByRole('tab', { name: /Gasto anual en tiempo de pensiones/ });
    await primera.focus();
    await page.keyboard.press('ArrowRight');
    const segunda = page.getByRole('tab', { name: /Saldo sobre los ingresos por un impuesto/ });
    await expect(segunda).toHaveAttribute('aria-selected', 'true');
    await expect(segunda).toBeFocused();
    const tabla = page.getByRole('table', { name: /porcentaje de los ingresos por impuestos/ });
    await expect(tabla).toBeVisible();
    await expect(page).toHaveURL(/pestana=recaudacion/);
    await expect(tabla.getByText('No convertible').first()).toBeVisible();
    await page.keyboard.press('Home');
    await expect(primera).toHaveAttribute('aria-selected', 'true');
    await sinDesborde(page);
    expect(registro.errores, 'errores de consola').toEqual([]);
  });

  test('el importe propio da el mismo resultado sin guardar nada', async ({ page }) => {
    await abrir(page);
    await page.getByLabel('Importe anual (euros)').fill('abc');
    await expect(page.getByText(/El importe no es válido/)).toBeVisible();
    await page.getByLabel('Importe anual (euros)').fill('0');
    await expect(page.getByText(/a 0 días, 0 horas y 0 minutos/)).toBeVisible();
    const guardado = await page.evaluate(() => localStorage.length + sessionStorage.length);
    expect(guardado).toBe(0);
  });

  test('«Fuentes» de la tabla no trae el rótulo de la división', async ({ page }) => {
    await abrir(page);
    const linea = page.locator('.escala-cuerpo > .linea-fuente').first();
    await linea.getByRole('button', { name: /^Fuentes?/ }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toBeVisible();
    await expect(dialogo).not.toContainText('Social protection');
    await expect(dialogo.getByRole('link').first()).toBeVisible();
    await sinDesborde(page);
  });

  for (const pestana of ['tiempo', 'recaudacion']) {
    test(`axe sin violaciones en la pestaña «${pestana}»`, async ({ page }) => {
      await abrir(page, `/escala-del-gasto?pestana=${pestana}`);
      const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });
  }
});
