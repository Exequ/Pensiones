/**
 * Fase RT: desplegables de apoyo («Cómo leerlo», «Definiciones y límites», «Definiciones», «Más
 * detalle», «Notas sobre los datos»). Cerrados al cargar; su título se alcanza con el tabulador y
 * los abre y cierra con Intro y con Espacio; el contenido plegado no se ve hasta abrirlo, pero está
 * en la página; y axe sin infracciones con un desplegable abierto. Que un enlace con ancla a
 * contenido plegado abre el desplegable lo comprueba `src/components/Collapsible.test.tsx` con el
 * componente `InternalLink` real (ningún enlace de la web apunta hoy dentro de un desplegable).
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { esperarPagina, url, vigilar } from './utilidades.ts';

const RUTAS_PLEGABLES = [
  '/mitos-y-realidades',
  '/financiacion-y-deficit',
  '/hucha',
  '/cotizantes-y-pensionistas',
] as const;

for (const ruta of RUTAS_PLEGABLES) {
  test(`${ruta}: los desplegables de apoyo están cerrados y se abren con el teclado`, async ({
    page,
  }) => {
    const registro = vigilar(page);
    await page.goto(url(ruta));
    await esperarPagina(page);
    const plegables = page.locator('details[data-plegable]');
    expect(await plegables.count()).toBeGreaterThan(3);
    expect(await page.locator('details[data-plegable][open]').count()).toBe(0);

    // En «Mitos y realidades» están dentro de cada afirmación, que se abre antes (fase UX8a).
    const afirmacion = page.locator('.mito-boton').first();
    if ((await afirmacion.count()) > 0) await afirmacion.click();
    const primero = plegables.first();
    const resumen = primero.locator(':scope > summary');
    const contenido = primero.locator(':scope > .plegable-contenido');
    await expect(resumen).not.toHaveText('');
    await expect(contenido).toBeHidden();
    // El contenido está en la página aunque no se vea.
    expect((await contenido.textContent())?.trim().length ?? 0).toBeGreaterThan(0);

    await resumen.focus();
    await expect(resumen).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(primero).toHaveAttribute('open', '');
    await expect(contenido).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(primero).not.toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(primero).toHaveAttribute('open', '');

    // El objetivo táctil del título mide al menos 44 px de alto.
    const caja = await resumen.boundingBox();
    expect(caja?.height ?? 0).toBeGreaterThanOrEqual(44);

    const axe = await new AxeBuilder({ page })
      .include('main')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
    expect(registro.errores).toEqual([]);
    expect(registro.externas).toEqual([]);
  });
}
