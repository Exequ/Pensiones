/**
 * Fase UX7, parte común de las páginas largas: los enlaces a un apartado llevan a su sitio aunque esté
 * en una pestaña que no se ve, también al recargar; la búsqueda del navegador encuentra lo que hay en
 * ella; y la barra del índice, «Abrir todos» y el final de página funcionan con teclado y en móvil.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  DESTINO_MODALIDADES,
  TITULO_MODALIDADES,
} from '../src/modules/como-se-calcula/anclas-modalidades.ts';
import { ESQUEMAS } from '../src/modules/como-se-calcula/esquemas.ts';
import { RUTAS_NAVEGACION } from '../src/modules/navegacion.ts';
import { finalDePagina } from '../src/modules/relacionadas.ts';
import {
  abrirApartados,
  abrirIndice,
  barraIndice,
  esperarPagina,
  url,
  vigilar,
} from './utilidades.ts';

const CON_PESTANAS = '/como-se-calcula';
const pestana = (page: Page, nombre: string) => page.getByRole('tab', { name: nombre });

async function abrir(page: Page, ruta: string): Promise<void> {
  await page.goto(url(ruta));
  await esperarPagina(page);
  await page.waitForLoadState('networkidle');
}

test.describe('pestañas', () => {
  test('el navegador de las pruebas busca en lo oculto: solo se ve el panel elegido', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrir(page, CON_PESTANAS);
    for (const e of ESQUEMAS) {
      await pestana(page, e.titulo).click();
      await expect(page.locator('[role="tabpanel"]:not([hidden])')).toHaveCount(1);
      await expect(
        page.getByRole('heading', { level: 2, name: e.titulo, exact: true }),
      ).toBeVisible();
    }
    expect(registro.errores, 'errores de consola').toEqual([]);
  });

  test('la pestaña queda en la dirección y se conserva al recargar', async ({ page }) => {
    await abrir(page, CON_PESTANAS);
    await pestana(page, 'Viudedad').click();
    await expect(page).toHaveURL(/#\/como-se-calcula\?pestana=viudedad$/);
    await page.reload();
    await esperarPagina(page);
    await expect(pestana(page, 'Viudedad')).toHaveAttribute('aria-selected', 'true');
    await pestana(page, 'Jubilación').click();
    await expect(page).toHaveURL(/#\/como-se-calcula$/);
  });

  test('con el teclado: flechas, y del grupo de pestañas se sigue al resto de la página', async ({
    page,
  }) => {
    await abrir(page, CON_PESTANAS);
    await pestana(page, 'Jubilación').focus();
    await page.keyboard.press('ArrowRight');
    await expect(pestana(page, 'Incapacidad permanente')).toBeFocused();
    await expect(page.locator('#como-incapacidad-titulo')).toBeVisible();
    await page.keyboard.press('End');
    await expect(pestana(page, 'Orfandad')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('tab').and(page.locator(':focus'))).toHaveCount(0);
  });

  test('un enlace a un apartado de otra pestaña la abre, desde la misma página', async ({
    page,
  }) => {
    await abrir(page, `${CON_PESTANAS}?pestana=orfandad`);
    await page.locator('#como-orfandad-ejemplos').scrollIntoViewIfNeeded();
    const barra = barraIndice(page);
    await barra.getByRole('button', { name: 'Índice', exact: true }).click();
    await barra.getByRole('link', { name: TITULO_MODALIDADES }).click();
    await expect(pestana(page, 'Jubilación')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator(`#${DESTINO_MODALIDADES}`)).toBeFocused();
    await expect(page.locator(`#${DESTINO_MODALIDADES}`)).toBeInViewport();
  });

  test('lo que encuentra la búsqueda del navegador abre su pestaña', async ({ page }) => {
    await abrir(page, CON_PESTANAS);
    const oculto = page.locator('#como-panel-viudedad');
    await expect(oculto).toHaveAttribute('hidden', 'until-found');
    // Un fragmento de texto en la dirección usa la misma búsqueda; aquí se lanza su evento.
    await oculto.evaluate((p) => {
      p.dispatchEvent(new Event('beforematch', { bubbles: true }));
    });
    await expect(pestana(page, 'Viudedad')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#como-viudedad-titulo')).toBeVisible();
  });

  test('axe sin infracciones con la lista del índice abierta', async ({ page }) => {
    await abrir(page, `${CON_PESTANAS}?pestana=incapacidad`);
    await page.locator('#como-incapacidad-parametros').scrollIntoViewIfNeeded();
    await barraIndice(page).getByRole('button', { name: 'Índice', exact: true }).click();
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

test.describe('desplegables y final de página', () => {
  test('«Abrir todos» abre los de todas las pestañas y «Cerrar todos» los cierra', async ({
    page,
  }) => {
    await abrir(page, CON_PESTANAS);
    const abiertos = () =>
      page.evaluate(() => {
        const todos = [...document.querySelectorAll<HTMLDetailsElement>('main details')];
        return [todos.filter((d) => d.open).length, todos.length];
      });
    await page.getByRole('button', { name: 'Abrir todos los desplegables' }).click();
    const [n, total] = await abiertos();
    expect(total).toBeGreaterThan(0);
    expect(n).toBe(total);
    await page.getByRole('button', { name: 'Cerrar todos los desplegables' }).click();
    expect((await abiertos())[0]).toBe(0);
  });

  test('cada página del menú acaba con su anterior, su siguiente y tres relacionadas', async ({
    page,
  }) => {
    for (const { ruta } of RUTAS_NAVEGACION) {
      const final = finalDePagina(ruta)!;
      await page.goto(url(ruta));
      await esperarPagina(page);
      const enlaces = page.getByRole('navigation', { name: 'Seguir leyendo' }).getByRole('link');
      const esperados = [final.anterior, final.siguiente, ...final.relacionadas].flatMap((e) =>
        e === undefined ? [] : [`#${e.ruta}`],
      );
      await expect(enlaces).toHaveCount(esperados.length);
      expect(await enlaces.evaluateAll((n) => n.map((a) => a.getAttribute('href')))).toEqual(
        esperados,
      );
    }
  });

  test('la barra del índice no tapa lo que recibe el foco', async ({ page }) => {
    // Sin desplazamiento suave, para medir donde queda y no a mitad de camino.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(page, '/hucha');
    await abrirApartados(page);
    await page.locator('#prestamos').scrollIntoViewIfNeeded();
    const tapados = await page.evaluate(async () => {
      const barra = document.querySelector('.indice-barra')!;
      const malos: string[] = [];
      const lista = [...document.querySelectorAll<HTMLElement>('main summary, main button')].filter(
        (e) => !barra.contains(e) && e.getClientRects().length > 0,
      );
      for (const e of lista) {
        e.focus();
        await new Promise((r) => requestAnimationFrame(r));
        const a = e.getBoundingClientRect();
        const b = barra.getBoundingClientRect();
        if (b.height > 0 && a.bottom > b.top + 1 && a.top < b.bottom - 1)
          malos.push(e.textContent.trim());
      }
      return malos;
    });
    expect(tapados).toEqual([]);
  });
});

test('el destino de un enlace sigue a la vista si lo que tiene encima crece después', async ({
  page,
}) => {
  await abrir(page, '/metodologia');
  const enlaces = (await abrirIndice(page)).getByRole('link');
  // Sin el anclaje del navegador, para que el resultado no dependa de él.
  await page.addStyleTag({ content: 'html { overflow-anchor: none; }' });
  const crecer = () =>
    page.evaluate(() => {
      const bloque = document.createElement('div');
      bloque.style.height = '1500px';
      document.querySelector('main')?.prepend(bloque);
    });
  await page.evaluate(() => {
    window.addEventListener('scrollend', () => (document.body.dataset['quieta'] = 'si'));
  });
  const texto = (await enlaces.nth(1).textContent()) ?? '';
  await enlaces.nth(1).click();
  await expect(page.locator('body')).toHaveAttribute('data-quieta', 'si');
  const titulo = page.getByRole('heading', { level: 2, name: texto, exact: true });
  await crecer();
  await expect(titulo).toBeInViewport();
  // Cuando el lector se mueve, la página ya no se recoloca.
  await page.mouse.wheel(0, 10);
  await page.evaluate(() => new Promise((listo) => setTimeout(listo, 300)));
  await crecer();
  await expect(titulo).not.toBeInViewport();
});
