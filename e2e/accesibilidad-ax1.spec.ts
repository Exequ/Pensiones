/**
 * Fase AX1: lectores de pantalla, teclado y móvil, a 1360 px (proyecto «escritorio») y a 390 px
 * (proyecto «movil»). Completa `accesibilidad-r17b.spec.ts` (axe, desbordes, desplegables y anclas).
 *
 * - En cada ruta: un solo h1 y encabezados sin saltos de nivel; todo control, región, tabla e imagen
 *   con nombre; cada gráfico con su tabla; recorrido completo con el tabulador, con foco visible,
 *   dentro de la pantalla y sin nada que lo tape; diálogos de fuentes y de gráfico ampliado.
 * - Contador de gasto: nada de lo que lee un lector de pantalla cambia con el tiempo.
 * - Errores del formulario de «Calcula tu pensión»: el foco va al control con error.
 * - Portada: zonas de toque de 44 px.
 */
import { expect, test, type Page } from '@playwright/test';
import { esperarPagina, RUTAS, url } from './utilidades.ts';

/**
 * Recorre la página para que se carguen los apartados diferidos y vuelve arriba. Un bloque que carga
 * al acercarse puede quedar sin ver en un desplazamiento rápido y cargarse luego, en pleno recorrido
 * con el tabulador: por eso se va a cada bloque que siga vacío hasta que no quede ninguno.
 */
async function cargarTodo(page: Page): Promise<void> {
  for (let i = 0; i < 300; i += 1) {
    const fin = await page.evaluate(() => {
      window.scrollBy({ top: window.innerHeight, behavior: 'instant' });
      return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    });
    if (fin) break;
  }
  const vacios = page.locator('.mito-diferido:empty, .sistemas-diferida:empty');
  await expect
    .poll(
      async () => {
        const quedan = await vacios.count();
        if (quedan > 0)
          await vacios.first().evaluate((el) => {
            el.scrollIntoView({ block: 'center', behavior: 'instant' });
          });
        return quedan;
      },
      { timeout: 30_000 },
    )
    .toBe(0);
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/^Cargando /)).toHaveCount(0);
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

async function abrir(page: Page, ruta: string): Promise<void> {
  // Sin desplazamiento suave: cada paso del tabulador se comprueba ya en su sitio.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url(ruta));
  await esperarPagina(page);
  await cargarTodo(page);
}

/** Saltos de nivel entre los encabezados que se ven (y número de encabezados de nivel 1). */
async function encabezados(page: Page): Promise<{ saltos: string[]; h1: number }> {
  return page.evaluate(() => {
    const lista = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
      .filter((h) => h.checkVisibility())
      .map((h) => ({ nivel: Number(h.tagName.slice(1)), texto: h.textContent.trim() }));
    const saltos: string[] = [];
    let anterior = 0;
    for (const { nivel, texto } of lista) {
      if (nivel > anterior + 1)
        saltos.push(`h${String(anterior)} → h${String(nivel)} «${texto.slice(0, 60)}»`);
      if (texto === '') saltos.push(`h${String(nivel)} sin texto`);
      anterior = nivel;
    }
    return { saltos, h1: lista.filter((h) => h.nivel === 1).length };
  });
}

/** Nodos del árbol de accesibilidad que necesitan nombre y no lo tienen. */
async function sinNombre(page: Page): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  const CON_NOMBRE = new Set([
    'button',
    'link',
    'textbox',
    'combobox',
    'radio',
    'checkbox',
    'DisclosureTriangle',
    'region',
    'image',
    'table',
    'dialog',
    'navigation',
    'tab',
    'tablist',
    'tabpanel',
  ]);
  return nodes
    .filter((n) => !n.ignored && CON_NOMBRE.has(String(n.role?.value)))
    .filter((n) => String(n.name?.value ?? '').trim() === '')
    .map((n) => `${String(n.role?.value)} #${String(n.backendDOMNodeId)}`);
}

/** Gráficos sin tabla o sin nombre, y desplegables de gráficos cuyo nombre se repite. */
async function graficos(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const salida: string[] = [];
    for (const figura of document.querySelectorAll('figure.grafico')) {
      const titulo = figura.querySelector('figcaption')?.textContent.trim().slice(0, 60) ?? '';
      const svg = figura.querySelector('.grafico-lienzo svg');
      if (svg?.getAttribute('role') !== 'img' || !svg.getAttribute('aria-label'))
        salida.push(`gráfico sin nombre: ${titulo}`);
      if (!figura.querySelector('.grafico-datos table th[scope]'))
        salida.push(`gráfico sin tabla: ${titulo}`);
    }
    const nombres = new Map<string, number>();
    for (const s of document.querySelectorAll('.grafico-datos > summary')) {
      const nombre = s.getAttribute('aria-label') ?? s.textContent.trim();
      if (!nombre.startsWith(s.textContent.trim()))
        salida.push(`el nombre no empieza por el texto visible: ${nombre}`);
      nombres.set(nombre, (nombres.get(nombre) ?? 0) + 1);
    }
    for (const [nombre, veces] of nombres)
      if (veces > 1) salida.push(`${String(veces)} desplegables con el nombre «${nombre}»`);
    return salida;
  });
}

