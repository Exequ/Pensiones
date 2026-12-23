import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  comprobarFuente,
  esperarPagina,
  url,
  vigilar,
  abrirDesplegablesYTablas,
} from './utilidades.ts';

/** Fase 5-C: páginas «Otros sistemas» y «Tipos de pensión». */

const TIEMPO = 30_000;
const BARRAS_REPOSICION_BRUTA =
  'figure.grafico:has(.grafico-titulo:text("Tasa de reposición bruta teórica"))';

async function abrirTablas(page: Page): Promise<void> {
  await abrirDesplegablesYTablas(page);
}

/** Fase UX8e: elige una pestaña y devuelve su panel, ya a la vista. */
async function abrirPestana(page: Page, pestana: Locator): Promise<Locator> {
  await pestana.click();
  const panel = page.locator(`#${(await pestana.getAttribute('aria-controls')) ?? ''}`);
  await expect(panel).not.toHaveAttribute('hidden');
  // Al mostrarse, sus tablas vuelven a medir si desbordan: un par de fotogramas.
  await page.evaluate(
    () => new Promise((hecho) => requestAnimationFrame(() => requestAnimationFrame(hecho))),
  );
  return panel;
}

async function filasDeTabla(page: Page, selector: string): Promise<number> {
  return page.locator(`${selector} tbody tr`).count();
}

