import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { abrirIndice, esperarPagina, url, vigilar } from './utilidades.ts';

/**
 * Fase «Mitos y realidades»: la página carga sin errores, se recorre con el teclado, no desborda en
 * móvil con las tablas abiertas y cumple axe (WCAG AA). Las afirmaciones se leen del catálogo, no
 * se escriben aquí.
 */

const RUTA = '/mitos-y-realidades';
const catalogo = JSON.parse(
  readFileSync(
    path.resolve(import.meta.dirname, '../data/mitos/afirmaciones-circulantes.json'),
    'utf8',
  ),
) as { mitos: { id: string; enunciado: string }[] };
const MITOS = catalogo.mitos;

async function abrirPagina(page: Page): Promise<void> {
  await page.goto(url(RUTA));
  await esperarPagina(page);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('section.mito')).toHaveCount(MITOS.length);
}

async function abrirTablas(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const d of document.querySelectorAll('details')) d.open = true;
  });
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

test.describe('página «Mitos y realidades»', () => {
  test('carga sin errores de consola ni peticiones externas, con una tarjeta por afirmación y en el orden del catálogo', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirPagina(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Mitos y realidades' })).toBeVisible();
    const ids = await page.locator('section.mito').evaluateAll((n) => n.map((e) => e.id));
    expect(ids).toEqual(MITOS.map((m) => m.id));
    await expect(page.locator('section.mito figure.grafico').first()).toBeVisible();
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('el índice se recorre con el teclado y mueve el foco al encabezado de la afirmación', async ({
    page,
  }) => {
    await abrirPagina(page);
    const indice = await abrirIndice(page, 'Afirmaciones');
    const enlaces = indice.getByRole('link');
    await expect(enlaces).toHaveCount(MITOS.length);
    // Se llega con Tab al primer enlace del índice y se recorre en el orden del catálogo.
    await enlaces.first().focus();
    await expect(enlaces.first()).toBeFocused();
    for (let i = 1; i < 4; i++) {
      await page.keyboard.press('Tab');
      await expect(enlaces.nth(i)).toBeFocused();
    }
    await page.keyboard.press('Enter');
    await expect(page.locator(`#${MITOS[3]!.id}-titulo`)).toBeFocused();
    // La ruta no cambia (HashRouter): sigue siendo la página de la sección.
    await expect(page).toHaveURL(/#\/mitos-y-realidades$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Mitos y realidades' })).toBeVisible();
  });

  test('los enlaces a otras páginas llevan a la sección indicada', async ({ page }) => {
    await abrirPagina(page);
    const enlace = page.locator(`#${MITOS[0]!.id} .mito-enlaces a`).first();
    const destino = await enlace.getAttribute('href');
    expect(destino).toMatch(/^#\/[a-z-]+$/);
    await enlace.click();
    await expect(page).toHaveURL(new RegExp(`${destino}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('la tarjeta del IPC da la diferencia año a año, sin acumulado', async ({ page }) => {
    await abrirPagina(page);
    const tarjeta = page.locator('#pensiones-siempre-con-el-ipc');
    await expect(tarjeta).toContainText('no el acumulado');
    await expect(tarjeta.locator('figure.grafico')).toHaveCount(1);
    await expect(tarjeta.locator('table').first()).toBeVisible();
  });

  test('la tarjeta de «cobran más de lo cotizado» da la tabla de M7, sin gráficos', async ({
    page,
  }) => {
    await abrirPagina(page);
    const tarjeta = page.locator('#jubilados-cobran-mas-de-lo-cotizado');
    await expect(tarjeta.locator('figure.grafico')).toHaveCount(0);
    await expect(tarjeta.locator('.como-leerlo').first()).toBeVisible();
    await expect(tarjeta.locator('.linea-fuente').first()).toBeVisible();
  });

  test('la hucha destaca su frase en negrita, visible y accesible', async ({ page }) => {
    await abrirPagina(page);
    const fuerte = page.locator('#hucha-vaciada .mito-resumen strong');
    await expect(fuerte).toHaveCount(1);
    await expect(fuerte).toBeVisible();
    await expect(fuerte).toContainText('meses de gasto en pensiones contributivas');
    // El énfasis se ve: peso mayor que el del resto del párrafo y color de tinta.
    const pesos = await fuerte.evaluate((e) => ({
      fuerte: Number(getComputedStyle(e).fontWeight),
      parrafo: Number(getComputedStyle(e.parentElement ?? e).fontWeight),
    }));
    expect(pesos.fuerte).toBeGreaterThan(pesos.parrafo);
    expect(await axe(page, '#hucha-vaciada .mito-resumen')).toEqual([]);
  });

  test('hucha: «cotización» va en negrita y subrayada y abre el recuadro con la pregunta del usuario', async ({
    page,
  }) => {
    await abrirPagina(page);
    const boton = page.locator('#hucha-vaciada .mito-resumen button.palabra-nota-boton');
    await expect(boton).toHaveCount(1);
    await expect(boton).toHaveText('cotización');
    const estilo = await boton.evaluate((e) => ({
      peso: Number(getComputedStyle(e).fontWeight),
      pesoParrafo: Number(getComputedStyle(e.closest('p') ?? e).fontWeight),
      subrayado: getComputedStyle(e).textDecorationLine,
    }));
    expect(estilo.peso).toBeGreaterThan(estilo.pesoParrafo);
    expect(estilo.subrayado).toContain('underline');
    const idCaja = (await boton.getAttribute('aria-controls')) ?? '';
    const caja = page.locator(`[id="${idCaja}"]`);
    await expect(caja).toBeHidden();
    // Pasar el ratón (en escritorio) o pulsar (en móvil) abre el recuadro.
    if ((page.viewportSize()?.width ?? 0) > 960) {
      await boton.hover();
      await expect(caja).toBeVisible();
      await page.mouse.move(0, 0);
      await expect(caja).toBeHidden();
    }
    await boton.click();
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
    await expect(caja).toBeVisible();
    await expect(caja).toHaveText(
      '¿Una cotización adicional que no genera derecho a prestaciones, se puede considerar realmente una cotización, o se parece más a un impuesto?',
    );
    // El recuadro cabe en la ventana.
    const caja_ = await caja.boundingBox();
    expect(caja_?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((caja_?.x ?? 0) + (caja_?.width ?? 0)).toBeLessThanOrEqual(
      page.viewportSize()?.width ?? 0,
    );
    expect(await axe(page, '#hucha-vaciada .mito-resumen')).toEqual([]);
    await boton.focus();
    await page.keyboard.press('Escape');
    await page.mouse.move(0, 0);
    await expect(caja).toBeHidden();
  });

  test('el enlace a los préstamos lleva al apartado de «La hucha» y le da el foco', async ({
    page,
  }) => {
    await abrirPagina(page);
    const enlace = page.locator('#hucha-vaciada .mito-resumen a').filter({ hasText: 'La hucha' });
    await expect(enlace).toHaveCount(1);
    await enlace.click();
    await expect(page).toHaveURL(/#\/hucha$/);
    const destino = page.locator('#prestamos-en-la-practica');
    await expect(destino).toBeVisible();
    await expect(destino).toBeFocused();
    expect(await axe(page, '#prestamos-en-la-practica')).toEqual([]);
  });

  test('cotizantes: el desplegable «Cómo se calcula» está cerrado y se abre con el teclado', async ({
    page,
  }) => {
    await abrirPagina(page);
    const plegable = page.locator('#menos-cotizantes-por-pensionista .mito-resumen details');
    await expect(plegable).toHaveCount(1);
    await expect(plegable).not.toHaveAttribute('open', '');
    const resumen = plegable.locator('summary');
    await expect(resumen).toHaveText('Cómo se calcula');
    await resumen.focus();
    await page.keyboard.press('Enter');
    await expect(plegable).toHaveAttribute('open', '');
    await expect(plegable.locator('p').first()).toBeVisible();
    // Fases RM2b y RA5b: dos variantes de la delimitación.
    await expect(plegable.locator('li')).toHaveCount(2);
    await expect(
      page.locator('#menos-cotizantes-por-pensionista .mito-resumen > p').nth(1),
    ).toContainText('pagaran todas las prestaciones contributivas de la Seguridad Social');
    expect(await axe(page, '#menos-cotizantes-por-pensionista .mito-resumen')).toEqual([]);
  });

  test('déficit: la respuesta da la brecha contributiva, EsadeEcPol y las transferencias, y enlaza «Escala del gasto»', async ({
    page,
  }) => {
    await abrirPagina(page);
    const tarjeta = page.locator('#sistema-en-deficit');
    const resumen = tarjeta.locator('.mito-resumen');
    await expect(resumen).toContainText('brecha contributiva');
    await expect(resumen).toContainText('millones de euros al año');
    await expect(resumen).toContainText('del PIB');
    await expect(resumen).toContainText('cálculo de la web');
    await expect(resumen).toContainText('Según EsadeEcPol');
    await expect(resumen).toContainText('gasto no contributivo');
    await expect(resumen).toContainText('Clases Pasivas');
    await expect(resumen).not.toContainText('presupuestario no financiero');
    // Los saldos oficiales y la variante de perímetro estrecho están plegados.
    const detalle = tarjeta.locator('details.mito-detalle');
    await expect(detalle).not.toHaveAttribute('open', '');
    await expect(detalle.getByText('Variante de perímetro estrecho').first()).toBeHidden();
    await detalle.locator('summary').first().click();
    await expect(detalle.getByText('Variante de perímetro estrecho').first()).toBeVisible();
    await expect(detalle).toContainText('Saldo presupuestario no financiero');
    expect(await axe(page, '#sistema-en-deficit')).toEqual([]);
    const enlace = tarjeta.locator('.mito-enlaces a[href="#/escala-del-gasto"]');
    await expect(enlace).toHaveCount(1);
    await enlace.click();
    await expect(page).toHaveURL(/#\/escala-del-gasto$/);
  });

  test('axe de la página completa, sin infracciones de WCAG AA', async ({ page }) => {
    await abrirPagina(page);
    expect(await axe(page)).toEqual([]);
  });

  for (const mito of MITOS) {
    test(`axe de la tarjeta «${mito.id}» con sus tablas abiertas`, async ({ page }) => {
      await abrirPagina(page);
      await abrirTablas(page);
      expect(await axe(page, `#${mito.id}`)).toEqual([]);
    });
  }

  test('no desborda con las tablas abiertas (en móvil y en escritorio)', async ({ page }) => {
    await abrirPagina(page);
    await abrirTablas(page);
    const desborda = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(desborda).toBe(false);
    // Ningún bloque de las tarjetas se sale de su columna (las tablas se desplazan dentro de su región).
    const anchos = await page.evaluate(() =>
      [...document.querySelectorAll('section.mito')].map((s) => ({
        id: s.id,
        desborda: s.scrollWidth > s.clientWidth,
      })),
    );
    expect(anchos.filter((a) => a.desborda)).toEqual([]);
  });
});
