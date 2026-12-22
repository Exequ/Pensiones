/**
 * Fase UX6: «Calcula tu pensión» con los datos en una frase, ejemplos, línea de vida, requisitos en barras,
 * resultado siempre a la vista (barra fija en el móvil) y botón de compartir.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { copiarEnlace, esperarPagina, url, vigilar } from './utilidades.ts';

const CASO = 'v=1&nac=1961-11&jub=2026-11&sex=h&car=s&ini=1986-11&base=2500';
const PENSION = '2.721,39 €';

const resumen = (page: Page) => page.getByRole('complementary', { name: 'Resumen del resultado' });
const cifra = (page: Page) => page.locator('.tp-vista-cifra strong');
const abrir = async (page: Page, busqueda = ''): Promise<void> => {
  await page.goto(url(`/tu-pension${busqueda}`));
  await esperarPagina(page);
};
const axe = async (page: Page): Promise<string[]> => {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
};

test.describe('Fase UX6: la frase', () => {
  test('se completa solo con el teclado, en el orden en que se lee, y calcula sin pulsar nada', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrir(page);
    await page.getByLabel('Mes de nacimiento').focus();
    // Cada paso: nombre accesible del control que tiene el foco y lo que se escribe en él.
    const pasos: readonly (readonly [string, string])[] = [
      ['Mes de nacimiento', 'nov'],
      ['Año de nacimiento', '1961'],
      ['Sexo', 'hombre'],
      ['Mes de inicio de la cotización', 'nov'],
      ['Año de inicio de la cotización', '1986'],
      ['Régimen', ''],
      ['Base mensual de cotización (euros)', '2500'],
      ['Mes de jubilación', 'nov'],
      ['Año de jubilación', '2026'],
      ['Modalidad', ''],
    ];
    for (const [nombre, tecleo] of pasos) {
      await expect(page.getByLabel(nombre, { exact: true })).toBeFocused();
      // Al llegar con el tabulador a un campo de texto, su contenido queda seleccionado.
      if (tecleo !== '') await page.keyboard.type(tecleo);
      await page.keyboard.press('Tab');
    }
    await expect(cifra(page)).toHaveText(PENSION);
    await expect(page.locator('.tp-cifra-principal dd')).toHaveText(PENSION);
    await expect(
      page.getByRole('status').filter({ hasText: `Resultado actualizado: ${PENSION}` }),
    ).toHaveCount(1);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones externas').toEqual([]);
  });

  test('un lector de pantalla lee la frase entera, con el nombre y el valor de cada control', async ({
    page,
  }) => {
    await abrir(page, `?${CASO}`);
    const arbol = await page.locator('.frase-interactiva').ariaSnapshot();
    for (const trozo of [
      'Nací en',
      'combobox "Mes de nacimiento"',
      'textbox "Año de nacimiento"',
      'combobox "Sexo"',
      'Empecé a cotizar en',
      'textbox "Base mensual de cotización (euros)"',
      'Me jubilo en',
      'combobox "Modalidad"',
    ])
      expect(arbol).toContain(trozo);
    // «Ver como formulario» y vuelta: el foco no se pierde.
    await page.getByRole('button', { name: 'Ver como formulario' }).press('Enter');
    await expect(page.getByRole('button', { name: 'Ver como frase' })).toBeFocused();
    await expect(page.getByRole('radio', { name: 'Hombre' })).toBeChecked();
    await expect(cifra(page)).toHaveText(PENSION);
  });

  test('un ejemplo rellena los datos y dibuja la línea de vida', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('.tp-linea-vida')).toHaveCount(0);
    await page.getByRole('button', { name: /Jubilación anticipada voluntaria/ }).click();
    await expect(cifra(page)).toHaveText('2.730,29 €');
    await expect(page.getByLabel('Edad de jubilación: años cumplidos')).toHaveValue('64');
    const linea = page.locator('.tp-linea-vida');
    await expect(linea).toContainText('Cotizas 42 años');
    // Los rótulos no se salen del dibujo.
    const fuera = await linea.locator('svg').evaluate((svg) => {
      const caja = svg.getBoundingClientRect();
      return [...svg.querySelectorAll('text')]
        .map((t) => t.getBoundingClientRect())
        .filter((c) => c.left < caja.left - 1 || c.right > caja.right + 1 || c.bottom > caja.bottom)
        .length;
    });
    expect(fuera).toBe(0);
  });

  test('los requisitos llevan barra y marca, con las cifras en texto', async ({ page }) => {
    await abrir(page, `?${CASO}`);
    const requisitos = page.locator('.tp-requisito');
    await expect(requisitos).toHaveCount(3);
    await expect(page.locator('.tp-requisito-barra')).toHaveCount(3);
    await expect(requisitos.first()).toContainText('Se cumple');
    await expect(requisitos.first()).toContainText('Acreditado');
    await expect(requisitos.first()).toContainText('Exigido');
  });
});

test.describe('Fase UX6: el resultado, siempre a la vista', () => {
  test('sigue en pantalla al recorrer los datos y cambia al tocarlos', async ({ page }) => {
    await abrir(page, `?${CASO}`);
    for (const control of ['Año de nacimiento', 'Base mensual de cotización (euros)']) {
      await page.getByLabel(control).scrollIntoViewIfNeeded();
      await expect(cifra(page)).toBeInViewport();
    }
    await page.getByLabel('Base mensual de cotización (euros)').fill('2000');
    await expect(cifra(page)).not.toHaveText(PENSION);
    await expect(cifra(page)).toBeInViewport();
    await page.getByRole('button', { name: 'Ver el resultado completo' }).click();
    await expect(page.locator('.tp-resultado > h2')).toBeFocused();
    await expect(page.locator('.tp-resultado > h2')).toBeInViewport();
  });

  test('en el móvil es una barra pegada abajo que no tapa el control con el foco ni el resultado', async ({
    page,
  }) => {
    // Sin desplazamiento suave: la posición se mide justo después de mover el foco.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, `?${CASO}`);
    await page.getByLabel('Mes de nacimiento').scrollIntoViewIfNeeded();
    const barra = (await resumen(page).boundingBox())!;
    expect(Math.round(barra.y + barra.height)).toBe(844);
    expect(barra.height).toBeLessThan(110);
    expect(barra.width).toBe(390);
    // Con el tabulador, ningún control queda debajo de la barra.
    await page.getByLabel('Mes de nacimiento').focus();
    for (let i = 0; i < 16; i++) {
      const tapado = await page.evaluate(() => {
        const foco = document.activeElement!;
        const vista = document.querySelector('.tp-vista')!;
        if (vista.contains(foco)) return false;
        return foco.getBoundingClientRect().bottom > vista.getBoundingClientRect().top + 1;
      });
      expect(
        tapado,
        `control ${String(i)}: ${await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80) ?? '')}`,
      ).toBe(false);
      await page.keyboard.press('Tab');
      if (await resumen(page).evaluate((e) => e.contains(document.activeElement))) break;
    }
    // Al llegar al resultado completo, la barra se queda con los datos y no lo tapa.
    await page.locator('.tp-cifra-principal').scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      document.querySelector('.tp-requisitos')?.scrollIntoView();
    });
    await expect(resumen(page)).not.toBeInViewport();
  });
});

test.describe('Fase UX6: compartir', () => {
  test('el botón avisa de que el enlace lleva los datos y el enlace da el mismo resultado', async ({
    page,
    context,
  }) => {
    await abrir(page, `?${CASO}`);
    const boton = page.getByRole('button', { name: 'Copiar enlace con mis datos' });
    await expect(boton).toHaveAccessibleDescription(/quien lo tenga puede ver los valores/);
    const enlace = await copiarEnlace(page);
    const nueva = await context.newPage();
    await nueva.goto(enlace);
    await esperarPagina(nueva);
    await expect(nueva.getByLabel('Año de nacimiento')).toHaveValue('1961');
    await expect(cifra(nueva)).toHaveText(PENSION);
  });
});

test.describe('Fase UX6: accesibilidad y anchos', () => {
  for (const ancho of [1360, 960, 768, 390, 360]) {
    test(`sin desbordes, 44 px y axe a ${String(ancho)} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      for (const caso of [
        '',
        `?${CASO}`,
        '?v=1&nac=1961-09&sex=m&hij=2&car=s&ini=1989-11&base=2000&ipc=2&mod=ai&edad=64-10&lag=30&ubi=f',
        '?v=1&p=inc&nac=1981-03&hc=2026-03&gr=gin&or=at&br=2500&sex=h&car=s&ini=2000-01&base=2000',
      ]) {
        await abrir(page, caso);
        await page.reload();
        await esperarPagina(page);
        for (const apartado of ['Meses sin cotizar', 'Opciones del cálculo', 'Qué es cada dato']) {
          await page.getByRole('button', { name: apartado, exact: true }).click();
          const problemas = await page.evaluate(() => {
            const raiz = document.documentElement;
            const salida: string[] = [];
            if (raiz.scrollWidth > raiz.clientWidth) salida.push('desborde horizontal');
            for (const el of document.querySelectorAll<HTMLElement>(
              '.tp-mesa :is(button, input[type="text"], select, .pildora-texto)',
            )) {
              if (!el.checkVisibility()) continue;
              const c = el.getBoundingClientRect();
              if (c.height < 43.5) salida.push(`${el.className || el.tagName}: alto ${c.height}`);
              if (c.right > raiz.clientWidth + 1) salida.push(`${el.className}: se sale`);
            }
            return salida;
          });
          expect(problemas, `${caso} · ${apartado}`).toEqual([]);
        }
        expect(await axe(page), caso).toEqual([]);
      }
    });
  }

  test('axe con errores en la frase', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
    await expect(page.getByLabel('Mes de nacimiento')).toBeFocused();
    await expect(page.getByLabel('Mes de nacimiento')).toHaveAccessibleDescription(
      'Elige el mes de nacimiento.',
    );
    expect(await axe(page)).toEqual([]);
  });
});
