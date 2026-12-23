import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { calcularRecuentos } from '../src/engine/metodologia.ts';
import { APARTADOS_INDICE, PESTANAS, apartadosDe } from '../src/modules/metodologia/apartados.ts';
import { leerEntradasMetodologia } from '../scripts/lib/entradas-metodologia.ts';
import { abrirIndice, abrirPlegables, esperarPagina, url, vigilar } from './utilidades.ts';

/**
 * Fase «Metodología»: la página carga sin errores, se recorre con el teclado, no desborda en móvil
 * con las tablas abiertas y cumple axe (WCAG AA). Los recuentos se leen de los ficheros del
 * repositorio con la misma función que la página; no se escriben cifras aquí.
 */

const RUTA = '/metodologia';
const recuentos = calcularRecuentos(
  leerEntradasMetodologia(path.resolve(import.meta.dirname, '..')),
);

async function abrirPagina(page: Page): Promise<void> {
  await page.goto(url(RUTA));
  await esperarPagina(page);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('section.met-seccion')).toHaveCount(APARTADOS_INDICE.length);
}

/** Elige una pestaña y espera a que su panel se vea (React quita `hidden` después del clic). */
async function abrirPestana(page: Page, etiqueta: string): Promise<void> {
  const valor = PESTANAS.find((p) => p.etiqueta === etiqueta)?.valor ?? '';
  await page.getByRole('tab', { name: etiqueta }).click();
  await expect(page.locator(`#met-panel-${valor}`)).not.toHaveAttribute('hidden', /.*/);
}

const pestanaDe = (id: string): string => {
  const nivel = APARTADOS_INDICE.find((a) => a.id === id)?.nivel;
  return PESTANAS.find((p) => p.valor === nivel)?.etiqueta ?? '';
};

