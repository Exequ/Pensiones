import { expect, test } from '@playwright/test';
import { GRUPOS_NAVEGACION } from '../src/modules/navegacion.ts';
import { esperarPagina, url } from './utilidades.ts';

/**
 * Fase UX4: apertura con dibujo y botón, orden de la portada, puertas de «¿Por dónde empezar?», índice con
 * iconos y frases cortas y franja ocre clara. El contador tiene su prueba (`contador-rcg.spec.ts`).
 */
test.describe('portada (fase UX4)', () => {
  test('el orden es título, lo esencial, por dónde empezar, contador e índice', async ({
    page,
  }) => {
    await page.goto(url('/'));
    await esperarPagina(page);
    await expect(page.locator('#contador-titulo')).toBeVisible();
    expect(await page.locator('main :is(h1, h2)').evaluateAll((h) => h.map((x) => x.id))).toEqual([
      '',
      'esencial-titulo',
      'titulo-puertas',
      'contador-titulo',
      'titulo-indice',
    ]);
  });

  test('la apertura tiene el botón de la calculadora y los dibujos no los lee el lector de pantalla', async ({
    page,
  }) => {
    await page.goto(url('/'));
    await esperarPagina(page);
    const cabecera = page.locator('.pagina-cabecera');
    await expect(cabecera.locator('svg.portada-dibujo')).toBeVisible();
    const dibujos = page.locator('svg.portada-dibujo, svg.puerta-dibujo');
    await expect(dibujos).toHaveCount(4);
    for (const d of await dibujos.all()) await expect(d).toHaveAttribute('aria-hidden', 'true');
    const boton = cabecera.getByRole('link', { name: 'Calcula tu pensión' });
    expect((await boton.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    await boton.click();
    await expect(page).toHaveURL(/#\/tu-pension$/);
  });

  test('cada enlace de las tres puertas lleva a su página', async ({ page }) => {
    await page.goto(url('/'));
    await esperarPagina(page);
    const puertas = page.locator('.puerta');
    await expect(puertas).toHaveCount(3);
    const destinos = await puertas
      .locator('a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    expect(destinos).toHaveLength(6);
    expect(new Set(destinos).size).toBe(6);
    for (const destino of destinos) {
      await page.goto(url('/'));
      await page.locator(`.puerta a[href="${destino}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${destino}$`));
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.getByText('Página no encontrada')).toHaveCount(0);
    }
  });

  test('las páginas de «El sistema por dentro» tienen la franja ocre clara y el título en el color principal', async ({
    page,
  }) => {
    const grupo = GRUPOS_NAVEGACION.find((g) => g.id === 'sistema-por-dentro')!;
    for (const { ruta } of grupo.enlaces) {
      await page.goto(url(ruta));
      await esperarPagina(page);
      const colores = await page.locator('.pagina-cabecera').evaluate((e) => {
        const muestra = document.createElement('span');
        document.body.append(muestra);
        const color = (token: string): string => {
          muestra.style.color = `var(${token})`;
          return getComputedStyle(muestra).color;
        };
        const salida = {
          franja: getComputedStyle(e, '::before').backgroundColor === color('--color-ocre-claro'),
          titulo: getComputedStyle(e.querySelector('h1')!).color === color('--color-principal'),
        };
        muestra.remove();
        return salida;
      });
      expect(colores, ruta).toEqual({ franja: true, titulo: true });
    }
  });
});
