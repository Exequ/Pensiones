import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { APARTADOS, PARTES, PARTES_FINANCIERO } from '../src/modules/proyecciones/apartados.ts';
import {
  abrirPlegables,
  comprobarFuente,
  comprobarFilaDeBotones,
  esperarPagina,
  url,
  vigilar,
  cargarBloqueFinanciero,
  abrirIndice,
  barraIndice,
  abrirDesplegablesYTablas,
} from './utilidades.ts';

type Parte = 'gasto' | 'saldos';
const ENCABEZADO: Readonly<Record<Parte, RegExp>> = {
  gasto: /^Gasto$/,
  saldos: /^Saldos y Fondo$/,
};
const RUTA: Readonly<Record<Parte, string>> = {
  gasto: '/proyecciones?pestana=gasto',
  saldos: '/proyecciones?pestana=saldos',
};
/** Gráficos de cada pestaña. */
const FIGURAS: Readonly<Record<Parte, number>> = { gasto: 3, saldos: 5 };

/** Cadena `d` del trazado de las líneas del gráfico cuyo título contiene el texto (cambia con los datos). */
async function trazos(page: Page, parte: string): Promise<string> {
  const figura = page.locator('figure.grafico', { hasText: parte }).first();
  return figura
    .locator('.grafico-lienzo svg[role="img"]')
    .locator('path, rect')
    .evaluateAll((nodos) =>
      nodos.map((n) => n.getAttribute('d') ?? n.getAttribute('width') ?? '').join('|'),
    );
}

async function abrirBloque(page: Page, parte: Parte = 'gasto'): Promise<void> {
  await page.goto(url(RUTA[parte]));
  await esperarPagina(page);
  await page.getByRole('heading', { name: ENCABEZADO[parte] }).waitFor();
  await cargarBloqueFinanciero(page, parte);
}

const bloque = (page: Page, parte: Parte = 'gasto') =>
  page.locator('section', { has: page.getByRole('heading', { name: ENCABEZADO[parte] }) });

