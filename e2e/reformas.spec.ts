import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  abrirPlegables,
  esperarPagina,
  url,
  vigilar,
  abrirDesplegablesYTablas,
  comprobarFilaDeBotones,
} from './utilidades.ts';

/**
 * Fase «Reformas»: la página carga sin errores, se recorre con el teclado, no desborda en móvil con
 * todas las tablas abiertas y cumple axe (WCAG AA). Desde la fase UX8b se ve una ficha cada vez, la que
 * se elige en la línea del tiempo, y los enlaces a una norma abren la suya. Las normas se leen de la cronología de /data y
 * los textos, de la propia página: no se escriben cifras aquí.
 */

const RUTA = '/reformas';
const IDS = (
  JSON.parse(
    readFileSync(path.resolve(import.meta.dirname, '../data/normativa/cronologia.json'), 'utf8'),
  ) as { normas: { id: string }[] }
).normas.map((n) => n.id);

async function abrirPagina(page: Page, ruta = RUTA): Promise<void> {
  await page.goto(url(ruta));
  await esperarPagina(page);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('article.ref-ficha')).toHaveCount(IDS.length);
}

const punto = (page: Page, id: string) => page.locator(`#ref-norma-pestana-${id}`);
const ficha = (page: Page, id: string) => page.locator(`#ref-${id}`);

/** Elige una norma en la línea del tiempo y comprueba que es la única ficha a la vista. */
async function elegir(page: Page, id: string): Promise<void> {
  await punto(page, id).click();
  await expect(punto(page, id)).toHaveAttribute('aria-selected', 'true');
  await expect(ficha(page, id)).toBeVisible();
  await expect(page.locator('article.ref-ficha:visible')).toHaveCount(1);
}

async function abrirTodo(page: Page): Promise<void> {
  await abrirDesplegablesYTablas(page);
}

