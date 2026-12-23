import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  abrirIndice,
  abrirPlegables,
  barraIndice,
  esperarPagina,
  url,
  vigilar,
  abrirDesplegablesYTablas,
} from './utilidades.ts';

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
) as {
  mitos: {
    id: string;
    enunciado: string;
    revisionActuarial: string;
    afirmacionesPorRevisar: string[];
  }[];
};
const MITOS = catalogo.mitos;

async function abrirPagina(page: Page): Promise<void> {
  await page.goto(url(RUTA));
  await esperarPagina(page);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('section.mito')).toHaveCount(MITOS.length);
}

/** Abre una afirmación con su botón, como hace quien la lee (fase UX8a). */
async function abrirAfirmacion(page: Page, id: string): Promise<void> {
  const boton = page.locator(`#${id}-titulo > button`);
  await boton.click();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
}

/** Abre todas las afirmaciones, sus desplegables y las tablas de los gráficos. */
async function abrirTablas(page: Page): Promise<void> {
  await abrirPlegables(page);
  await expect(page.locator('.mito-boton[aria-expanded="false"]')).toHaveCount(0);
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

test.describe('página «Mitos y realidades»', () => {
  test('carga sin errores de consola ni peticiones externas, con una tarjeta por afirmación y en el orden del catálogo', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirPagina(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Mitos y realidades' })).toBeVisible();
    const ids = await page.locator('section.mito').evaluateAll((n) => n.map((e) => e.id));
    expect(ids).toEqual(MITOS.map((m) => m.id));
    await abrirAfirmacion(page, MITOS[0]!.id);
    await expect(page.locator('section.mito figure.grafico').first()).toBeVisible();
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('las afirmaciones se ven cerradas, con su respuesta corta, y se abren y cierran con el teclado y al pulsar en la fila', async ({
    page,
  }) => {
    await abrirPagina(page);
    const botones = page.locator('.mito-boton');
    await expect(botones).toHaveCount(MITOS.length);
    await expect(page.locator('.mito-respuesta:visible')).toHaveCount(MITOS.length);
    await expect(page.locator('.mito-boton[aria-expanded="true"]')).toHaveCount(0);
    await expect(page.locator('section.mito figure.grafico:visible')).toHaveCount(0);
    const boton = botones.first();
    const panel = page.locator(`#${MITOS[0]!.id}-explicacion`);
    await expect(panel).toHaveAttribute('hidden', 'until-found');
    await boton.focus();
    await page.keyboard.press('Enter');
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
    await expect(panel.locator('.mito-resumen')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(boton).toHaveAttribute('aria-expanded', 'false');
    await expect(panel.locator('.mito-resumen')).toBeHidden();
    // La respuesta corta también se pulsa: toda la fila abre la explicación.
    const respuesta = page.locator('.mito-respuesta').nth(1);
    await respuesta.evaluate((e) => {
      e.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    const caja = (await respuesta.boundingBox())!;
    await page.mouse.click(caja.x + 20, caja.y + caja.height / 2);
    await expect(botones.nth(1)).toHaveAttribute('aria-expanded', 'true');
    // El encabezado se encuentra como tal y su botón anuncia nombre y estado.
    await expect(
      page
        .getByRole('heading', { level: 2, name: MITOS[1]!.enunciado })
        .getByRole('button', { expanded: true }),
    ).toBeVisible();
  });

  test('la etiqueta «Pendiente de revisión» está solo en las afirmaciones pendientes del catálogo', async ({
    page,
  }) => {
    await abrirPagina(page);
    const pendientes = MITOS.filter(
      (m) => m.revisionActuarial === 'pendiente' || m.afirmacionesPorRevisar.length > 0,
    );
    await expect(page.locator('.mito-revision')).toHaveCount(pendientes.length);
    for (const { id } of pendientes) {
      const etiqueta = page.locator(`#${id} .mito-revision`);
      await etiqueta.locator(':scope > summary').click();
      await expect(etiqueta.locator('details')).toBeVisible();
      await expect(page.locator(`#${id} .mito-boton`)).toHaveAttribute('aria-expanded', 'false');
    }
  });

  test('un enlace a otra afirmación la abre y lleva a ella', async ({ page }) => {
    await abrirPagina(page);
    await abrirAfirmacion(page, 'sin-nacimientos-no-hay-pensiones');
    await page.getByRole('link', { name: 'afirmación sobre la sostenibilidad' }).click();
    const titulo = page.locator('#pensiones-publicas-insostenibles-titulo');
    await expect(titulo).toBeFocused();
    await expect(titulo).toBeInViewport();
    await expect(titulo.locator('button')).toHaveAttribute('aria-expanded', 'true');
  });

  test('«Abrir todos los desplegables» abre las afirmaciones con sus gráficos al ancho de la columna, y las cierra', async ({
    page,
  }) => {
    await abrirPagina(page);
    await page.getByRole('button', { name: 'Abrir todos los desplegables' }).click();
    await expect(page.locator('.mito-boton[aria-expanded="true"]')).toHaveCount(MITOS.length);
    const anchos = await page
      .locator('section.mito .grafico-lienzo')
      .evaluateAll((n) =>
        n.map((l) => [
          Math.floor(l.getBoundingClientRect().width),
          Number(l.querySelector('svg[role="img"]')?.getAttribute('width')),
        ]),
      );
    expect(anchos.length).toBeGreaterThan(12);
    for (const [caja, dibujo] of anchos) expect(dibujo).toBe(caja);
    await page.getByRole('button', { name: 'Cerrar todos los desplegables' }).click();
    await expect(page.locator('.mito-boton[aria-expanded="true"]')).toHaveCount(0);
  });

  test('el índice se recorre con el teclado y mueve el foco al encabezado de la afirmación', async ({
    page,
  }) => {
    await abrirPagina(page);
    // En ordenador, la lista de la página hace de índice y la barra sale al bajar (fase UX8a).
    await page.locator(`#${MITOS.at(-1)!.id}`).scrollIntoViewIfNeeded();
    await expect(barraIndice(page, 'Afirmaciones')).toBeVisible();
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
    await expect(page.locator(`#${MITOS[3]!.id}-titulo > button`)).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    // La ruta no cambia (HashRouter): sigue siendo la página de la sección.
    await expect(page).toHaveURL(/#\/mitos-y-realidades$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Mitos y realidades' })).toBeVisible();
  });

  test('los enlaces a otras páginas llevan a la sección indicada', async ({ page }) => {
    await abrirPagina(page);
    await abrirAfirmacion(page, MITOS[0]!.id);
    const enlace = page.locator(`#${MITOS[0]!.id} .mito-enlaces a`).first();
    const destino = await enlace.getAttribute('href');
    expect(destino).toMatch(/^#\/[a-z-]+$/);
    await enlace.click();
    await expect(page).toHaveURL(new RegExp(`${destino}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('la tarjeta del IPC da la diferencia año a año y el acumulado desde 2011', async ({
    page,
  }) => {
    await abrirPagina(page);
    await abrirAfirmacion(page, 'pensiones-siempre-con-el-ipc');
    const tarjeta = page.locator('#pensiones-siempre-con-el-ipc');
    await expect(tarjeta).toContainText(/pero en el conjunto queda un [\d,]+\s% por debajo/);
    await expect(tarjeta.locator('figure.grafico')).toHaveCount(2);
    for (const nombre of [
      /según el año de partida/,
      /Subida inicial y subida que queda/,
      /variación del IPC, año a año/,
    ])
      await expect(tarjeta.getByRole('table', { name: nombre })).toBeVisible();
  });

  test('la tarjeta de las personas mayores abre con la renta, la pobreza, la vivienda y las pensiones', async ({
    page,
  }) => {
    await abrirPagina(page);
    await abrirAfirmacion(page, 'mayores-en-pobreza');
    const titulos = page.locator('#mayores-en-pobreza figure.grafico .grafico-titulo');
    await expect(titulos.nth(0)).toContainText('Renta mediana');
    await expect(titulos.nth(1)).toContainText('riesgo de pobreza por grupos de edad');
    await expect(titulos.nth(2)).toContainText('vivienda propia');
    await expect(titulos.nth(3)).toContainText('Pensión media y salario medio');
    // Los cuerpos diferidos se cargan al llegar a ellos.
    for (const bloque of await page.locator('#mayores-en-pobreza .mito-diferido').all()) {
      await bloque.scrollIntoViewIfNeeded();
      await expect(bloque.locator('table').first()).toBeAttached();
    }
    await expect(
      page.locator('#mayores-en-pobreza').getByRole('table', { name: /escala de equivalencia/ }),
    ).toBeVisible();
    await expect(page.locator('#mayores-en-pobreza')).toContainText('@jongonzlz');
  });

  test('la tarjeta de «cobran más de lo cotizado» da la tabla de M7, sin gráficos', async ({
    page,
  }) => {
    await abrirPagina(page);
    await abrirAfirmacion(page, 'jubilados-cobran-mas-de-lo-cotizado');
    const tarjeta = page.locator('#jubilados-cobran-mas-de-lo-cotizado');
    await expect(tarjeta.locator('figure.grafico')).toHaveCount(0);
    await expect(tarjeta.locator('.como-leerlo').first()).toBeVisible();
    await expect(tarjeta.locator('.linea-fuente').first()).toBeVisible();
  });

  test('la hucha destaca su frase en negrita, visible y accesible', async ({ page }) => {
    await abrirPagina(page);
    const fuerte = page.locator('#hucha-vaciada .mito-respuesta strong.mito-enfasis');
    await expect(fuerte).toHaveCount(1);
    await expect(fuerte).toBeVisible();
    await expect(fuerte).toContainText('meses de gasto en pensiones contributivas');
    // El énfasis se ve: peso mayor que el del resto del párrafo y color de tinta.
    const pesos = await fuerte.evaluate((e) => ({
      fuerte: Number(getComputedStyle(e).fontWeight),
      parrafo: Number(getComputedStyle(e.parentElement ?? e).fontWeight),
    }));
    expect(pesos.fuerte).toBeGreaterThan(pesos.parrafo);
    expect(await axe(page, '#hucha-vaciada .mito-cabecera')).toEqual([]);
  });

  test('hucha: «cotización» va en negrita y subrayada y abre el recuadro con la pregunta del usuario', async ({
    page,
  }) => {
    await abrirPagina(page);
    await abrirAfirmacion(page, 'hucha-vaciada');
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
    await abrirAfirmacion(page, 'hucha-vaciada');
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
    await abrirAfirmacion(page, 'menos-cotizantes-por-pensionista');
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
    await abrirAfirmacion(page, 'sistema-en-deficit');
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
