import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirPlegables, esperarPagina, url, vigilar } from './utilidades.ts';

/**
 * Fases RCG, RCG3 y UX4: contador de gasto público de la portada. Va tras «¿Por dónde empezar?» con cinco
 * partidas; Pensiones, Sanidad y Educación se ven siempre, también en móvil y sin desplegar; la cifra
 * crece con el reloj de la página (reloj falso de Playwright), se detiene con la pestaña oculta, se
 * actualiza cada diez segundos con movimiento reducido y vuelve a cero al empezar el año (o el mes). El
 * periodo («p=anio», por defecto, o «p=mes») va en la dirección. El gráfico anual está plegado y tiene su
 * tabla. En móvil, las cifras se leen enteras. No hay
 * desbordes ni infracciones de axe a 1360, 768, 390 y 360 px. Las cifras no se escriben aquí: las
 * comprueban las pruebas de unidad.
 */

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/**
 * Las 15:15 de Madrid del 28 de diciembre de 2026 (CET, UTC+1). Posterior a la descarga de todos los datos
 * de la portada: el esquema rechaza una fecha de descarga futura.
 */
const T0 = Date.parse('2026-12-28T14:15:00Z');
const OBLIGATORIAS = ['Pensiones', 'Sanidad', 'Educación'];

async function abrirPortada(
  page: Page,
  hora: number = T0,
  congelar = true,
  ruta = '/',
): Promise<void> {
  await page.clock.install({ time: hora });
  await page.goto(url(ruta));
  await esperarPagina(page);
  await expect(page.locator('#contador-titulo')).toBeVisible();
  await page.waitForLoadState('networkidle');
  // Congela el reloj para avanzarlo a mano con `runFor` (axe necesita los temporizadores en marcha).
  if (congelar) await page.clock.pauseAt(hora + 30_000);
}

async function sinDesborde(page: Page): Promise<void> {
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda, 'la página no desborda').toBe(false);
}

