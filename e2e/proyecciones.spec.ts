import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  APARTADO_DE,
  INDICE_DE,
  MODELO_DE,
  PREFIJO_PESTANAS,
  VALORES_PESTANAS,
  type IdPestana,
} from '../src/modules/proyecciones/apartados.ts';
import {
  abrirIndice,
  comprobarFuente,
  comprobarFilaDeBotones,
  esperarPagina,
  irPorMenu,
  url,
  vigilar,
  cargarBloqueFinanciero,
  abrirDesplegablesYTablas,
} from './utilidades.ts';

const RUTA = '/proyecciones';

async function abrirPestana(page: Page, valor: IdPestana): Promise<void> {
  const pestana = page.getByRole('tab', { name: APARTADO_DE[valor].titulo, exact: true });
  await pestana.click();
  await expect(pestana).toHaveAttribute('aria-selected', 'true');
}

/** Cadena `d` del trazado de las líneas del gráfico con el título dado (cambia si cambian los datos). */
async function trazos(page: Page, parte: string): Promise<string> {
  const figura = page.locator('figure.grafico', { hasText: parte }).first();
  return figura
    .locator('.grafico-lienzo svg[role="img"]')
    .locator('path, rect')
    .evaluateAll((nodos) =>
      nodos.map((n) => n.getAttribute('d') ?? n.getAttribute('width') ?? '').join('|'),
    );
}