async function axe(page: Page, incluir?: string): Promise<string[]> {
  let constructor = new AxeBuilder({ page }).withTags([
    'wcag2a',
    'wcag2aa',
    'wcag21a',
    'wcag21aa',
    'wcag22aa',
  ]);
  if (incluir !== undefined) constructor = constructor.include(incluir);
  const resultado = await constructor.analyze();
  return resultado.violations.map(
    (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

test.describe('página «Reformas»', () => {
  test('carga sin errores de consola ni peticiones externas, con una ficha por norma en orden', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirPagina(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Reformas' })).toBeVisible();
    const ids = await page.locator('article.ref-ficha').evaluateAll((n) => n.map((e) => e.id));
    expect(ids).toEqual(IDS.map((id) => `ref-${id}`));
    await expect(page.locator('.ref-graficos figure.grafico').first()).toBeVisible();
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('todas las fichas tienen los mismos apartados, fechas, cita y fuente', async ({ page }) => {
    await abrirPagina(page);
    // Las citas, los parámetros y los enlaces de cada ficha van en su desplegable (fase RT).
    await abrirPlegables(page);
    for (const id of IDS) {
      await elegir(page, id);
      const f = ficha(page, id);
      await expect(f.locator('h3')).toHaveText([
        'Qué cambia',
        'Parámetros afectados: valor antes y valor después',
        'Calendario de aplicación',
        'Dónde se explica en esta web',
        'La norma',
      ]);
      await expect(f.locator('.ref-datos dt')).toHaveCount(5);
      await expect(f.locator('.ref-cambio blockquote').first()).toBeVisible();
      await expect(f.locator(':scope > .linea-fuente')).toBeVisible();
      await expect(f.locator('.ref-aviso')).toContainText('no equivale a un efecto');
    }
  });

  test('la línea del tiempo es una parada del tabulador y se recorre con las flechas', async ({
    page,
  }) => {
    await abrirPagina(page);
    const puntos = page.getByRole('tablist', { name: /^Normas/ }).getByRole('tab');
    await expect(puntos).toHaveCount(IDS.length);
    await expect(page.locator('article.ref-ficha:visible')).toHaveCount(1);
    // Entra en la norma más reciente (fase UX10).
    await expect(puntos.last()).toHaveAttribute('aria-selected', 'true');
    await expect(ficha(page, IDS.at(-1)!)).toBeVisible();
    await puntos.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(puntos.nth(1)).toBeFocused();
    await expect(puntos.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(ficha(page, IDS[1]!)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`#/reformas\\?norma=${IDS[1]!}$`));
    await page.keyboard.press('End');
    await expect(puntos.last()).toBeFocused();
    await expect(ficha(page, IDS.at(-1)!)).toBeVisible();
    await expect(page).toHaveURL(/#\/reformas$/);
    await page.keyboard.press('Home');
    await expect(puntos.first()).toBeFocused();
    await expect(puntos.first()).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(new RegExp(`norma=${IDS[0]!}$`));
    await page.keyboard.press('Tab');
    await expect(page.locator('.ref-linea summary')).toBeFocused();
  });

  test('la lista de normas y «Norma siguiente» llevan a la ficha y le dan el foco', async ({
    page,
  }) => {
    await abrirPagina(page);
    await page.locator('.ref-linea summary').click();
    const enlaces = page.locator('.ref-linea-lista a');
    await expect(enlaces).toHaveCount(IDS.length);
    await enlaces.nth(8).click();
    await expect(page.locator(`#ref-${IDS[8]!}-titulo`)).toBeFocused();
    await expect(punto(page, IDS[8]!)).toHaveAttribute('aria-selected', 'true');
    await ficha(page, IDS[8]!)
      .locator('xpath=..')
      .getByRole('link', { name: /^Norma siguiente/ })
      .click();
    await expect(page.locator(`#ref-${IDS[9]!}-titulo`)).toBeFocused();
    await expect(punto(page, IDS[9]!)).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(new RegExp(`norma=${IDS[9]!}$`));
    await expect(page.locator('article.ref-ficha:visible')).toHaveCount(1);
  });

  for (const [nombre, ruta] of [
    ['con «?norma=»', `${RUTA}?norma=ley-27-2011`],
    ['antiguo «#ref-…»', '/ref-ley-27-2011-titulo'],
  ] as const) {
    test(`un enlace ${nombre} abre la ficha de su norma`, async ({ page }) => {
      // El enlace antiguo es «…/Pensiones/#ref-…», sin barra tras la almohadilla.
      await page.goto(url(ruta).replace('#/ref-', '#ref-'));
      await esperarPagina(page);
      await expect(ficha(page, 'ley-27-2011')).toBeVisible();
      await expect(page.locator('#ref-ley-27-2011-titulo')).toBeFocused();
      await expect(page.locator('#ref-ley-27-2011-titulo')).toBeInViewport();
      await expect(punto(page, 'ley-27-2011')).toHaveAttribute('aria-selected', 'true');
      await expect(page).toHaveURL(/#\/reformas\?norma=ley-27-2011$/);
    });
  }

  test('las fichas que no se ven no dejan hueco antes de la elegida', async ({ page }) => {
    await abrirPagina(page, `${RUTA}?norma=${IDS.at(-1)!}`);
    const hueco = await page.evaluate(
      (id) =>
        document.getElementById(id)!.getBoundingClientRect().top -
        document.querySelector('.ref-linea')!.getBoundingClientRect().bottom,
      `ref-${IDS.at(-1)!}`,
    );
    expect(hueco).toBeLessThan(80);
  });

  test('en móvil, todos los puntos se ven, miden 44 px y no desbordan', async ({ page }) => {
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await abrirPagina(page);
      const cajas = await page.locator('.ref-eje-punto').evaluateAll((n) =>
        n.map((e) => {
          const c = e.getBoundingClientRect();
          return { ancho: c.width, alto: c.height, izq: c.left, der: c.right };
        }),
      );
      expect(cajas).toHaveLength(IDS.length);
      for (const c of cajas) {
        expect(c.ancho).toBeGreaterThanOrEqual(44);
        expect(c.alto).toBeGreaterThanOrEqual(44);
        expect(c.izq).toBeGreaterThanOrEqual(0);
        expect(c.der).toBeLessThanOrEqual(width);
      }
    }
  });

  test('los enlaces a «Cómo se calcula» y a «Tipos de pensión» llevan a esas páginas', async ({
    page,
  }) => {
    await abrirPagina(page, `${RUTA}?norma=ley-27-2011`);
    await abrirPlegables(page);
    await ficha(page, 'ley-27-2011').getByRole('link', { name: 'Tipos de pensión' }).click();
    await expect(page).toHaveURL(/#\/tipos-de-pension$/);
    await page.goBack();
    await esperarPagina(page);
    await abrirPlegables(page);
    await page.locator('#ref-ley-27-2011').getByRole('link', { name: 'Cómo se calcula' }).click();
    await expect(page).toHaveURL(/#\/como-se-calcula$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Cómo se calcula' })).toBeVisible();
  });

  test('los tres gráficos tienen tabla, fuente y «Cómo leerlo»', async ({ page }) => {
    await abrirPagina(page);
    const figuras = page.locator('.ref-graficos figure.grafico');
    expect(await figuras.count()).toBe(3);
    for (let i = 0; i < 3; i++) {
      const f = figuras.nth(i);
      await expect(f.locator('figcaption')).toBeVisible();
      await comprobarFilaDeBotones(f);
    }
  });

  test('las tablas de cada ficha se abren con «Cómo leerlo» y tienen fuente', async ({ page }) => {
    await abrirPagina(page, `${RUTA}?norma=ley-27-2011`);
    // Solo se abre el desplegable de la ficha: el «Cómo leerlo» de la tabla se abre con el teclado.
    await page.locator('#ref-ley-27-2011 > details[data-plegable]').evaluate((d) => {
      (d as HTMLDetailsElement).open = true;
    });
    const tabla = page.locator('#ref-ley-27-2011 .ref-tabla').first();
    await expect(tabla.locator('table')).toBeVisible();
    await expect(tabla.locator('.linea-fuente')).toBeVisible();
    const resumen = tabla.locator('details > summary');
    await resumen.focus();
    await page.keyboard.press('Enter');
    await expect(tabla.locator('details')).toHaveAttribute('open', '');
    await expect(tabla.locator('details')).toContainText('no dice cómo afecta');
  });

  test('axe de la página completa, con todo abierto, sin infracciones de WCAG AA', async ({
    page,
  }) => {
    await abrirPagina(page);
    await abrirTodo(page);
    expect(await axe(page)).toEqual([]);
  });

  for (const id of ['ley-26-1985', 'ley-27-2011', 'rdl-2-2023', 'rd-241-2026']) {
    test(`axe de la ficha «${id}» con sus tablas abiertas`, async ({ page }) => {
      await abrirPagina(page, `${RUTA}?norma=${id}`);
      await abrirTodo(page);
      expect(await axe(page, `#ref-${id}`)).toEqual([]);
    });
  }

  test('no desborda con las tablas abiertas (en móvil y en escritorio)', async ({ page }) => {
    await abrirPagina(page);
    await abrirTodo(page);
    for (const id of IDS) {
      await elegir(page, id);
      const desborda = await page.evaluate((idFicha) => {
        const f = document.getElementById(idFicha);
        return {
          pagina: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          ficha: f !== null && f.scrollWidth > f.clientWidth,
        };
      }, `ref-${id}`);
      expect(desborda, id).toEqual({ pagina: false, ficha: false });
    }
    const anchos = await page.evaluate(() =>
      [...document.querySelectorAll('.ref-graficos figure')].map(
        (s) => s.scrollWidth > s.clientWidth,
      ),
    );
    expect(anchos).not.toContain(true);
  });
});
