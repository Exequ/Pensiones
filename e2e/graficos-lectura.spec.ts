/**
 * Fase UX5: cada gráfico se lee punto a punto (propuesta E2) y su fila de botones abre una cosa cada
 * vez (propuesta E8). Con el ratón, con el dedo (proyecto móvil) y con las flechas, en gráficos de
 * líneas, de barras, de barras horizontales y de pirámide; el valor leído es el de la tabla.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { esperarPagina, url, vigilar } from './utilidades.ts';

const CASOS = [
  { tipo: 'líneas', ruta: '/financiacion-y-deficit', titulo: /^Ingresos y gastos no financieros/ },
  { tipo: 'barras', ruta: '/financiacion-y-deficit', titulo: /^De dónde proceden los ingresos/ },
  { tipo: 'países', ruta: '/otros-sistemas', titulo: /^Gasto público en pensiones sobre el PIB/ },
  {
    tipo: 'proyección',
    ruta: '/proyecciones?pestana=pensiones',
    titulo: /^Pensiones contributivas en vigor: total/,
  },
  { tipo: 'pirámide', ruta: '/cotizantes-y-pensionistas', titulo: /edad y sexo/ },
] as const;

async function abrir(page: Page, ruta: string, titulo: RegExp): Promise<Locator> {
  await page.goto(url(ruta));
  await esperarPagina(page);
  const figura = page
    .locator('figure.grafico')
    .filter({ has: page.locator('.grafico-titulo', { hasText: titulo }) })
    .first();
  await figura.scrollIntoViewIfNeeded();
  await expect(figura.locator('.grafico-lienzo svg[role="img"]')).toBeVisible();
  return figura;
}

/** El año o el grupo (texto antes del punto) que anuncia el control. */
const anunciado = async (recorrido: Locator): Promise<string> =>
  (await recorrido.getAttribute('aria-valuetext')) ?? '';

for (const { tipo, ruta, titulo } of CASOS) {
  test(`lectura punto a punto (${tipo}): puntero, teclado y tabla`, async ({ page }, info) => {
    const registro = vigilar(page);
    const figura = await abrir(page, ruta, titulo);
    const lienzo = figura.locator('.grafico-lectura');
    const marca = figura.locator('.grafico-marca');
    const recorrido = figura.locator('.grafico-recorrido');
    await expect(marca).toHaveCount(0);

    // Al señalar aparece el valor de esa posición.
    await lienzo.scrollIntoViewIfNeeded();
    const caja = (await lienzo.boundingBox())!;
    const punto = { x: caja.width * 0.45, y: caja.height * 0.4 };
    if (info.project.name === 'movil') await lienzo.tap({ position: punto });
    else await lienzo.hover({ position: punto });
    await expect(marca).toBeVisible();
    await expect(marca).toContainText(/\d/);
    const cajaMarca = (await marca.boundingBox())!;
    expect(cajaMarca.x).toBeGreaterThanOrEqual(caja.x - 1);
    expect(cajaMarca.x + cajaMarca.width).toBeLessThanOrEqual(caja.x + caja.width + 1);

    // Con el teclado: primera posición, siguiente y Esc.
    await page.mouse.move(0, 0);
    await recorrido.focus();
    await page.keyboard.press('Home');
    const primera = await anunciado(recorrido);
    await page.keyboard.press('ArrowRight');
    const segunda = await anunciado(recorrido);
    expect(segunda).not.toBe(primera);
    await expect(marca).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(marca).toHaveCount(0);

    // Lo que se lee está en la tabla de datos.
    const nombre = primera.split(/\. | · /)[0]!;
    await figura.getByRole('button', { name: /^Tabla: / }).click();
    await expect(figura.locator('table')).toContainText(nombre);
    expect(registro.errores, 'errores de consola').toEqual([]);
  });
}

test('la fila de botones abre una cosa cada vez y se maneja con el teclado', async ({ page }) => {
  const figura = await abrir(page, CASOS[0].ruta, CASOS[0].titulo);
  const tabla = figura.getByRole('button', { name: /^Tabla: / });
  const lectura = figura.getByRole('button', { name: /^Cómo leerlo: / });
  await expect(tabla).toHaveAttribute('aria-expanded', 'false');
  await tabla.focus();
  await page.keyboard.press('Enter');
  await expect(figura.locator('.grafico-panel--tabla')).toBeVisible();
  await expect(tabla).toHaveAttribute('aria-expanded', 'true');

  await page.keyboard.press('Tab');
  await expect(lectura).toBeFocused();
  await page.keyboard.press('Space');
  await expect(figura.locator('.grafico-panel--lectura')).toBeVisible();
  await expect(figura.locator('.grafico-panel--tabla')).toBeHidden();
  await expect(tabla).toHaveAttribute('aria-expanded', 'false');

  await lectura.click();
  await expect(figura.locator('.grafico-panel--lectura')).toBeHidden();
  for (const boton of await figura.locator('.grafico-boton').all()) {
    const caja = await boton.boundingBox();
    expect(caja?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});