test.describe('página «Proyecciones»', () => {
  test('carga sin errores de consola ni peticiones externas y tiene sus gráficos y tablas', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url(RUTA));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Proyecciones');
    await expect(page.getByText('En construcción')).toHaveCount(0);
    // Los de «Gasto» y «Saldos y Fondo» los comprueba `proyecciones-financiero.spec.ts`.
    let total = 0;
    for (const valor of ['poblacion', 'pensiones', 'cotizantes'] as const) {
      await abrirPestana(page, valor);
      const figuras = page.locator(`#${PREFIJO_PESTANAS}-panel-${valor} figure.grafico`);
      total += await figuras.count();
      for (const figura of await figuras.all()) {
        await expect(figura.locator('figcaption')).not.toBeEmpty();
        await expect(figura.locator('svg[role="img"]')).toHaveCount(1);
        await comprobarFilaDeBotones(figura);
        await comprobarFuente(figura);
        await expect(figura.locator('.etiquetas-tipo')).toContainText(
          /Proyección|Cálculo de la web/,
        );
      }
    }
    expect(total).toBeGreaterThanOrEqual(13);
    await cargarBloqueFinanciero(page);
    await expect(page.locator('details.proy-funciona')).toHaveCount(4);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('aparece en la navegación y se llega a ella desde el menú', async ({ page }) => {
    await page.goto(url('/'));
    await esperarPagina(page);
    // En móvil el menú está plegado tras el botón «Menú»; «Proyecciones» va en su grupo.
    await irPorMenu(page, 'Proyecciones');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Proyecciones');
  });

  test('una pestaña por tema, con su nombre, su dirección y el modelo que la calcula', async ({
    page,
  }) => {
    await page.goto(url(RUTA));
    await esperarPagina(page);
    await expect(page.getByRole('tab')).toHaveText([
      'Población de mayores',
      'Pensiones',
      'Cotizantes',
      'Gasto',
      'Saldos y Fondo',
    ]);
    for (const valor of VALORES_PESTANAS) {
      await abrirPestana(page, valor);
      await expect(page).toHaveURL(
        valor === VALORES_PESTANAS[0] ? /#\/proyecciones$/ : new RegExp(`\\?pestana=${valor}$`),
      );
      const panel = page.locator('[role="tabpanel"]:not([hidden])');
      await expect(panel).toHaveCount(1);
      await expect(panel.getByRole('heading', { level: 2 })).toHaveText(APARTADO_DE[valor].titulo);
      // El nombre del modelo lleva al desplegable que lo explica.
      if (valor === 'gasto' || valor === 'saldos') await cargarBloqueFinanciero(page, valor);
      const modelo = panel.locator('.proy-modelo');
      await expect(modelo).toContainText(MODELO_DE[valor].corto);
      await modelo.getByRole('link').click();
      // El de «Saldos y Fondo» es el mismo que el de «Gasto», y está allí.
      const plegable = page.locator('[role="tabpanel"]:not([hidden]) details.proy-funciona');
      await expect(plegable).toHaveAttribute('open', '');
      await expect(plegable.locator('summary').first()).toBeInViewport();
      await expect(plegable).toContainText(`Qué es ${MODELO_DE[valor].corto}`);
    }
  });

  test('cada entrada del índice lleva a su encabezado, en todas las pestañas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const valor of VALORES_PESTANAS) {
      await page.goto('about:blank');
      await page.goto(url(`${RUTA}?pestana=${valor}`));
      await esperarPagina(page);
      if (valor === 'gasto' || valor === 'saldos') await cargarBloqueFinanciero(page, valor);
      for (const entrada of INDICE_DE[valor]) {
        await page.evaluate(() => {
          window.scrollTo(0, 0);
        });
        const indice = await abrirIndice(page);
        await indice.getByRole('link', { name: entrada.titulo, exact: true }).click();
        await expect(page.locator(`#${entrada.destino}`)).toBeFocused();
        await expect(page.locator(`#${entrada.destino}`)).toBeInViewport();
      }
    }
  });

  test('las proyecciones se distinguen de lo observado: rótulos en el gráfico y en la tabla', async ({
    page,
  }) => {
    await page.goto(url(RUTA));
    await esperarPagina(page);
    await abrirPestana(page, 'pensiones');
    const figura = page.locator('figure.grafico', {
      hasText: 'Pensiones contributivas en vigor: total',
    });
    const lienzo = figura.locator('.grafico-lienzo svg[role="img"]');
    await expect(lienzo).toContainText('Proyección →');
    await expect(lienzo).toContainText('Dato observado');
    await expect(figura.locator('.etiquetas-tipo')).toContainText('Proyección');
    await figura.getByRole('button', { name: /^Tabla: / }).click();
    await expect(figura.locator('tbody tr', { hasText: 'Dato observado' }).first()).toBeVisible();
    await expect(figura.locator('tbody tr', { hasText: 'Proyección' }).first()).toBeVisible();
    // Lo posterior al horizonte de la demografía se rotula «ilustrativo».
    await abrirPestana(page, 'poblacion');
    const demografia = page.locator('figure.grafico', {
      hasText: 'Población de mayores: observada',
    });
    await expect(demografia.locator('.grafico-lienzo svg[role="img"]')).toContainText(
      'ilustrativo',
    );
  });

  test('el selector de escenarios demográficos cambia las curvas', async ({ page }) => {
    await page.goto(url(RUTA));
    await esperarPagina(page);
    const grupo = page.getByRole('group', { name: 'Escenario demográfico' });
    await expect(grupo.getByRole('radio')).toHaveCount(6);
    await expect(grupo.getByRole('radio', { name: 'INE (base)' })).toBeChecked();
    const antes = await trazos(page, 'Población de mayores en el escenario');
    await grupo.getByRole('radio', { name: 'sin migración' }).check();
    await expect(
      page.locator('.grafico-titulo', {
        hasText: 'Población de mayores en el escenario «sin migración»',
      }),
    ).toBeVisible();
    const despues = await trazos(page, 'Población de mayores en el escenario');
    expect(despues).not.toBe(antes);
    // Y también cambia la relación de dependencia del escenario.
    await expect(
      page.locator('.grafico-titulo', {
        hasText: 'Relación de dependencia de mayores en el escenario «sin migración»',
      }),
    ).toBeVisible();
  });

  test('los selectores de clase y año de M3 cambian el reparto por edad y sexo', async ({
    page,
  }) => {
    await page.goto(url(RUTA));
    await esperarPagina(page);
    await abrirPestana(page, 'pensiones');
    const titulo = page.locator('.grafico-titulo', {
      hasText: 'Pensiones por grupo de edad y sexo',
    });
    const antes = await trazos(page, 'Pensiones por grupo de edad y sexo');
    await page
      .getByRole('group', { name: 'Clase de pensión' })
      .getByRole('radio', { name: 'Viudedad' })
      .check();
    await expect(titulo).toContainText('viudedad');
    const claseCambiada = await trazos(page, 'Pensiones por grupo de edad y sexo');
    expect(claseCambiada).not.toBe(antes);
    const anio = page.getByRole('combobox', { name: 'Año', exact: true });
    const opciones = await anio.locator('option').allTextContents();
    await anio.selectOption(opciones.at(-1) ?? '');
    await expect(titulo).toContainText(opciones.at(-1) ?? '');
    expect(await trazos(page, 'Pensiones por grupo de edad y sexo')).not.toBe(claseCambiada);
  });

  test('«Cómo funciona el modelo…» se despliega con teclado', async ({ page }) => {
    await page.goto(url(RUTA));
    await esperarPagina(page);
    const plegable = page.locator('details.proy-funciona').first();
    await expect(plegable).not.toHaveAttribute('open', '');
    await plegable.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(plegable).toHaveAttribute('open', '');
    await expect(plegable).toContainText('Qué se puede cambiar en el código');
  });

  test('no desborda horizontalmente y los gráficos caben en la ventana', async ({ page }) => {
    await page.goto(url(RUTA));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    for (const valor of VALORES_PESTANAS) {
      await abrirPestana(page, valor);
      await page.waitForLoadState('networkidle');
      const medidas = await page.evaluate(() => {
        const raiz = document.documentElement;
        const fuera = [...document.querySelectorAll('figure.grafico svg')].filter(
          (s) => s.getBoundingClientRect().right > raiz.clientWidth + 1,
        ).length;
        return { desborda: raiz.scrollWidth > raiz.clientWidth, fuera };
      });
      expect(medidas, valor).toEqual({ desborda: false, fuera: 0 });
    }
  });

  test('los controles táctiles miden al menos 44 px', async ({ page }) => {
    await page.goto(url(RUTA));
    await esperarPagina(page);
    for (const valor of VALORES_PESTANAS) {
      // «Gasto» y «Saldos y Fondo» se cargan al abrirlas: se espera a que esté para medir también sus controles.
      if (valor === 'gasto' || valor === 'saldos') await cargarBloqueFinanciero(page, valor);
      else await abrirPestana(page, valor);
      const medidos = await page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLElement>(
            '.pestana, .pildora-texto, .proy-selector select, details.proy-funciona > summary',
          ),
        ]
          .filter((e) => e.closest('[role="tabpanel"][hidden]') === null)
          .map((e) => ({
            clase: e.className || e.tagName,
            alto: e.getBoundingClientRect().height,
          })),
      );
      expect(medidos.length).toBeGreaterThan(4);
      expect(medidos.filter((e) => e.alto < 43.5)).toEqual([]);
    }
  });

  test('cumple WCAG 2.1 AA (axe) con los plegables y las tablas abiertos y los selectores en uso', async ({
    page,
  }) => {
    // axe recorre una página con muchas tablas abiertas: en un ejecutor lento supera los 30 s por defecto.
    test.setTimeout(120_000);
    await page.goto(url(RUTA));
    await esperarPagina(page);
    await page
      .getByRole('group', { name: 'Escenario demográfico' })
      .getByRole('radio', { name: 'migración -50 %' })
      .check();
    // «Gasto» y «Saldos y Fondo» las recorre `proyecciones-financiero.spec.ts`.
    for (const valor of ['poblacion', 'pensiones', 'cotizantes'] as const) {
      await abrirPestana(page, valor);
      if (valor === 'pensiones')
        await page
          .getByRole('group', { name: 'Clase de pensión' })
          .getByRole('radio', { name: 'Jubilación' })
          .check();
      await abrirDesplegablesYTablas(page);
      const resultado = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        resultado.violations.map(
          (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
        valor,
      ).toEqual([]);
    }
  });
});