async function axe(page: Page, incluir?: string): Promise<string[]> {
  let constructor = new AxeBuilder({ page }).withTags([
    'wcag2a',
    'wcag2aa',
    'wcag21a',
    'wcag21aa',
    'wcag22aa',
  ]);
  if (incluir !== undefined) constructor = constructor.include(incluir);
  // Lo que está en la pestaña cerrada no se ve ni se puede medir: cada pestaña se revisa abierta.
  constructor = constructor.exclude('.pestana-panel[hidden]');
  const resultado = await constructor.analyze();
  return resultado.violations.map(
    (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

test.describe('página «Metodología»', () => {
  test('carga sin errores de consola ni peticiones externas, con los apartados en orden y sin marcador de construcción', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirPagina(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Metodología' })).toBeVisible();
    const ids = await page.locator('section.met-seccion').evaluateAll((n) => n.map((e) => e.id));
    expect(ids).toEqual(APARTADOS_INDICE.map((e) => e.id));
    await expect(page.getByText('En construcción')).toHaveCount(0);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('el índice se recorre con el teclado y mueve el foco al encabezado del apartado', async ({
    page,
  }) => {
    await abrirPagina(page);
    // En móvil, la barra ofrece además los de la otra pestaña, en su propia lista.
    const enlaces = (await abrirIndice(page)).locator('ol').getByRole('link');
    const basicos = apartadosDe('basico');
    await expect(enlaces).toHaveCount(basicos.length);
    await enlaces.first().focus();
    await expect(enlaces.first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(enlaces.nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator(`#${basicos[1]?.id ?? ''}-titulo`)).toBeFocused();
    await expect(page).toHaveURL(/#\/metodologia$/);
  });

  test('las dos pestañas muestran cada una sus apartados y la elegida queda en la dirección', async ({
    page,
  }) => {
    await abrirPagina(page);
    for (const p of PESTANAS) {
      await abrirPestana(page, p.etiqueta);
      for (const a of apartadosDe(p.valor))
        await expect(page.locator(`#${a.id}-titulo`)).toBeVisible();
    }
    await expect(page).toHaveURL(/#\/metodologia\?pestana=especialistas$/);
    await page.reload();
    await esperarPagina(page);
    await expect(page.getByRole('tab', { name: 'Para especialistas' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('cada apartado, salvo el de límites, termina con los ficheros donde consta lo que afirma', async ({
    page,
  }) => {
    await abrirPagina(page);
    for (const e of APARTADOS_INDICE) {
      await abrirPestana(page, pestanaDe(e.id));
      const seccion = page.locator(`#${e.id}`);
      if (e.id === 'met-limites') {
        await expect(seccion.locator('li a').first()).toBeVisible();
        continue;
      }
      await expect(seccion.getByRole('heading', { level: 3, name: 'Dónde consta' })).toBeVisible();
      await expect(seccion.locator('.met-respaldo a').first()).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/Exequ\/Pensiones\/blob\/main\//,
      );
    }
  });

  test('todos los modelos y todas las afirmaciones pendientes están a la vista', async ({
    page,
  }) => {
    await abrirPagina(page);
    await abrirPestana(page, 'Para especialistas');
    // Fase RV3: sin tabla de lecturas ni estados.
    await expect(page.locator('caption', { hasText: 'Lecturas abiertas del motor' })).toHaveCount(
      0,
    );
    await expect(page.locator('article.met-modelo')).toHaveCount(recuentos.modelos.length);
    const fichas = page.locator('li.met-ficha');
    await expect(fichas).toHaveCount(recuentos.afirmaciones.revision.pendiente);
    for (const ficha of await fichas.all()) {
      await expect(ficha.getByRole('heading', { level: 4 })).toBeVisible();
      await expect(ficha.getByText(/^Pendiente de revisión · /)).toBeVisible();
    }
    // Hipótesis, fiabilidad y límites de cada modelo van en su desplegable (fase RT).
    await abrirPlegables(page);
    for (const m of await page.locator('article.met-modelo').all()) {
      await expect(m.getByRole('heading', { level: 4, name: 'Fiabilidad indicada' })).toBeVisible();
      await expect(m.getByRole('heading', { level: 4, name: 'Límites' })).toBeVisible();
    }
  });

  test('el enlace a «Cómo se calcula» lleva a esa página', async ({ page }) => {
    await abrirPagina(page);
    await abrirPestana(page, 'Para especialistas');
    await page.locator('#met-confianza').getByRole('link', { name: 'Cómo se calcula' }).click();
    await expect(page).toHaveURL(/#\/como-se-calcula$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Cómo se calcula' })).toBeVisible();
  });

  test('las tablas anchas se desplazan dentro de su región y se alcanzan con el teclado', async ({
    page,
  }) => {
    await abrirPagina(page);
    expect(await page.locator('.tabla-datos-desplazable').count()).toBeGreaterThanOrEqual(9);
    for (const p of PESTANAS) {
      await abrirPestana(page, p.etiqueta);
      await abrirPlegables(page);
      const regiones = page.locator(`#met-panel-${p.valor} .tabla-datos-desplazable`);
      // Fase R17b: toda tabla más ancha que su sitio es una región con nombre y foco por teclado; las
      // que caben no lo son.
      await expect
        .poll(() =>
          regiones.evaluateAll((els) =>
            els.every(
              (el) =>
                el.scrollWidth > el.clientWidth + 1 ===
                (el.getAttribute('role') === 'region' && el.getAttribute('tabindex') === '0'),
            ),
          ),
        )
        .toBe(true);
      const anchas = page.locator(`#met-panel-${p.valor} .tabla-datos-desplazable[role="region"]`);
      if ((await anchas.count()) > 0) {
        await anchas.first().focus();
        await expect(anchas.first()).toBeFocused();
      }
    }
  });

  for (const p of PESTANAS) {
    test(`axe de la página con «${p.etiqueta}», sin infracciones de WCAG AA`, async ({ page }) => {
      await abrirPagina(page);
      await abrirPestana(page, p.etiqueta);
      expect(await axe(page)).toEqual([]);
    });
  }

  for (const e of APARTADOS_INDICE) {
    test(`axe del apartado «${e.id}»`, async ({ page }) => {
      await abrirPagina(page);
      await abrirPestana(page, pestanaDe(e.id));
      expect(await axe(page, `#${e.id}`)).toEqual([]);
    });
  }

  test('no desborda (en móvil y en escritorio) con todas las tablas a la vista', async ({
    page,
  }) => {
    await abrirPagina(page);
    for (const p of PESTANAS) {
      await abrirPestana(page, p.etiqueta);
      await abrirPlegables(page);
      const desborda = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(desborda, p.etiqueta).toBe(false);
      const anchos = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            'section.met-seccion, article.met-modelo, li.met-ficha, .indice-pagina',
          ),
        ].map((s) => ({ id: s.id || s.className, desborda: s.scrollWidth > s.clientWidth })),
      );
      expect(anchos.filter((a) => a.desborda)).toEqual([]);
    }
  });
});
