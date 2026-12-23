import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  abrirPlegables,
  copiarEnlace,
  esperarPagina,
  url,
  verComoFormulario,
  vigilar,
} from './utilidades.ts';

/** Total por enfermedad común: nacida en marzo de 1981, 26 años cotizados a 2.000 €, hecho causante en marzo de 2026. */
async function rellenar(page: Page, grado = 'Total', origen = 'Enfermedad común') {
  await page.getByRole('radio', { name: 'Incapacidad permanente' }).check();
  await page.getByLabel('Mes de nacimiento').selectOption('3');
  await page.getByLabel('Año de nacimiento').fill('1981');
  await page.getByRole('radio', { name: 'Hombre' }).check();
  await page.getByLabel('Mes del hecho causante').selectOption('3');
  await page.getByLabel('Año del hecho causante').fill('2026');
  await page.getByLabel('Mes de inicio de la cotización').selectOption('1');
  await page.getByLabel('Año de inicio de la cotización').fill('2000');
  await page.getByLabel('Base mensual de cotización (euros)').fill('2000');
  await page.getByRole('radio', { name: grado, exact: true }).check();
  await page.getByRole('radio', { name: origen, exact: true }).check();
}

async function calcular(page: Page, grado?: string, origen?: string) {
  await rellenar(page, grado, origen);
  await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
  await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
}

const pensionPrincipal = (page: Page) => page.locator('.tp-cifra-principal dd');