/**
 * Recorre toda la página con el tabulador y devuelve las paradas sin foco visible (3 px), fuera de la
 * pantalla o tapadas, y los controles a los que no se llega.
 */
async function recorridoDeTeclado(page: Page): Promise<{ problemas: string[]; paradas: number }> {
  const total = await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo({ top: 0, behavior: 'instant' });
    const controles = [
      ...document.querySelectorAll<HTMLElement>(
        'a[href], button, summary, input, select, textarea, [tabindex="0"]',
      ),
    ].filter(
      (el) =>
        el.checkVisibility({ visibilityProperty: true }) &&
        !el.matches(':disabled, [tabindex="-1"]') &&
        // De un grupo de botones de opción, el tabulador solo pasa por el marcado (o por uno).
        !el.matches('input[type="radio"]'),
    );
    controles.forEach((el, i) => (el.dataset['ax1'] = String(i)));
    return controles.length;
  });
  const vistos = new Set<string>();
  const problemas: string[] = [];
  for (let i = 0; i < total * 2 + 40 && vistos.size < total; i += 1) {
    await page.keyboard.press('Tab');
    const parada = await page.evaluate(() => {
      const el = document.activeElement;
      if (!(el instanceof HTMLElement) || el === document.body) return null;
      // Un botón de opción invisible muestra el foco en la píldora que lo sigue.
      const marcado =
        el.matches('input[type="radio"]') && el.nextElementSibling instanceof HTMLElement
          ? el.nextElementSibling
          : el;
      const estilo = getComputedStyle(marcado);
      const caja = marcado.getBoundingClientRect();
      const enPantalla =
        caja.bottom > 0 &&
        caja.top < window.innerHeight &&
        caja.right > 0 &&
        caja.left < window.innerWidth;
      const x = Math.min(Math.max(caja.left + Math.min(caja.width / 2, 20), 0), innerWidth - 1);
      const y = Math.min(Math.max(caja.top + Math.min(caja.height / 2, 10), 0), innerHeight - 1);
      const encima = enPantalla ? document.elementFromPoint(x, y) : null;
      const tapado =
        encima !== null &&
        !marcado.contains(encima) &&
        !encima.contains(marcado) &&
        !(el.closest('label')?.contains(encima) ?? false);
      const fallos = [
        estilo.outlineStyle === 'none' || parseFloat(estilo.outlineWidth) < 3
          ? 'sin foco visible'
          : '',
        enPantalla ? '' : 'fuera de la pantalla',
        tapado ? 'tapado' : '',
      ].filter(Boolean);
      return {
        id: el.dataset['ax1'],
        texto: `${el.tagName} «${(el.getAttribute('aria-label') ?? el.textContent).trim().slice(0, 50)}»`,
        fallos,
      };
    });
    if (!parada) continue;
    if (parada.fallos.length > 0) problemas.push(`${parada.texto}: ${parada.fallos.join(', ')}`);
    if (parada.id !== undefined) vistos.add(parada.id);
  }
  // Las pestañas inactivas se recorren con las flechas, no con el tabulador.
  const sinAlcanzar = await page.evaluate(
    (alcanzados) =>
      [...document.querySelectorAll<HTMLElement>('[data-ax1]')]
        .filter((el) => !alcanzados.includes(el.dataset['ax1'] ?? ''))
        .filter((el) => el.getAttribute('role') !== 'tab')
        .map((el) => `sin alcanzar: ${el.tagName} «${el.textContent.trim().slice(0, 50)}»`),
    [...vistos],
  );
  return { problemas: [...new Set([...problemas, ...sinAlcanzar])], paradas: vistos.size };
}