test.describe('pestañas «Gasto» y «Saldos y Fondo» (M4) de «Proyecciones»', () => {
  for (const parte of ['gasto', 'saldos'] as const) {
    test(`«${parte}» aparece con sus gráficos, tablas, fuentes y notas, sin errores de consola ni peticiones externas`, async ({
      page,
    }) => {
      const registro = vigilar(page);
      await abrirBloque(page, parte);
      await page.waitForLoadState('networkidle');
      const seccion = bloque(page, parte);
      const figuras = seccion.locator('figure.grafico');
      await expect(figuras).toHaveCount(FIGURAS[parte]);
      for (const figura of await figuras.all()) {
        await expect(figura.locator('figcaption')).not.toBeEmpty();
        await expect(figura.locator('svg[role="img"]')).toHaveCount(1);
        await comprobarFilaDeBotones(figura);
        await comprobarFuente(figura);
        await expect(figura.locator('.etiquetas-tipo')).toContainText('Proyección');
        await expect(figura.locator('.grafico-nota')).toContainText(
          'no es un dato observado ni una previsión',
        );
      }
      // El modelo es el mismo: se explica una vez, en «Gasto».
      await expect(seccion.locator('details.proy-funciona')).toHaveCount(parte === 'gasto' ? 1 : 0);
      await expect(seccion).toContainText('Cambio de definición del PIB');
      if (parte === 'gasto') await expect(seccion).toContainText('no verificadas');
      await expect(seccion.locator('.grafico-lienzo svg[role="img"]').first()).toContainText(
        'Proyección',
      );
      expect(registro.errores, 'errores de consola').toEqual([]);
      expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
    });
  }

  test('se carga en un trozo aparte, solo al visitar «Proyecciones»', async ({ page }) => {
    const trozos: string[] = [];
    page.on('request', (peticion) => {
      if (/\/assets\/Financiero-[^/]+\.js$/.test(peticion.url())) trozos.push(peticion.url());
    });
    await page.goto(url('/hucha'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    expect(trozos, 'el trozo del bloque no debe cargarse en otras páginas').toEqual([]);
    await page.goto(url('/proyecciones'));
    await esperarPagina(page);
    await page.waitForLoadState('networkidle');
    // Fase UX8d: al abrir la página se ve otra pestaña y el bloque no se descarga; sus encabezados ya
    // están.
    for (const p of [APARTADOS.financiero, APARTADOS.saldos, ...Object.values(PARTES_FINANCIERO)])
      await expect(page.locator(`#${p.destino}`)).toHaveText(p.titulo);
    expect(trozos, 'el trozo del bloque no se descarga al abrir la página').toEqual([]);
    // Al recorrer la pestaña que se lee llega también lo de esta, sin abrirla: así lo encuentra la
    // búsqueda del navegador.
    await page.evaluate(() => {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
    });
    await expect(page.getByText('Cargando el bloque financiero…')).toHaveCount(0);
    await expect(page.getByRole('tab', { name: ENCABEZADO.gasto })).toHaveAttribute(
      'aria-selected',
      'false',
    );
    expect(trozos.length).toBeGreaterThan(0);
  });

  test('desde otra pestaña, el índice abre la suya, carga el bloque y deja el foco en su encabezado', async ({
    page,
  }) => {
    await page.goto(url('/proyecciones'));
    await esperarPagina(page);
    await page.locator(`#${PARTES.escenarios.destino}`).scrollIntoViewIfNeeded();
    const barra = barraIndice(page);
    await barra.getByRole('button', { name: 'Índice', exact: true }).click();
    await barra.getByRole('link', { name: ENCABEZADO.gasto }).click();
    await expect(page.getByRole('tab', { name: ENCABEZADO.gasto })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const titulo = page.getByRole('heading', { name: ENCABEZADO.gasto });
    await expect(page.getByText('Cargando el bloque financiero…')).toHaveCount(0, {
      timeout: 30_000,
    });
    await expect(bloque(page).locator('figure.grafico').first()).toBeAttached();
    await expect(titulo).toBeFocused();
    await expect(titulo).toBeInViewport();
  });

  test('un apartado pedido antes de que llegue el bloque se queda con el foco y a la vista', async ({
    page,
  }) => {
    // El trozo del bloque espera a que se haya pulsado el índice.
    let soltar = () => {};
    const pulsado = new Promise<void>((listo) => {
      soltar = listo;
    });
    await page.route(/\/assets\/Financiero-[^/]+\.js$/, async (peticion) => {
      await pulsado;
      await peticion.continue();
    });
    await page.goto(url(RUTA.saldos));
    await esperarPagina(page);
    await expect(bloque(page, 'saldos').getByText('Cargando el bloque financiero…')).toBeVisible();
    const indice = await abrirIndice(page);
    await indice.getByRole('link', { name: PARTES_FINANCIERO.saldos.titulo }).click();
    const titulo = page.locator(`#${PARTES_FINANCIERO.saldos.destino}`);
    await expect(titulo).toBeFocused();
    soltar();
    await expect(page.getByText('Cargando el bloque financiero…')).toHaveCount(0);
    await expect(bloque(page, 'saldos').locator('figure.grafico').first()).toBeAttached();
    await expect(titulo).toBeFocused();
    await expect(titulo).toBeInViewport();
  });

  test('el escenario elegido en una pestaña se mantiene en la otra', async ({ page }) => {
    await abrirBloque(page);
    await bloque(page).getByRole('radio', { name: 'salarios 2 %, IPC 2 %' }).check();
    await page.getByRole('tab', { name: ENCABEZADO.saldos }).click();
    const saldos = bloque(page, 'saldos');
    await expect(saldos.getByRole('radio', { name: 'salarios 2 %, IPC 2 %' })).toBeChecked();
    await expect(saldos.locator('figure.grafico').first()).toContainText('escenario salarios 2 %');
  });

  test('el selector de unidad del gasto cambia las curvas y señala el cambio de PIB', async ({
    page,
  }) => {
    await abrirBloque(page);
    const grupo = page.getByRole('group', { name: 'Unidad', exact: true });
    // Fase UX7: se ve primero el porcentaje del PIB.
    await expect(grupo.getByRole('radio', { name: 'Porcentaje del PIB' })).toBeChecked();
    await grupo.getByRole('radio', { name: 'Euros corrientes' }).check();
    const antes = await trazos(page, 'Gasto en pensiones contributivas: euros corrientes');
    await grupo.getByRole('radio', { name: 'Porcentaje del PIB' }).check();
    const figura = page.locator('figure.grafico', {
      hasText: 'Gasto en pensiones contributivas: porcentaje del PIB',
    });
    await expect(figura).toBeVisible();
    expect(await trazos(page, 'Gasto en pensiones contributivas: porcentaje del PIB')).not.toBe(
      antes,
    );
    await expect(figura.locator('.grafico-lienzo svg[role="img"]')).toContainText(
      'Proyección (otro PIB) →',
    );
    await figura.getByRole('button', { name: /^Tabla: / }).click();
    await expect(figura.locator('thead')).toContainText('PIB utilizado');
    await expect(figura.locator('tbody')).toContainText('PIB corriente del INE');
    await expect(figura.locator('tbody')).toContainText('PIB aproximado');
  });

  test('el selector de euros constantes cambia la pensión media', async ({ page }) => {
    await abrirBloque(page);
    // Fase UX7: se ven primero los euros constantes.
    const grupo = page.getByRole('group', { name: 'Tipo de euros' });
    await expect(grupo.getByRole('radio', { name: 'Euros constantes' })).toBeChecked();
    await grupo.getByRole('radio', { name: 'Euros corrientes' }).check();
    const antes = await trazos(page, 'Pensión media mensual: euros corrientes');
    await grupo.getByRole('radio', { name: 'Euros constantes' }).check();
    const figura = page.locator('figure.grafico', {
      hasText: 'Pensión media mensual: euros constantes de',
    });
    await expect(figura).toBeVisible();
    await expect(figura.locator('.grafico-descripcion')).toContainText(
      'IPC supuesto del escenario',
    );
    expect(await trazos(page, 'Pensión media mensual: euros constantes de')).not.toBe(antes);
  });

  test('el selector de unidad de los saldos cambia las curvas y añade el balance del Ageing Report', async ({
    page,
  }) => {
    await abrirBloque(page, 'saldos');
    // Fase UX7: se ve primero el porcentaje del PIB.
    const grupo = page.getByRole('group', { name: 'Unidad de los saldos' });
    await expect(grupo.getByRole('radio', { name: 'Porcentaje del PIB' })).toBeChecked();
    await grupo.getByRole('radio', { name: 'Euros corrientes' }).check();
    const antes = await trazos(page, 'Saldos del sistema: euros corrientes');
    await grupo.getByRole('radio', { name: 'Porcentaje del PIB' }).check();
    const figura = page.locator('figure.grafico', {
      hasText: 'Saldos del sistema: porcentaje del PIB',
    });
    await expect(figura).toBeVisible();
    await expect(figura.locator('.grafico-lienzo svg[role="img"]')).toContainText('Ageing Report');
    expect(await trazos(page, 'Saldos del sistema: porcentaje del PIB')).not.toBe(antes);
    await expect(bloque(page, 'saldos').getByText('Cambio de definición del PIB')).toHaveCount(1);
  });

  test('el contraste con el Ageing Report parte de cien y los candidatos figuran como no verificados', async ({
    page,
  }) => {
    await abrirBloque(page);
    const figura = page.locator('figure.grafico', { hasText: 'Gasto en pensiones sobre el PIB' });
    await figura.getByRole('button', { name: /^Tabla: / }).click();
    const primera = figura.locator('tbody tr').first();
    await expect(primera.locator('td').nth(1)).toHaveText('100,0');
    await expect(primera.locator('td').nth(2)).toHaveText('100,0');
    await expect(bloque(page)).toContainText('candidatos no verificados');
    await expect(bloque(page)).toContainText('no demuestra que sean su causa');
  });

  test('«Cómo funciona el modelo…» se despliega con teclado', async ({ page }) => {
    await abrirBloque(page);
    const plegable = bloque(page).locator('details.proy-funciona');
    await expect(plegable).not.toHaveAttribute('open', '');
    await plegable.locator('summary').first().focus();
    await page.keyboard.press('Enter');
    await expect(plegable).toHaveAttribute('open', '');
    await expect(plegable).toContainText('Qué se puede cambiar en el código');
    await expect(plegable).toContainText('Comprobaciones y pendientes');
  });

  for (const origen of [
    { ruta: '/hucha', nombre: 'Hucha' },
    { ruta: '/financiacion-y-deficit', nombre: 'Financiación y déficit' },
  ]) {
    test(`el enlace desde «${origen.nombre}» lleva a la pestaña «Saldos y Fondo»`, async ({
      page,
    }) => {
      await page.goto(url(origen.ruta));
      await esperarPagina(page);
      // En «Hucha», el enlace está en un apartado plegado (fase UX10).
      await abrirPlegables(page);
      const enlace = page.locator('main').getByRole('link', { name: '«Proyecciones»' }).last();
      await enlace.scrollIntoViewIfNeeded();
      await enlace.click();
      await expect(page).toHaveURL(/#\/proyecciones\?pestana=saldos$/);
      const titulo = page.getByRole('heading', { name: ENCABEZADO.saldos });
      await expect(titulo).toBeVisible();
      await expect(titulo).toBeInViewport();
      // Fase R17b: el foco sigue al enlace (teclado y lectores de pantalla).
      await expect(titulo).toBeFocused();
    });
  }

  test('desde el bloque se enlaza a «Hucha» y a «Financiación y déficit»', async ({ page }) => {
    await abrirBloque(page, 'saldos');
    // Fase RT: la frase que remite a «Hucha» está plegada.
    await abrirPlegables(page);
    const seccion = bloque(page, 'saldos');
    await expect(seccion.getByRole('link', { name: '«Hucha»' })).toHaveAttribute(
      'href',
      /#\/hucha$/,
    );
    await expect(seccion.getByRole('link', { name: '«Financiación y déficit»' })).toHaveAttribute(
      'href',
      /#\/financiacion-y-deficit$/,
    );
  });

  for (const parte of ['gasto', 'saldos'] as const) {
    test(`«${parte}»: no desborda horizontalmente y los gráficos y tablas del bloque caben en la ventana`, async ({
      page,
    }) => {
      await abrirBloque(page, parte);
      await page.waitForLoadState('networkidle');
      await abrirDesplegablesYTablas(page);
      const medidas = await page.evaluate(() => {
        const raiz = document.documentElement;
        const fuera = [...document.querySelectorAll('figure.grafico svg')].filter(
          (s) => s.getBoundingClientRect().right > raiz.clientWidth + 1,
        ).length;
        return { desborda: raiz.scrollWidth > raiz.clientWidth, fuera };
      });
      expect(medidas).toEqual({ desborda: false, fuera: 0 });
    });

    test(`«${parte}»: los controles del bloque miden al menos 44 px`, async ({ page }) => {
      await abrirBloque(page, parte);
      const pequenos = await bloque(page, parte)
        .locator('.pildora-texto, details > summary')
        .evaluateAll((nodos) =>
          nodos
            .map((e) => ({
              clase: e.getAttribute('class') ?? e.tagName,
              alto: e.getBoundingClientRect().height,
            }))
            .filter((e) => e.alto < 43.5),
        );
      expect(pequenos).toEqual([]);
    });

    test(`«${parte}»: cumple WCAG 2.1 AA (axe) con los plegables abiertos y los selectores en uso`, async ({
      page,
    }) => {
      // axe recorre una página con muchas tablas abiertas: en un ejecutor lento supera los 30 s por defecto.
      test.setTimeout(120_000);
      await abrirBloque(page, parte);
      if (parte === 'gasto') {
        await page
          .getByRole('group', { name: 'Unidad', exact: true })
          .getByRole('radio', { name: 'Porcentaje del PIB' })
          .check();
        await page
          .getByRole('group', { name: 'Tipo de euros' })
          .getByRole('radio', { name: 'Euros constantes' })
          .check();
      } else
        await page
          .getByRole('group', { name: 'Unidad de los saldos' })
          .getByRole('radio', { name: 'Porcentaje del PIB' })
          .check();
      await abrirDesplegablesYTablas(page);
      const resultado = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        resultado.violations.map(
          (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
      ).toEqual([]);
    });
  }
});