test.describe('Calcula tu pensión: incapacidad permanente', () => {
  test('flujo completo: rellenar, ver el resultado y la explicación', async ({ page }) => {
    const registro = vigilar(page);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await calcular(page);
    await expect(page.getByText('Porcentaje aplicable según el grado')).toBeVisible();
    await expect(page.getByText('Periodo mínimo de cotización exigido')).toBeVisible();
    await expect(pensionPrincipal(page)).toHaveText(/\d.*€$/);
    await expect(page.getByRole('heading', { name: 'Cómo se ha calculado' })).toBeVisible();
    await expect(page.locator('.tp-paso').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Requisitos de la incapacidad/ })).toBeVisible();
    // Sin gráfico de bases (el motor no las expone), con la nota que lo explica.
    await expect(page.locator('#tp-bases')).toHaveCount(0);
    await expect(page.getByText(/no incluye el gráfico de bases mes a mes/)).toBeVisible();
    await expect(
      page.getByText(/El grado lo reconoce el organismo competente/).first(),
    ).toBeVisible();
    await expect(page.getByText(/tribunal médico|valoración médica/)).toHaveCount(0);
    await expect(
      page.getByRole('heading', { name: 'Qué no tiene en cuenta el cálculo' }),
    ).toBeVisible();
    await abrirPlegables(page);
    await expect(page.getByText(/contingencias profesionales/).first()).toBeVisible();
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones externas').toEqual([]);
  });

  test('el selector de prestación se maneja con el teclado y solo ofrece lo que se calcula', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    const g = page.getByRole('group', { name: 'Prestación' });
    await expect(g.getByRole('radio', { name: 'Jubilación', exact: true })).toBeChecked();
    await expect(g.getByRole('radio', { name: 'Viudedad' })).toBeEnabled();
    await expect(g.getByRole('radio', { name: /familiares|próximamente/ })).toHaveCount(0);
    await g.getByRole('radio', { name: 'Jubilación', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(g.getByRole('radio', { name: 'Incapacidad permanente' })).toBeChecked();
    await expect(page.getByLabel('Mes del hecho causante')).toBeVisible();
  });

  test('accidente no laboral: sin panel de lecturas, estados ni motivos junto al resultado', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenar(page, 'Total', 'Accidente no laboral');
    await page.getByLabel('Meses sin cotizar (lagunas)').fill('70');
    await page.getByRole('radio', { name: 'Justo antes del hecho causante' }).check();
    await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    // Fase RV3: ninguna lectura de incapacidad está pendiente, así que no hay nada que decir junto al resultado.
    await expect(page.locator('.tp-intervienen')).toHaveCount(0);
    await expect(page.locator('.tp-comparacion')).toHaveCount(0);
    await expect(page.getByRole('group', { name: /^Cómo se lee:/ })).toHaveCount(0);
    await expect(
      page.getByText(/Estado: |Motivo de la decisión|Efecto de la alternativa/),
    ).toHaveCount(0);
  });

  test('copiar el enlace de incapacidad y abrirlo en una pestaña nueva da el mismo resultado', async ({
    page,
    context,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await calcular(page, 'Absoluta');
    const pension = await pensionPrincipal(page).innerText();
    const enlace = await copiarEnlace(page);
    expect(enlace).toContain('#/tu-pension?v=1&p=inc&');
    expect(enlace).toContain('gr=abs');
    const nueva = await context.newPage();
    const registro = vigilar(nueva);
    await nueva.goto(enlace);
    await esperarPagina(nueva);
    await verComoFormulario(nueva);
    await expect(nueva.getByRole('radio', { name: 'Incapacidad permanente' })).toBeChecked();
    await expect(nueva.getByRole('radio', { name: 'Absoluta', exact: true })).toBeChecked();
    await expect(nueva.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    await expect(nueva.locator('.tp-cifra-principal dd')).toHaveText(pension);
    expect(registro.errores, 'errores de consola').toEqual([]);
    expect(registro.externas, 'peticiones externas').toEqual([]);
  });

  test('un enlace antiguo de jubilación (sin p=) sigue siendo una jubilación', async ({ page }) => {
    await page.goto(
      url(
        '/tu-pension?v=1&nac=1961-11&jub=2026-11&sex=h&car=s&ini=1986-11&lag=0&ubi=m&base=2500&med=media-cotizacion-rg&min=1&max=1&ipc=2',
      ),
    );
    await esperarPagina(page);
    await verComoFormulario(page);
    await expect(page.getByRole('radio', { name: 'Jubilación', exact: true })).toBeChecked();
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    await expect(pensionPrincipal(page)).toHaveText('2.721,39 €');
    await expect(page.locator('.tp-paso')).toHaveCount(7);
  });

  test('errores: faltan grado y origen; y un hecho causante anterior a la cobertura del motor', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await page.getByRole('radio', { name: 'Incapacidad permanente' }).check();
    await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
    const alerta = page.getByRole('alert').first();
    await expect(alerta).toContainText('Elige el grado de incapacidad.');
    await expect(alerta).toContainText('Elige el origen de la incapacidad.');
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toHaveCount(0);

    await rellenar(page);
    await page.getByLabel('Año del hecho causante').fill('2019');
    await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
    await expect(page.getByText('Este caso queda fuera del simulador')).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'hecho causante' })).toBeVisible();
  });

  test('la parcial muestra una cantidad a tanto alzado', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await calcular(page, 'Parcial');
    await expect(
      page.getByRole('term').filter({ hasText: 'Cantidad a tanto alzado (pago único)' }),
    ).toBeVisible();
    await expect(pensionPrincipal(page)).toHaveText(/€$/);
  });

  test('vista móvil y escritorio: sin desbordes y con objetivos táctiles de 44 px', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await calcular(page, 'Gran incapacidad', 'Accidente no laboral');
    const problemas = await page.evaluate(() => {
      const salida: string[] = [];
      const raiz = document.documentElement;
      if (raiz.scrollWidth > raiz.clientWidth) salida.push('desborde horizontal del documento');
      for (const el of document.querySelectorAll<HTMLElement>(
        '.pildora-texto, .tp-opcion-etiqueta, .tp-boton',
      )) {
        if (el.closest('.pildora')?.querySelector('input:disabled')) continue;
        const caja = el.getBoundingClientRect();
        if (caja.height < 43.5) salida.push(`${el.className}: alto ${caja.height}`);
      }
      return salida;
    });
    expect(problemas).toEqual([]);
  });

  test('axe sin violaciones: formulario y resultado', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await page.getByRole('radio', { name: 'Incapacidad permanente' }).check();
    const configuracion = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
    const sinFormulario = await new AxeBuilder({ page }).withTags(configuracion).analyze();
    expect(sinFormulario.violations.map((v) => v.id + ': ' + v.help)).toEqual([]);
    await calcular(page, 'Total', 'Accidente no laboral');
    const resultado = await new AxeBuilder({ page }).withTags(configuracion).analyze();
    expect(
      resultado.violations.map(
        (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
      ),
    ).toEqual([]);
  });

  test('accidente no laboral: el enlace antiguo con una lectura sigue aplicándose, sin selector', async ({
    page,
    context,
  }) => {
    const registro = vigilar(page);
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenar(page, 'Total', 'Accidente no laboral');
    await page.getByLabel('Meses sin cotizar (lagunas)').fill('70');
    await page.getByRole('radio', { name: 'Justo antes del hecho causante' }).check();
    await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    const porDefecto = await pensionPrincipal(page).innerText();
    const enlaceDefecto = await copiarEnlace(page);
    // El enlace solo guarda lo que difiere del valor por defecto.
    expect(enlaceDefecto).not.toContain('lec=');
    expect(enlaceDefecto).toContain('or=anl');

    // Un enlace antiguo con «integrar» se aplica y da otro resultado, sin selector ni avisos.
    const nueva = await context.newPage();
    const registroNueva = vigilar(nueva);
    await nueva.goto(`${enlaceDefecto}&lec=incapacidad.lagunasAccidenteNoLaboral:integrar`);
    await esperarPagina(nueva);
    await verComoFormulario(nueva);
    await expect(nueva.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    await expect(nueva.locator('.tp-cifra-principal dd')).not.toHaveText(porDefecto);
    await expect(nueva.getByRole('group', { name: /^Cómo se lee:/ })).toHaveCount(0);
    await expect(nueva.getByText(/Se ha ignorado/)).toHaveCount(0);

    // El enlace antiguo con «sin-integrar» explícito (valor por defecto desde el 14-11-2026) da el resultado por defecto.
    const antiguo = await context.newPage();
    const registroAntiguo = vigilar(antiguo);
    await antiguo.goto(`${enlaceDefecto}&lec=incapacidad.lagunasAccidenteNoLaboral:sin-integrar`);
    await esperarPagina(antiguo);
    await verComoFormulario(antiguo);
    await expect(antiguo.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    await expect(antiguo.locator('.tp-cifra-principal dd')).toHaveText(porDefecto);
    await expect(antiguo.getByText(/Se ha ignorado/)).toHaveCount(0);
    for (const r of [registro, registroNueva, registroAntiguo]) {
      expect(r.errores, 'errores de consola').toEqual([]);
      expect(r.externas, 'peticiones externas').toEqual([]);
    }
  });

  test.describe('accidente de trabajo y enfermedad profesional: base reguladora introducida', () => {
    const base = (page: Page) => page.getByLabel('Base reguladora mensual (€)', { exact: true });

    test('flujo completo con enlace: se calcula con la base introducida y el enlace la conserva', async ({
      page,
      context,
    }) => {
      const registro = vigilar(page);
      await page.goto(url('/tu-pension'));
      await esperarPagina(page);
      await verComoFormulario(page);
      await rellenar(page, 'Total', 'Accidente de trabajo');
      await expect(base(page)).toBeVisible();
      await expect(page.getByText(/Esta web no calcula la base reguladora/)).toBeVisible();
      await expect(page.getByText(/la que figura en tu resolución/i)).toBeVisible();
      // Sin la base reguladora no se calcula y el error está en el campo.
      await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
      await expect(
        page.getByText('Escribe la base reguladora mensual, en euros.').first(),
      ).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toHaveCount(0);
      await base(page).fill('2500');
      await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
      await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
      // Cálculo a mano: el 55 % de 2.500 euros.
      await expect(pensionPrincipal(page)).toHaveText('1.375,00 €');
      await expect(page.getByText('Base reguladora (la que has introducido)')).toBeVisible();
      await expect(page.getByText(/no la calcula: usa la que has introducido/)).toBeVisible();
      const enlace = await copiarEnlace(page);
      expect(enlace).toContain('or=at');
      expect(enlace).toContain('br=2500');
      const nueva = await context.newPage();
      const registroNueva = vigilar(nueva);
      await nueva.goto(enlace);
      await esperarPagina(nueva);
      await verComoFormulario(nueva);
      await expect(
        nueva.getByRole('radio', { name: 'Accidente de trabajo', exact: true }),
      ).toBeChecked();
      await expect(base(nueva)).toHaveValue('2500');
      await expect(nueva.locator('.tp-cifra-principal dd')).toHaveText('1.375,00 €');
      for (const r of [registro, registroNueva]) {
        expect(r.errores, 'errores de consola').toEqual([]);
        expect(r.externas, 'peticiones externas').toEqual([]);
      }
    });

    test('enfermedad profesional absoluta y accidente de trabajo parcial', async ({ page }) => {
      await page.goto(url('/tu-pension'));
      await esperarPagina(page);
      await verComoFormulario(page);
      await rellenar(page, 'Absoluta', 'Enfermedad profesional');
      await base(page).fill('2500');
      await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
      await expect(pensionPrincipal(page)).toHaveText('2.500,00 €');
      await page.getByRole('radio', { name: 'Parcial', exact: true }).check();
      await expect(
        page.getByText(/base reguladora mensual de la incapacidad temporal/i).first(),
      ).toBeVisible();
      await page.getByRole('radio', { name: 'Accidente de trabajo', exact: true }).check();
      await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
      await expect(
        page.getByRole('term').filter({ hasText: 'Cantidad a tanto alzado (pago único)' }),
      ).toBeVisible();
      await expect(pensionPrincipal(page)).toHaveText('60.000,00 €');
    });

    test('con origen común el campo no aparece', async ({ page }) => {
      await page.goto(url('/tu-pension'));
      await esperarPagina(page);
      await verComoFormulario(page);
      await rellenar(page);
      await expect(base(page)).toHaveCount(0);
    });
  });

  test('sin nota de «lecturas de jubilación» en incapacidad (fase RV3)', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await page.getByRole('radio', { name: 'Incapacidad permanente' }).check();
    await expect(page.getByText('Qué lecturas de jubilación se aplican aquí')).toHaveCount(0);
    await expect(page.locator('details.tp-jubilacion-aplicada')).toHaveCount(0);
    const configuracion = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
    const axe = await new AxeBuilder({ page }).withTags(configuracion).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test('axe sin violaciones con origen profesional: formulario con la base reguladora y resultado', async ({
    page,
  }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await verComoFormulario(page);
    await rellenar(page, 'Total', 'Accidente de trabajo');
    await page.getByLabel('Base reguladora mensual (€)', { exact: true }).fill('2500');
    const configuracion = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
    const formulario = await new AxeBuilder({ page }).withTags(configuracion).analyze();
    expect(formulario.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    await page.getByRole('button', { name: 'Calcular mi pensión' }).click();
    await expect(page.getByRole('heading', { name: 'Tu pensión estimada' })).toBeVisible();
    const resultado = await new AxeBuilder({ page }).withTags(configuracion).analyze();
    expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});