/** Abre un diálogo con el teclado y comprueba nombre, foco, ciclo del tabulador, Esc y vuelta. */
async function comprobarDialogo(page: Page, selector: string): Promise<void> {
  const boton = page.locator(`${selector}:visible`).first();
  if ((await boton.count()) === 0) return;
  await boton.focus();
  await page.keyboard.press('Enter');
  const dialogo = page.locator('dialog[open]').last();
  await expect(dialogo).toBeVisible();
  await expect(dialogo).toHaveAccessibleName(/\S/);
  await expect(dialogo.getByRole('button', { name: 'Cerrar' })).toBeFocused();
  expect(await dialogo.evaluate((d) => d.matches(':modal'))).toBe(true);
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    expect(await dialogo.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(boton).toBeFocused();
}

test.describe('fase AX1: lector de pantalla y teclado en todas las rutas', () => {
  for (const ruta of RUTAS.filter((r) => r !== '/diseno')) {
    test(`${ruta}: encabezados, nombres, gráficos, tabulador y diálogos`, async ({ page }) => {
      test.setTimeout(240_000);
      await abrir(page, ruta);
      expect(await encabezados(page)).toEqual({ saltos: [], h1: 1 });
      expect(await sinNombre(page)).toEqual([]);
      expect(await graficos(page)).toEqual([]);
      const { problemas, paradas } = await recorridoDeTeclado(page);
      expect(problemas).toEqual([]);
      expect(paradas).toBeGreaterThan(0);
      await comprobarDialogo(page, '.linea-fuente-boton');
      await comprobarDialogo(page, '.grafico-ampliar');
      // Con todo desplegado, los encabezados y los nombres siguen bien.
      await page.evaluate(() => {
        for (const d of document.querySelectorAll('details')) d.open = true;
      });
      await cargarTodo(page);
      expect((await encabezados(page)).saltos).toEqual([]);
      expect(await sinNombre(page)).toEqual([]);
    });
  }
});

test.describe('fase AX1: contador de gasto', () => {
  test('lo que lee un lector de pantalla no cambia mientras el contador avanza', async ({
    page,
  }) => {
    const hora = Date.parse('2026-12-15T14:15:00Z');
    await page.clock.install({ time: hora });
    await page.goto(url('/'));
    await esperarPagina(page);
    const bloque = page.locator('section.contador');
    await expect(bloque).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.clock.pauseAt(hora + 30_000);
    await expect(
      bloque.locator('[aria-live], [role="status"], [role="alert"], output'),
    ).toHaveCount(0);
    const leidas = bloque.locator('.contador-al-abrir');
    await expect(leidas).toHaveCount(5);
    await expect(leidas.first()).toHaveText(/^Al abrir la página: [\d.]+\s€$/);
    const cifra = bloque.locator('[data-contador="pensiones"]');
    const antes = {
      arbol: await bloque.ariaSnapshot(),
      cifra: await cifra.getAttribute('data-valor'),
    };
    // Varias actualizaciones dentro del mismo minuto (el gráfico marca «hoy» por minutos).
    await page.clock.runFor(10_000);
    expect(await cifra.getAttribute('data-valor')).not.toBe(antes.cifra);
    expect(await bloque.ariaSnapshot()).toBe(antes.arbol);
  });
});

test.describe('fase AX1: errores del formulario', () => {
  test('si falta el sexo, el foco va a su primera opción, que lee el error', async ({ page }) => {
    await page.goto(url('/tu-pension'));
    await esperarPagina(page);
    await page.getByLabel('Mes de nacimiento').selectOption('3');
    await page.getByLabel('Año de nacimiento').fill('1960');
    await page.getByLabel('Mes de jubilación').selectOption('6');
    await page.getByLabel('Año de jubilación').fill('2027');
    await page.getByLabel(/^Base mensual de cotización/).fill('2000');
    await page.getByLabel('Mes de inicio de la cotización').selectOption('1');
    await page.getByLabel('Año de inicio de la cotización').fill('1985');
    const calcular = page.getByRole('button', { name: 'Calcular mi pensión' });
    await calcular.focus();
    await page.keyboard.press('Enter');
    const hombre = page.getByRole('radio', { name: 'Hombre' });
    await expect(hombre).toBeFocused();
    await expect(hombre).toHaveAccessibleDescription(/^Error: /);
    await expect(page.getByRole('alert')).toBeVisible();
    // Al elegirlo y volver a calcular, el foco va al resultado y la marca desaparece.
    await page.keyboard.press('Space');
    await calcular.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.tp-resultado > h2')).toBeFocused();
    await expect(page.locator('[data-no-valido]')).toHaveCount(0);
  });
});

test.describe('fase AX1: zonas de toque de la portada', () => {
  test('los enlaces del índice y de «Lo esencial» responden en 44 px de alto', async ({ page }) => {
    await abrir(page, '/');
    const pequenos = await page.evaluate(() => {
      const salida: string[] = [];
      for (const a of document.querySelectorAll('.indice-seccion a, .esencial-enlace a')) {
        a.scrollIntoView({ block: 'center', behavior: 'instant' });
        const caja = a.getClientRects()[0];
        if (!caja) continue;
        const x = caja.left + Math.min(caja.width / 2, 20);
        const centro = caja.top + caja.height / 2;
        for (const y of [centro - 21, centro + 21])
          if (!a.contains(document.elementFromPoint(x, y)))
            salida.push(`«${a.textContent.trim()}» a ${String(Math.round(y - centro))} px`);
      }
      return salida;
    });
    expect(pequenos).toEqual([]);
  });
});