async function axe(page: Page, incluir: string): Promise<string[]> {
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).include(incluir).analyze();
  return r.violations.map(
    (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

/** Euros que enseña la cifra de una partida, como número. */
async function cifra(page: Page, id: string): Promise<number> {
  const texto = await page
    .locator(`[data-contador="${id}"]`)
    .evaluate((e) => e.getAttribute('data-valor') ?? '');
  return Number(texto.replace(/[^\d]/g, ''));
}

/** Euros por segundo que enseña el texto estático de una partida. */
async function ritmo(page: Page, id: string): Promise<number> {
  const texto = await page
    .locator(`li[data-partida="${id}"] .contador-ritmo`)
    .evaluate((e) => e.textContent);
  return Number(/^([\d.]+) euros por segundo/.exec(texto)?.[1]?.replace(/\./g, ''));
}

const IDS = ['pensiones', 'sanidad', 'educacion', 'transporte', 'defensa'];
const NOMBRES = ['Pensiones', 'Sanidad', 'Educación', 'Transporte', 'Defensa'];

test.describe('portada: contador de gasto público (fases RCG y RCG3)', () => {
  test('va tras «Lo esencial» y las puertas y antes del índice, con cinco barras, su ritmo y sus fuentes', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrirPortada(page);
    const bloque = page.locator('section.contador');
    await expect(
      bloque.getByRole('heading', { level: 2, name: 'Gasto público desde el 1 de enero' }),
    ).toBeVisible();
    expect(await bloque.evaluate((e) => e.closest('details') === null)).toBe(true);
    const orden = await bloque.evaluate((e) => {
      const despuesDe = (selector: string): boolean => {
        const otro = document.querySelector(selector);
        return (
          otro !== null &&
          Boolean(otro.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)
        );
      };
      return {
        esencial: despuesDe('section.esencial'),
        puertas: despuesDe('#titulo-puertas'),
        indice: despuesDe('#titulo-indice'),
      };
    });
    expect(orden).toEqual({ esencial: true, puertas: true, indice: false });
    const filas = bloque.locator('li.contador-partida');
    await expect(filas).toHaveCount(5);
    expect(await filas.locator('h3').allTextContents()).toEqual(NOMBRES);
    for (let i = 0; i < 5; i++) {
      const fila = filas.nth(i);
      await expect(fila.locator('.contador-cifra')).toHaveAttribute('data-valor', /^[\d.]+\s€$/);
      await expect(fila.locator('.contador-cifra')).toHaveAttribute('aria-hidden', 'true');
      await expect(fila.locator('.contador-ritmo')).toHaveText(
        /^[\d.]+ euros por segundo, al ritmo de \d{4}$/,
      );
      await expect(fila.locator('.contador-barra rect')).toHaveAttribute('width', /^[\d.]+%$/);
    }
    const fuentes = bloque.locator('> .contador-fuente');
    await expect(fuentes).toHaveCount(1);
    await expect(fuentes).toContainText(/^Fuente: Pensiones \(\d{4}\)/);
    await expect(fuentes.locator('a')).toHaveCount(3);
    // Ni I+D ni los intereses de la deuda.
    await expect(bloque).not.toContainText('I+D');
    await expect(bloque).not.toContainText('Intereses de la deuda');
    await expect(bloque.locator('[aria-live], [role="status"], [role="alert"]')).toHaveCount(0);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('Pensiones, Sanidad y Educación se ven siempre, sin desplegar nada', async ({ page }) => {
    await abrirPortada(page);
    const bloque = page.locator('section.contador');
    for (const nombre of OBLIGATORIAS) {
      const titulo = bloque.getByRole('heading', { level: 3, name: nombre, exact: true });
      await expect(titulo, nombre).toBeVisible();
      expect(await titulo.evaluate((e) => e.closest('details') === null), nombre).toBe(true);
      const fila = bloque.locator('li.contador-partida', { hasText: nombre });
      await expect(fila.locator('.contador-cifra')).toBeVisible();
      await expect(fila.locator('.contador-ritmo')).toBeVisible();
    }
    const nombres = await bloque.locator('li.contador-partida h3').allTextContents();
    expect(nombres.slice(0, 3)).toEqual(OBLIGATORIAS);
    await expect(bloque.locator('details[open]')).toHaveCount(0);
  });

  test('la cifra crece cada dos segundos al ritmo que dice el texto', async ({ page }) => {
    await abrirPortada(page);
    for (const id of IDS) {
      const antes = await cifra(page, id);
      const r = await ritmo(page, id);
      await page.clock.runFor(2000);
      const despues = await cifra(page, id);
      // Cinco segundos al ritmo mostrado; el ritmo del texto va redondeado a euros y la cifra al euro.
      expect(despues - antes, id).toBeGreaterThanOrEqual(2 * r - 2 * 0.5 - 1);
      expect(despues - antes, id).toBeLessThanOrEqual(2 * r + 2 * 0.5 + 1);
    }
  });

  test('tras avanzar dos segundos cambia el valor y no antes', async ({ page }) => {
    await abrirPortada(page);
    const antes = await cifra(page, 'pensiones');
    await page.clock.runFor(1000);
    expect(await cifra(page, 'pensiones')).toBe(antes);
    await page.clock.runFor(1500);
    expect(await cifra(page, 'pensiones')).toBeGreaterThan(antes);
  });

  test('con movimiento normal los dígitos que cambian ruedan; con movimiento reducido no hay animaciones', async ({
    page,
  }) => {
    await abrirPortada(page);
    await page.clock.runFor(2000);
    const animaciones = await page.evaluate(
      () =>
        document.querySelector('section.contador')?.getAnimations({ subtree: true }).length ?? 0,
    );
    expect(animaciones).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await esperarPagina(page);
    await page.clock.runFor(30_000);
    const reducido = await page.evaluate(() => document.getAnimations().length);
    expect(reducido).toBe(0);
    const transiciones = await page.evaluate(() =>
      [...document.querySelectorAll('section.contador *')].some((e) =>
        getComputedStyle(e)
          .transitionDuration.split(',')
          .some((d) => parseFloat(d) > 0),
      ),
    );
    expect(transiciones).toBe(false);
  });

  test('se detiene con la pestaña oculta y recupera el valor del reloj al volver', async ({
    page,
  }) => {
    await abrirPortada(page);
    const ocultar = (visible: boolean) =>
      page.evaluate((v) => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => (v ? 'visible' : 'hidden'),
        });
        document.dispatchEvent(new Event('visibilitychange'));
      }, visible);
    await page.clock.runFor(2000);
    const a = await cifra(page, 'pensiones');
    await ocultar(false);
    // El valor sale del reloj, así que lo que no se pinta es el aviso; con la pestaña oculta no hay
    // actualizaciones aunque pasen dos segundos.
    await page.clock.runFor(2000);
    expect(await cifra(page, 'pensiones')).toBe(a);
    await ocultar(true);
    // Al volver salta al valor actual sin animar el recorrido.
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    const b = await cifra(page, 'pensiones');
    expect(b - a).toBeGreaterThanOrEqual(2 * (await ritmo(page, 'pensiones')) - 10);
  });

  test('el botón pausa el contador, también al volver a la pestaña, y al reanudar salta al reloj (fase RA5b)', async ({
    page,
  }) => {
    await abrirPortada(page);
    const pausar = page.getByRole('button', { name: 'Pausar el contador' });
    expect((await pausar.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    await pausar.focus();
    await page.keyboard.press('Enter');
    const reanudar = page.getByRole('button', { name: 'Reanudar el contador' });
    await expect(reanudar).toBeFocused();
    const antes = await cifra(page, 'pensiones');
    await page.clock.runFor(20_000);
    expect(await cifra(page, 'pensiones')).toBe(antes);
    await page.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.runFor(4_000);
    expect(await cifra(page, 'pensiones')).toBe(antes);
    await reanudar.click();
    await expect(page.getByRole('button', { name: 'Pausar el contador' })).toBeVisible();
    // La cifra salta un instante después que el rótulo del botón (React lo pinta en dos pasos). El reloj
    // está parado: si la cifra cambia, es por el salto y no porque pase el tiempo.
    const minimo = 20 * (await ritmo(page, 'pensiones'));
    await expect.poll(async () => (await cifra(page, 'pensiones')) - antes).toBeGreaterThan(minimo);
    const despues = await cifra(page, 'pensiones');
    await page.clock.runFor(2_000);
    expect(await cifra(page, 'pensiones')).toBeGreaterThan(despues);
  });

  test('con movimiento reducido se actualiza cada diez segundos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrirPortada(page);
    await page.clock.runFor(1000);
    const a = await cifra(page, 'sanidad');
    await page.clock.runFor(2000);
    expect(await cifra(page, 'sanidad')).toBe(a);
    await page.clock.runFor(8000);
    const b = await cifra(page, 'sanidad');
    expect(b).toBeGreaterThan(a);
    const r = await ritmo(page, 'sanidad');
    // Se ha saltado al reloj, no se ha sumado un solo tic.
    expect(b - a).toBeGreaterThanOrEqual(10 * r - 10);
  });

  test('a las 00:00 de Madrid del 1 de enero el contador de año vuelve a cero', async ({
    page,
  }) => {
    // Minuto y medio antes de la medianoche del 31 de diciembre en Madrid (22:58:30 UTC). El reloj no
    // puede ser anterior a la descarga de los datos, que los valida.
    const antesDeMedianoche = Date.parse('2026-12-31T22:58:30Z');
    await abrirPortada(page, antesDeMedianoche);
    const bloque = page.locator('section.contador');
    await expect(bloque.locator('h2')).toHaveText('Gasto público desde el 1 de enero');
    const casiUnAnio = await cifra(page, 'pensiones');
    const r = await ritmo(page, 'pensiones');
    // Casi todo el año, al ritmo de pensiones.
    expect(casiUnAnio).toBeGreaterThan(360 * 86_400 * r);
    await page.clock.runFor(60_000);
    await expect(bloque.locator('h2')).toHaveText('Gasto público desde el 1 de enero');
    expect(await cifra(page, 'pensiones')).toBeLessThan(40 * r);
  });

  test('con «p=mes», a las 00:00 de Madrid del día 1 vuelve a cero y cambia el título', async ({
    page,
  }) => {
    const antesDeMedianoche = Date.parse('2026-12-31T22:58:30Z');
    await abrirPortada(page, antesDeMedianoche, true, '/?p=mes');
    const bloque = page.locator('section.contador');
    await expect(bloque.locator('h2')).toHaveText('Gasto público desde el 1 de diciembre');
    const casiUnMes = await cifra(page, 'pensiones');
    const r = await ritmo(page, 'pensiones');
    // Casi todo el mes de diciembre, al ritmo de pensiones.
    expect(casiUnMes).toBeGreaterThan(30 * 86_400 * r);
    await page.clock.runFor(60_000);
    await expect(bloque.locator('h2')).toHaveText('Gasto público desde el 1 de enero');
    expect(await cifra(page, 'pensiones')).toBeLessThan(40 * r);
  });

  test('el selector de periodo cambia el valor, el título y la dirección, y se mantiene al recargar', async ({
    page,
  }) => {
    await abrirPortada(page);
    const bloque = page.locator('section.contador');
    const grupo = bloque.getByRole('group', { name: 'Periodo del contador' });
    const anio = grupo.getByRole('radio', { name: 'Desde el 1 de enero' });
    const mes = grupo.getByRole('radio', { name: 'Desde el 1 del mes' });
    await expect(anio).toBeChecked();
    await expect(mes).not.toBeChecked();
    const valorAnio = await cifra(page, 'pensiones');
    const r = await ritmo(page, 'pensiones');
    // A mitad de diciembre el acumulado del año es mucho mayor que el del mes.
    expect(valorAnio).toBeGreaterThan(300 * 86_400 * r);

    await mes.click();
    await expect(bloque.locator('h2')).toHaveText('Gasto público desde el 1 de diciembre');
    await expect.poll(() => page.url()).toContain('p=mes');
    const valorMes = await cifra(page, 'pensiones');
    expect(valorMes).toBeLessThan(40 * 86_400 * r);
    expect(valorMes).toBeLessThan(valorAnio);

    // Recargar mantiene la elección.
    await page.reload();
    await esperarPagina(page);
    await page.clock.resume();
    await expect(page.locator('#contador-titulo')).toHaveText(
      'Gasto público desde el 1 de diciembre',
    );
    await expect(
      page.locator('section.contador').getByRole('radio', { name: 'Desde el 1 del mes' }),
    ).toBeChecked();

    await page
      .locator('section.contador')
      .getByRole('radio', { name: 'Desde el 1 de enero' })
      .click();
    await expect(page.locator('#contador-titulo')).toHaveText('Gasto público desde el 1 de enero');
    await expect.poll(() => page.url()).toContain('p=anio');
  });

  test('el gráfico anual está a un clic, con su descripción, su tabla y sus fuentes, y no depende del periodo', async ({
    page,
  }) => {
    await abrirPortada(page);
    const figura = page.locator('section.contador figure.grafico');
    await expect(figura).toBeHidden();
    await page.locator('section.contador summary', { hasText: 'Ver el gráfico del año' }).click();
    await expect(figura).toBeVisible();
    await expect(figura.locator('figcaption')).toContainText('Gasto acumulado a lo largo de 2026');
    await expect(figura.locator('figcaption')).toContainText('miles de millones de euros');
    await expect(figura.locator('svg[role="img"]')).toBeVisible();
    // Dos líneas (Pensiones y Resto) con etiquetas directas, sin leyenda aparte.
    await expect(figura.locator('.grafico-lienzo svg[role="img"]')).toContainText('Pensiones');
    await expect(figura.locator('.grafico-lienzo svg[role="img"]')).toContainText('Resto');
    await expect(figura.locator('.grafico-lienzo svg[role="img"]')).toContainText('Hoy');
    await figura.getByRole('button', { name: /^Tabla: / }).click();
    const tabla = figura.locator('table');
    await expect(tabla).toBeVisible();
    await expect(tabla.locator('thead th').first()).toHaveText('Fecha');
    await expect(tabla.locator('tbody tr')).toHaveCount(14);
    await expect(figura.locator('.grafico-nota')).toContainText('Pensiones (2025)');
    const antes = await tabla.textContent();
    await page
      .locator('section.contador')
      .getByRole('radio', { name: 'Desde el 1 del mes' })
      .click();
    await expect(page.locator('#contador-titulo')).toHaveText(
      'Gasto público desde el 1 de diciembre',
    );
    expect(await figura.locator('table').textContent()).toBe(antes);
  });

  test('el desplegable de definiciones está cerrado, se abre con el teclado y trae las definiciones', async ({
    page,
  }) => {
    await abrirPortada(page);
    const plegable = page.locator('section.contador details', {
      has: page.locator('summary', { hasText: /^Definiciones y límites$/ }),
    });
    await expect(plegable).toHaveCount(1);
    await expect(plegable).not.toHaveAttribute('open', '');
    const resumen = plegable.locator('summary').first();
    await expect(resumen).toHaveText('Definiciones y límites');
    await resumen.focus();
    await page.keyboard.press('Enter');
    await expect(plegable).toHaveAttribute('open', '');
    for (const titulo of [
      'Cómo se calcula',
      'Pensiones',
      'Sanidad',
      'Educación',
      'Transporte',
      'Defensa',
    ]) {
      await expect(plegable.getByRole('heading', { level: 3, name: titulo })).toBeVisible();
    }
    await expect(plegable).toContainText('lo contaría dos veces');
    await expect(plegable).toContainText('Organización del Tratado del Atlántico Norte (OTAN)');
    await expect(plegable).not.toContainText('I+D');
  });

  for (const ancho of [390, 360, 320]) {
    test(`las cifras más largas se leen enteras y en una línea a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await abrirPortada(page, Date.parse('2026-12-31T21:00:00Z'));
      const problemas = await page.locator('section.contador').evaluate((bloque) => {
        const caja = bloque.getBoundingClientRect();
        return [...bloque.querySelectorAll('.contador-partida')].flatMap((fila) => {
          const cifra = fila.querySelector('.contador-cifra')!;
          const partes = [...cifra.children].map((p) => p.getBoundingClientRect());
          const nombre = fila.querySelector('.contador-nombre')!;
          const rango = document.createRange();
          rango.selectNodeContents(nombre);
          const finNombre = rango.getBoundingClientRect().right;
          const texto = cifra.getAttribute('data-valor') ?? '';
          const salida: string[] = [];
          if (partes.length !== texto.length) salida.push(`${texto}: faltan caracteres`);
          if (new Set(partes.map((p) => Math.round(p.top))).size !== 1)
            salida.push(`${texto}: en varias líneas`);
          if (partes.some((p) => p.width < 2 || p.right > caja.right + 1 || p.left < finNombre))
            salida.push(`${texto}: cortada o pisada`);
          return salida;
        });
      });
      expect(problemas).toEqual([]);
    });
  }

  for (const ancho of [1360, 768, 390, 360]) {
    test(`axe sin infracciones y sin desborde a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      // Un día antes de acabar el mes: las cifras más largas del contador.
      await abrirPortada(page, Date.parse('2026-12-31T21:00:00Z'), false);
      await sinDesborde(page);
      expect(await axe(page, 'section.contador')).toEqual([]);
      await abrirPlegables(page);
      // También con la tabla del gráfico abierta.
      await page
        .locator('section.contador')
        .getByRole('button', { name: /^Tabla: / })
        .click();
      await sinDesborde(page);
      expect(await axe(page, 'section.contador')).toEqual([]);
    });
  }
});
