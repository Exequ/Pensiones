/**
 * Fase UX10: al refrescar se vuelve al mismo punto; en ordenador, el contenido llega al borde derecho; el
 * buscador lleva a su resultado; un gráfico se descarga como imagen y como datos; las tablas anchas son
 * fichas en el móvil; la línea de un gráfico se dibuja una vez, y nunca con movimiento reducido.
 */
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirPlegables, esperarPagina, url, vigilar } from './utilidades.ts';

async function abrir(page: Page, ruta: string): Promise<void> {
  await page.goto(url(ruta));
  await esperarPagina(page);
  await page.waitForLoadState('networkidle');
}

const esMovil = (page: Page): boolean => (page.viewportSize()?.width ?? 0) < 600;

const axe = async (page: Page, incluir: string): Promise<string[]> => {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include(incluir)
    .analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
};

test.describe('al refrescar', () => {
  /** Página, y el elemento que se deja a 120 px del borde de arriba. */
  const CASOS = [
    { ruta: '/hucha', destino: '#prestamos-en-la-practica' },
    { ruta: '/proyecciones?pestana=saldos', destino: '#proy-fin-fondo' },
    { ruta: '/cotizantes-y-pensionistas', destino: '#situacion' },
    { ruta: '/mitos-y-realidades', destino: '#deficit-sistema, .mito:nth-of-type(6) h2' },
    { ruta: '/otros-sistemas?pestana=organizacion', destino: '#fichas' },
  ] as const;

  for (const { ruta, destino } of CASOS) {
    test(`${ruta}: vuelve al mismo punto, con lo que estaba abierto`, async ({ page }) => {
      await abrir(page, ruta);
      await abrirPlegables(page);
      const elemento = page.locator(destino).first();
      await elemento.scrollIntoViewIfNeeded();
      await page.waitForLoadState('networkidle');
      await elemento.evaluate((e) => {
        window.scrollBy({ top: e.getBoundingClientRect().top - 120, behavior: 'instant' });
      });
      const abiertos = () => page.locator('main details[open]').count();
      const antes = await abiertos();
      expect(antes).toBeGreaterThan(0);
      const direccion = page.url();
      await page.reload();
      await esperarPagina(page);
      await expect
        .poll(async () => Math.abs(((await elemento.boundingBox())?.y ?? -9999) - 120), {
          timeout: 15_000,
        })
        .toBeLessThanOrEqual(2);
      await page.waitForLoadState('networkidle');
      expect(Math.abs(((await elemento.boundingBox())?.y ?? 0) - 120)).toBeLessThanOrEqual(2);
      expect(await abiertos()).toBe(antes);
      expect(page.url()).toBe(direccion);
    });
  }

  test('si el lector se mueve enseguida, la página no lo devuelve', async ({ page }) => {
    await abrir(page, '/hucha');
    await page.evaluate(() => {
      window.scrollTo({ top: 2000, behavior: 'instant' });
    });
    await page.reload();
    await esperarPagina(page);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1500);
    await page.keyboard.press('Control+Home');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('una página nueva empieza por arriba, y un enlace a un apartado, en él', async ({
    page,
  }) => {
    await abrir(page, '/hucha');
    await page.evaluate(() => {
      window.scrollTo({ top: 2500, behavior: 'instant' });
    });
    await page.locator('.final-pagina a').first().click();
    await expect(page).not.toHaveURL(/hucha$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.goto(url('/mitos-y-realidades'));
    await esperarPagina(page);
    await page.locator('#hucha-vaciada .mito-boton').click();
    await page.locator('#hucha-vaciada .mito-resumen a').filter({ hasText: 'La hucha' }).click();
    await expect(page.locator('#prestamos-en-la-practica')).toBeFocused();
    await expect(page.locator('#prestamos-en-la-practica')).toBeInViewport();
  });
});

test.describe('todo el ancho', () => {
  const RUTAS_ANCHO = [
    '/como-se-calcula',
    '/financiacion-y-deficit',
    '/hucha',
    '/proyecciones?pestana=gasto',
    '/otros-sistemas',
    '/tipos-de-pension',
    '/reformas',
  ];
  for (const ancho of [1920, 1360]) {
    test(`a ${String(ancho)} px, gráficos, tablas y desplegables llegan al borde del contenedor`, async ({
      page,
    }) => {
      test.skip(esMovil(page), 'solo en ordenador');
      await page.setViewportSize({ width: ancho, height: 900 });
      for (const ruta of RUTAS_ANCHO) {
        await abrir(page, ruta);
        const cortos = await page.evaluate(() => {
          const contenedor = document.querySelector('main .contenedor')!;
          const estilo = getComputedStyle(contenedor);
          const borde = contenedor.getBoundingClientRect().right - parseFloat(estilo.paddingRight);
          return [
            ...contenedor.querySelectorAll('.articulo figure, .articulo .tabla-datos, details'),
          ]
            .filter(
              (e) =>
                e.checkVisibility() &&
                e.parentElement?.closest(
                  'figure, details, .tabla-datos, .paneles-graficos, .paneles-dos, .sistemas-comun-filas, dl, li',
                ) === null,
            )
            .filter((e) => borde - e.getBoundingClientRect().right > 12)
            .map((e) => `${e.tagName}.${e.getAttribute('class') ?? ''}`);
        });
        expect(cortos, ruta).toEqual([]);
        const parrafo = await page
          .locator('.articulo .seccion > p')
          .first()
          .evaluate((p) => p.getBoundingClientRect().width);
        expect(parrafo, `${ruta}: ancho de lectura`).toBeLessThanOrEqual(761);
      }
    });
  }
});

test.describe('buscador', () => {
  test('encuentra una prestación, un gráfico y una definición, y lleva a ellos', async ({
    page,
  }) => {
    const registro = vigilar(page);
    await abrir(page, '/');
    const buscar = async (consulta: string, titulo: RegExp, detalle: string) => {
      await page.getByRole('button', { name: 'Buscar' }).click();
      const campo = page.getByRole('searchbox');
      await expect(campo).toBeFocused();
      await campo.fill(consulta);
      const fila = page.locator('.buscador-resultado', { hasText: detalle }).filter({
        has: page.getByRole('link', { name: titulo }),
      });
      await fila.first().getByRole('link').click();
      await expect(page.getByRole('searchbox')).toHaveCount(0);
    };
    await buscar('viudedad', /^Viudedad$/, 'Tipos de pensión');
    await expect(page.locator('#ficha-viudedad-titulo')).toBeFocused();
    await expect(page.locator('#ficha-viudedad-titulo')).toBeInViewport();

    await buscar('valor fondo reserva', /^Valor del Fondo de Reserva al cierre/, 'La «hucha»');
    await expect(page).toHaveURL(/#\/hucha$/);
    const grafico = page.locator('figure.grafico', { hasText: 'Valor del Fondo de Reserva al' });
    await expect(grafico).toBeFocused();
    await expect(grafico).toBeInViewport();

    // En la misma página, dentro de una pestaña que no se ve y de un desplegable cerrado.
    await buscar('capitalización', /^Capitalización$/, 'definición');
    await expect(page).toHaveURL(/pestana=organizacion/);
    await expect(page.locator('#definicion-capitalizacion')).toBeInViewport();
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
  });

  test('no desborda, sus filas miden al menos 44 px y no tiene infracciones de axe', async ({
    page,
  }) => {
    await abrir(page, '/reformas');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await page.getByRole('searchbox').fill('pensiones');
    await expect(page.locator('.buscador-resultado')).toHaveCount(8);
    const altos = await page
      .locator('.buscador-resultado, .cabecera-boton-buscar')
      .evaluateAll((n) => n.map((e) => e.getBoundingClientRect().height));
    expect(Math.min(...altos)).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    ).toBe(false);
    expect(await axe(page, '.cabecera')).toEqual([]);
  });

  test('la marca, la lupa y el menú caben en una fila', async ({ page }) => {
    for (const width of esMovil(page) ? [390, 360] : [1920, 1360, 1200, 1199, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '/hucha');
      const alto = await page
        .locator('.cabecera-barra')
        .evaluate((e) => e.getBoundingClientRect().height);
      expect(alto, String(width)).toBeLessThan(90);
    }
  });
});

test('un gráfico se descarga como imagen y como datos, sin pedir nada fuera', async ({ page }) => {
  const registro = vigilar(page);
  await abrir(page, '/hucha');
  const figura = page.locator('figure.grafico', { hasText: 'que cubre el Fondo de Reserva' });
  await figura.getByRole('button', { name: /^Descargar: / }).click();
  const [imagen] = await Promise.all([
    page.waitForEvent('download'),
    figura.getByRole('button', { name: /^Imagen \(PNG\): / }).click(),
  ]);
  expect(imagen.suggestedFilename()).toMatch(/^el-fondo-de-reserva-.*\.png$/);
  const png = readFileSync(await imagen.path());
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  // 1.200 px de ancho, al doble de resolución (el ancho va en la cabecera del fichero).
  expect(png.readUInt32BE(16)).toBe(2400);
  await expect(figura.getByRole('status')).toHaveText('Descarga lista.');
  // La imagen no está en blanco: tiene la línea y el titular en el color principal.
  const oscuros = await page.evaluate(async (datos) => {
    const img = new Image();
    img.src = `data:image/png;base64,${datos}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const p = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < p.length; i += 4) if ((p[i] ?? 255) < 60) n++;
    return n;
  }, png.toString('base64'));
  expect(oscuros).toBeGreaterThan(20_000);

  const [datos] = await Promise.all([
    page.waitForEvent('download'),
    figura.getByRole('button', { name: /^Datos \(CSV\): / }).click(),
  ]);
  const csv = readFileSync(await datos.path(), 'utf8');
  const filas = await figura.locator('.grafico-panel--tabla tbody tr').count();
  expect(csv.trim().split('\r\n')).toHaveLength(filas + 1);
  expect(csv).toContain(';');
  expect(registro.errores, 'errores de consola').toEqual([]);
  expect(registro.externas, 'peticiones a dominios externos').toEqual([]);
});

test('en el móvil, una tabla que no cabe es una ficha por fila; en ordenador, una tabla', async ({
  page,
}) => {
  await abrir(page, '/proyecciones?pestana=gasto');
  const tabla = page.getByRole('table', { name: /^Resultado de cada escenario/ });
  await tabla.scrollIntoViewIfNeeded();
  const marco = tabla.locator('xpath=..');
  if (esMovil(page)) await expect(marco).toHaveClass(/--fichas/);
  else await expect(marco).not.toHaveClass(/--fichas/);
  expect(await marco.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  await expect(tabla.getByRole('rowheader')).toHaveCount(5);
  await expect(tabla.locator('svg.barra-celda').first()).toBeVisible();
  expect(await axe(page, '.tabla-datos')).toEqual([]);
});

test('la primera pantalla del móvil llega más allá de la cabecera, y la entradilla entera está a un toque', async ({
  page,
}) => {
  test.skip(!esMovil(page), 'solo en el móvil');
  await abrir(page, '/hucha');
  const caja = await page.locator('.pagina-cabecera').boundingBox();
  expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeLessThan(260);
  await expect(page.getByRole('figure', { name: /respecto a su máximo/ })).toBeInViewport();
  const entradilla = page.locator('.pagina-cabecera .lead');
  await expect(entradilla).toBeHidden();
  await page.getByRole('button', { name: 'Qué hay en esta página' }).click();
  await expect(entradilla).toBeVisible();
});

test.describe('la línea que se dibuja', () => {
  /** Animaciones de las líneas, según van empezando. */
  const vigilarLineas = (page: Page) =>
    page.addInitScript(() => {
      const w = window as unknown as { lineas: number };
      w.lineas = 0;
      // eslint-disable-next-line @typescript-eslint/unbound-method -- se llama con `apply` sobre el elemento
      const original = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        if (this.hasAttribute('data-linea')) w.lineas++;
        return original.apply(this, args);
      };
    });
  const lineas = (page: Page) =>
    page.evaluate(() => (window as unknown as { lineas: number }).lineas);
  const alGrafico = async (page: Page) => {
    await page.locator('figure.grafico').first().scrollIntoViewIfNeeded();
  };

  test('una vez por gráfico, y termina entera', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await vigilarLineas(page);
    await abrir(page, '/hucha');
    await alGrafico(page);
    await expect.poll(() => lineas(page)).toBeGreaterThan(0);
    const primera = page.locator('figure.grafico [data-linea]').first();
    await expect.poll(() => primera.evaluate((e) => e.getAnimations().length)).toBe(0);
    expect(await primera.evaluate((e) => getComputedStyle(e).clipPath)).toBe('none');
    const antes = await primera.evaluate(() => (window as unknown as { lineas: number }).lineas);
    await page.evaluate(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    await alGrafico(page);
    await page.waitForTimeout(300);
    expect(await lineas(page)).toBe(antes);
  });

  test('con movimiento reducido no se anima nada', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await vigilarLineas(page);
    await abrir(page, '/hucha');
    await alGrafico(page);
    await page.waitForTimeout(300);
    expect(await lineas(page)).toBe(0);
  });
});