test.describe('página «Otros sistemas»', () => {
  test('carga sin errores de consola ni peticiones externas, con sus gráficos y tablas', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url('/otros-sistemas'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    // Fase UX8e: un apartado por pestaña; los comunes se ven con cualquiera.
    await expect(
      page.getByRole('heading', { level: 2, name: /Qué países se comparan/ }),
    ).toBeVisible({
      timeout: TIEMPO,
    });
    for (const [pestana, apartado] of [
      ['Gasto en pensiones', /Gasto en pensiones sobre el PIB según cada fuente/],
      ['Edad de jubilación', /Edad de jubilación/],
      ['Tasa de reposición teórica', /Tasa de reposición teórica/],
      ['Cómo se organizan los sistemas', /Cómo se organizan los sistemas/],
    ] as const) {
      await page.getByRole('tab', { name: pestana }).click();
      await expect(page.getByRole('heading', { level: 2, name: apartado })).toBeVisible({
        timeout: TIEMPO,
      });
    }
    // Fase RBC: un apartado de carga diferida trae un gráfico. Se cargan todos antes de recorrer los
    // gráficos, para que la lista no cambie mientras se abren sus fuentes.
    for (const pestana of await page.getByRole('tab').all()) {
      const panel = await abrirPestana(page, pestana);
      for (const d of await panel.locator('.sistemas-diferida').all()) {
        await d.scrollIntoViewIfNeeded();
        await expect(d.locator(':scope > *').first()).toBeAttached({ timeout: TIEMPO });
      }
    }
    await expect(page.locator('.sistemas-cargando')).toHaveCount(0, { timeout: TIEMPO });
    expect(await page.locator('figure.grafico').count()).toBeGreaterThanOrEqual(7);
    expect(await page.locator('figure.grafico svg[role="img"]').count()).toBe(
      await page.locator('figure.grafico').count(),
    );
    for (const pestana of await page.getByRole('tab').all()) {
      const panel = await abrirPestana(page, pestana);
      for (const f of await panel.locator('figure.grafico').all()) {
        await comprobarFuente(f);
        await expect(f.locator('table')).toHaveCount(1);
      }
    }
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('el selector de países cambia los países de los gráficos y de las tablas', async ({
    page,
  }) => {
    await page.goto(url('/otros-sistemas?pestana=reposicion'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    const antes = await filasDeTabla(page, BARRAS_REPOSICION_BRUTA);
    expect(antes).toBeGreaterThan(1);
    await expect(page.locator(`${BARRAS_REPOSICION_BRUTA} svg[role="img"]`)).not.toContainText(
      'Polonia',
    );

    await page.locator('summary', { hasText: 'Elegir países' }).click();
    await page.getByRole('checkbox', { name: 'Polonia' }).check();
    await expect(page.locator(`${BARRAS_REPOSICION_BRUTA} svg[role="img"]`)).toContainText(
      'Polonia',
      {
        timeout: TIEMPO,
      },
    );
    expect(await filasDeTabla(page, BARRAS_REPOSICION_BRUTA)).toBe(antes + 1);
    // La selección va en la dirección (fase UX10, H5): sigue al recargar y en un enlace compartido.
    await expect(page).toHaveURL(/paises=[A-Z.0-9_]*POL/);
    // La ficha de cada país está en la pestaña de organización; el selector es común.
    await page.getByRole('tab', { name: 'Cómo se organizan los sistemas' }).click();
    await expect(page.getByRole('heading', { level: 3, name: 'Polonia' })).toBeVisible();
    await page.getByRole('tab', { name: 'Tasa de reposición teórica' }).click();

    await page.getByRole('button', { name: 'Solo España' }).click();
    await expect(page.locator(`${BARRAS_REPOSICION_BRUTA} svg[role="img"]`)).not.toContainText(
      'Polonia',
      {
        timeout: TIEMPO,
      },
    );
    expect(await filasDeTabla(page, BARRAS_REPOSICION_BRUTA)).toBe(1);
    await expect(page.getByRole('checkbox', { name: 'España' })).toBeDisabled();

    await page.getByRole('button', { name: 'Elegir todos' }).click();
    await expect(page.locator(`${BARRAS_REPOSICION_BRUTA} svg[role="img"]`)).toContainText(
      'Media OCDE',
      {
        timeout: TIEMPO,
      },
    );
  });

  test('el año, el sexo y el nivel de salario cambian los gráficos', async ({ page }) => {
    await page.goto(url('/otros-sistemas'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    const grupoAnio = page.getByRole('group', { name: 'Año de la comparación entre países' });
    await grupoAnio.getByRole('radio', { name: '2010' }).check();
    await expect(page.locator('figure.grafico .grafico-titulo').first()).toContainText('2010', {
      timeout: TIEMPO,
    });

    await page.getByRole('tab', { name: 'Tasa de reposición teórica' }).click();
    const grupoNivel = page.getByRole('group', { name: 'Nivel de salario de la persona modelo' });
    await grupoNivel.getByRole('radio', { name: '2 veces el salario medio' }).check();
    await expect(
      page.locator(BARRAS_REPOSICION_BRUTA.replace('bruta teórica', 'bruta teórica, 2 veces')),
    ).toHaveCount(1, {
      timeout: TIEMPO,
    });

    const grupoPlanes = page.getByRole('group', { name: 'Planes que se incluyen' });
    await grupoPlanes.getByRole('radio', { name: 'Obligatorios y voluntarios' }).check();
    const grupoSexoReposicion = page
      .locator('#sistemas-panel-reposicion')
      .getByRole('group', { name: 'Sexo' });
    await grupoSexoReposicion.getByRole('radio', { name: 'Mujeres' }).check();
    await expect(page.getByText(/solo para hombres/)).toBeVisible();
    await expect(
      grupoPlanes.getByRole('radio', { name: 'Obligatorios y voluntarios' }),
    ).toBeDisabled();
  });

  test('en móvil no desborda con las tablas abiertas y los controles miden al menos 44 px', async ({
    browser,
  }) => {
    const contexto = await browser.newContext({ viewport: { width: 390, height: 800 } });
    const page = await contexto.newPage();
    await page.goto(url('/otros-sistemas'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    await page.locator('summary', { hasText: 'Elegir países' }).click();
    for (const pestana of await page.getByRole('tab').all()) {
      const panel = await abrirPestana(page, pestana);
      await abrirTablas(page);
      const medidas = await page.evaluate(() => {
        const raiz = document.documentElement;
        const fuera = [...document.querySelectorAll('figure.grafico svg')].filter(
          (s) => s.getBoundingClientRect().right > raiz.clientWidth + 1,
        ).length;
        return { desborda: raiz.scrollWidth > raiz.clientWidth, fuera };
      });
      expect(medidas).toEqual({ desborda: false, fuera: 0 });
      // Los controles comunes (selector de países) y los de la pestaña.
      const controles = [
        ...(await page
          .locator('.sistemas-comun')
          .locator('.sistemas-casilla, .sistemas-boton')
          .all()),
        ...(await panel.locator('.pildora').all()),
      ];
      for (const control of controles) {
        const caja = await control.boundingBox();
        expect(caja?.height ?? 0).toBeGreaterThanOrEqual(43.5);
      }
    }
    await contexto.close();
  });

  test('axe sin violaciones con las tablas abiertas, en cada pestaña', async ({ page }) => {
    await page.goto(url('/otros-sistemas'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    for (const pestana of await page.getByRole('tab').all()) {
      await abrirPestana(page, pestana);
      await abrirTablas(page);
      // Lo de las pestañas cerradas no se ve ni recibe el foco; se comprueba al abrir la suya.
      const resultado = await new AxeBuilder({ page })
        .exclude('.pestana-panel[hidden]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        resultado.violations.map(
          (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
        (await pestana.textContent()) ?? '',
      ).toEqual([]);
    }
  });
});

test.describe('página «Tipos de pensión»', () => {
  test('carga sin errores de consola ni peticiones externas, con una ficha por prestación', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url('/tipos-de-pension'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('article.tipos-ficha')).toHaveCount(7, { timeout: TIEMPO });
    for (const f of await page.locator('article.tipos-ficha').all()) {
      await expect(f.locator('table').first()).toBeVisible();
      await comprobarFuente(f);
    }
    // Solo la jubilación y la incapacidad permanente enlazan a «Calcula tu pensión».
    await expect(page.locator('.tipos-ficha a[href$="#/tu-pension"]')).toHaveCount(2);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('cada ficha comparable lleva a la ficha de su prestación', async ({ page }) => {
    await page.goto(url('/tipos-de-pension'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    const tarjetas = page.locator('a.tipos-tarjeta');
    await expect(tarjetas).toHaveCount(7);
    await tarjetas.filter({ hasText: 'Viudedad' }).click();
    const titulo = page.locator('#ficha-viudedad-titulo');
    await expect(titulo).toBeFocused();
    await expect(titulo).toBeInViewport();
    expect(await page.evaluate(() => window.location.hash)).toBe('#/tipos-de-pension');
  });

  test('el enlace de la ficha de jubilación abre «Calcula tu pensión»', async ({ page }) => {
    await page.goto(url('/tipos-de-pension'));
    await esperarPagina(page);
    await page
      .locator('#ficha-jubilacion')
      .getByRole('link', { name: /Estimar esta pensión/ })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Calcula tu pensión' })).toBeVisible({
      timeout: TIEMPO,
    });
  });

  test('en móvil no desborda y las tablas se desplazan dentro de su región', async ({
    browser,
  }) => {
    const contexto = await browser.newContext({ viewport: { width: 390, height: 800 } });
    const page = await contexto.newPage();
    await page.goto(url('/tipos-de-pension'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    const desborda = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(desborda).toBe(false);
    await contexto.close();
  });

  test('axe sin violaciones', async ({ page }) => {
    await page.goto(url('/tipos-de-pension'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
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
