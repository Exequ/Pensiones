/**
 * Fase R17b: accesibilidad, móvil y teclado en las catorce rutas de la web.
 *
 * - axe (WCAG 2.0, 2.1 y 2.2 A/AA y buenas prácticas) en cada ruta, en el estado inicial y con todos
 *   los desplegables abiertos, a 1360 px (proyecto «escritorio») y a 360 px (proyecto «movil»).
 * - Móvil (360, 390 y 768 px, con todo abierto): sin desbordes horizontales, objetivos táctiles de al
 *   menos 24 × 24 px (salvo enlaces dentro de un texto, excepción de WCAG 2.5.8) y toda tabla más
 *   ancha que su sitio con región, foco por teclado e indicación visible.
 * - Teclado: los desplegables (también anidados) se abren y se cierran con Intro y Espacio, el foco
 *   se ve (contorno de 3 px) y el tabulador sigue el orden del documento; el nombre accesible y el
 *   estado (plegado o desplegado) llegan al árbol de accesibilidad.
 * - Anclas: un enlace a contenido plegado lo abre y lleva el foco al destino.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  abrirIndice,
  abrirPlegables,
  esperarPagina,
  url,
  vigilar,
  abrirDesplegablesYTablas,
} from './utilidades.ts';
import { SECCIONES } from '../src/modules/secciones.ts';

const RUTAS_R17B = ['/', ...SECCIONES.map((s) => `/${s.slug}`), '/fuentes'] as const;

/** Recorre la página hasta el final para que se carguen los apartados diferidos y vuelve arriba. */
async function recorrer(page: Page): Promise<void> {
  for (let i = 0; i < 300; i += 1) {
    const fin = await page.evaluate(async () => {
      // Sin desplazamiento suave (`scroll-behavior: smooth`): cada paso debe llegar de verdad.
      window.scrollBy({ top: window.innerHeight, behavior: 'instant' });
      // Dos fotogramas por paso: el observador de los apartados diferidos solo mira al pintar.
      await new Promise((listo) => {
        requestAnimationFrame(() => requestAnimationFrame(listo));
      });
      return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    });
    if (fin) break;
  }
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/^Cargando /)).toHaveCount(0);
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

/** Abre todos los desplegables, también los que aparecen al cargar lo diferido. */
async function abrirTodo(page: Page): Promise<void> {
  await abrirPlegables(page);
  await abrirDesplegablesYTablas(page);
  await recorrer(page);
  await abrirPlegables(page);
  await abrirDesplegablesYTablas(page);
}

/**
 * Repite una comprobación con cada pestaña de la página a la vista (fase UX8d); si no las tiene, una vez.
 * Lo que está en una pestaña cerrada no se ve ni se puede medir.
 */
async function enCadaPestana(page: Page, comprobar: (nombre: string) => Promise<void>) {
  const ids = await page.evaluate(() =>
    [...document.querySelectorAll('[role="tabpanel"][data-panel-pestana]')].map(
      (p) => p.getAttribute('aria-labelledby') ?? '',
    ),
  );
  if (ids.length === 0) await comprobar('');
  for (const id of ids) {
    const pestana = page.locator(`#${id}`);
    await pestana.click();
    await expect(pestana).toHaveAttribute('aria-selected', 'true');
    await comprobar(id);
  }
}

async function infraccionesAxe(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return r.violations.map(
    (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

/** Desbordes, objetivos táctiles pequeños y tablas desplazables sin región o sin indicación. */
async function problemasMovil(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const salida: string[] = [];
    const raiz = document.documentElement;
    const ancho = raiz.clientWidth;
    if (raiz.scrollWidth > ancho) salida.push(`documento: ${raiz.scrollWidth} > ${ancho}`);
    const enDesplazable = (el: Element): boolean => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if (o === 'auto' || o === 'scroll') return true;
      }
      return false;
    };
    const describir = (el: Element): string =>
      `${el.tagName.toLowerCase()} «${el.textContent.trim().slice(0, 50)}»`;
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('.visualmente-oculto, .saltar-al-contenido, dialog')) continue;
      const caja = el.getBoundingClientRect();
      if (caja.width === 0 || caja.height === 0) continue;
      if ((caja.right > ancho + 1 || caja.left < -1) && !enDesplazable(el))
        salida.push(`fuera de la pantalla: ${describir(el)}`);
    }
    for (const el of document.querySelectorAll(
      'a[href], button, summary, input, select, textarea, [tabindex="0"]',
    )) {
      if (el.closest('.visualmente-oculto, .saltar-al-contenido, dialog')) continue;
      const caja = el.getBoundingClientRect();
      if (caja.width === 0 || caja.height === 0) continue;
      if (caja.width >= 24 && caja.height >= 24) continue;
      const enTexto =
        el.tagName === 'A' &&
        getComputedStyle(el).display === 'inline' &&
        (el.parentElement?.textContent.trim().length ?? 0) > el.textContent.trim().length + 3;
      if (!enTexto)
        salida.push(
          `objetivo de ${Math.round(caja.width)} × ${Math.round(caja.height)} px: ${describir(el)}`,
        );
    }
    for (const el of document.querySelectorAll<HTMLElement>('.tabla-datos-desplazable')) {
      if (!el.checkVisibility() || el.scrollWidth <= el.clientWidth + 1) continue;
      if (el.getAttribute('role') !== 'region' || el.tabIndex !== 0)
        salida.push(`tabla desplazable sin región ni foco: ${describir(el)}`);
      const aviso = document.getElementById(el.getAttribute('aria-describedby') ?? '');
      if (aviso === null || aviso.getBoundingClientRect().height === 0)
        salida.push(`tabla desplazable sin indicación: ${describir(el)}`);
    }
    return salida;
  });
}

test.describe('accesibilidad en todas las rutas (fase R17b)', () => {
  for (const ruta of RUTAS_R17B) {
    for (const estado of ['inicial', 'desplegables abiertos'] as const) {
      test(`${ruta}, ${estado}: axe sin infracciones (WCAG AA y buenas prácticas)`, async ({
        page,
      }, informacion) => {
        test.setTimeout(240_000);
        if (informacion.project.name === 'movil')
          await page.setViewportSize({ width: 360, height: 800 });
        const registro = vigilar(page);
        await page.goto(url(ruta));
        await esperarPagina(page);
        await recorrer(page);
        if (estado === 'desplegables abiertos') await abrirTodo(page);
        await enCadaPestana(page, async (nombre) => {
          expect(await infraccionesAxe(page), nombre).toEqual([]);
        });
        expect(registro.errores).toEqual([]);
        expect(registro.externas).toEqual([]);
      });
    }

    test(`${ruta}: a 360, 390 y 768 px sin desbordes, con objetivos táctiles y tablas desplazables bien señaladas`, async ({
      page,
    }, informacion) => {
      test.skip(informacion.project.name !== 'movil', 'Revisión móvil: solo en el proyecto móvil.');
      test.setTimeout(240_000);
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(url(ruta));
      await esperarPagina(page);
      await abrirTodo(page);
      await enCadaPestana(page, async (nombre) => {
        for (const ancho of [360, 390, 768]) {
          await page.setViewportSize({ width: ancho, height: 800 });
          // Los gráficos se vuelven a dibujar con el ancho nuevo.
          await page.waitForTimeout(300);
          expect(await problemasMovil(page), `${ruta} ${nombre} a ${String(ancho)} px`).toEqual([]);
        }
      });
    });
  }
});

test.describe('teclado y lectores de pantalla en los desplegables (fase R17b)', () => {
  test('«Cómo leerlo» de un gráfico: nombre y estado en el árbol de accesibilidad, Intro y Espacio', async ({
    page,
  }) => {
    await page.goto(url('/financiacion-y-deficit'));
    await esperarPagina(page);
    const plegable = page.locator('details[data-plegable]').first();
    const resumen = plegable.locator(':scope > summary');
    const estado = async () => {
      const cdp = await page.context().newCDPSession(page);
      const id = await resumen.evaluate((el) => {
        el.setAttribute('data-sonda-r17b', '');
        return '[data-sonda-r17b]';
      });
      const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: id });
      const { nodes } = await cdp.send('Accessibility.getPartialAXTree', {
        nodeId,
        fetchRelatives: false,
      });
      await resumen.evaluate((el) => {
        el.removeAttribute('data-sonda-r17b');
      });
      const nodo = nodes[0];
      return {
        nombre: String(nodo?.name?.value ?? ''),
        expandido: nodo?.properties?.find((p) => p.name === 'expanded')?.value.value as unknown,
      };
    };
    const texto = (await resumen.textContent())?.trim() ?? '';
    expect(texto).not.toBe('');
    expect(await estado()).toEqual({ nombre: texto, expandido: false });
    await resumen.focus();
    const contorno = await resumen.evaluate((el) => ({
      ancho: parseFloat(getComputedStyle(el).outlineWidth),
      estilo: getComputedStyle(el).outlineStyle,
    }));
    expect(contorno.ancho).toBeGreaterThanOrEqual(3);
    expect(contorno.estilo).not.toBe('none');
    await page.keyboard.press('Enter');
    expect(await estado()).toEqual({ nombre: texto, expandido: true });
    await page.keyboard.press('Space');
    expect(await estado()).toEqual({ nombre: texto, expandido: false });
  });

  test('desplegables anidados de «Reformas»: el tabulador entra en orden y cada uno se abre y cierra por separado', async ({
    page,
  }) => {
    // Se ve una ficha cada vez (fase UX8b): se abre una con tablas dentro de su desplegable.
    await page.goto(url('/reformas?norma=ley-27-2011'));
    await esperarPagina(page);
    // El primer desplegable a la vista que contiene otro desplegable.
    const externo = page
      .locator('details[data-plegable]')
      .filter({ has: page.locator('details') })
      .filter({ visible: true })
      .first();
    const resumenExterno = externo.locator(':scope > summary');
    await resumenExterno.scrollIntoViewIfNeeded();
    await resumenExterno.focus();
    await page.keyboard.press('Enter');
    await expect(externo).toHaveAttribute('open', '');
    const interno = externo.locator('details').first();
    const resumenInterno = interno.locator(':scope > summary');
    // Tabulador: del resumen externo se llega al interno pasando solo por lo que hay entre ambos.
    // Posición del resumen interno entre los elementos enfocables visibles del desplegable externo
    // (el primero es el propio resumen externo): son las pulsaciones del tabulador que hacen falta.
    const pasos = await externo.evaluate((el) => {
      const lista = [
        ...el.querySelectorAll<HTMLElement>(
          'a[href], button, summary, input, select, [tabindex="0"]',
        ),
      ].filter((x) => x.getClientRects().length > 0);
      return lista.indexOf(
        el.querySelector<HTMLElement>(':scope details > summary') as HTMLElement,
      );
    });
    expect(pasos).toBeGreaterThan(0);
    for (let i = 0; i < pasos; i += 1) await page.keyboard.press('Tab');
    await expect(resumenInterno).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(interno).toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(interno).not.toHaveAttribute('open', '');
    await expect(externo).toHaveAttribute('open', '');
    // Mayúsculas + Tab vuelve hacia atrás en el mismo orden.
    for (let i = 0; i < pasos; i += 1) await page.keyboard.press('Shift+Tab');
    await expect(resumenExterno).toBeFocused();
    await page.keyboard.press('Space');
    await expect(externo).not.toHaveAttribute('open', '');
  });

  test('«Mitos y realidades»: «Definiciones y límites» con subtítulos de nivel 3 bajo el título de la tarjeta', async ({
    page,
  }) => {
    await page.goto(url('/mitos-y-realidades'));
    await esperarPagina(page);
    const tarjeta = page.locator('section.mito').first();
    await tarjeta.locator('h2 > button').click();
    const plegable = tarjeta.locator('details.mito-detalle');
    await plegable.locator(':scope > summary').focus();
    await page.keyboard.press('Enter');
    await expect(plegable).toHaveAttribute('open', '');
    const niveles = await tarjeta.evaluate((el) =>
      [...el.querySelectorAll('h2, h3, h4, h5, h6')]
        .filter((h) => h.getClientRects().length > 0)
        .map((h) => Number(h.tagName.slice(1))),
    );
    expect(niveles[0]).toBe(2);
    for (let i = 1; i < niveles.length; i += 1)
      expect(niveles[i]! - niveles[i - 1]!).toBeLessThanOrEqual(1);
  });
});

test.describe('anclas y enlaces compartibles (fase R17b)', () => {
  test('«Cómo se calcula»: el enlace a una interpretación abre lo que la contiene y le pasa el foco', async ({
    page,
  }) => {
    await page.goto(url('/como-se-calcula'));
    await esperarPagina(page);
    // El enlace puede estar plegado (fuera del árbol de accesibilidad): se busca por su texto y se abre
    // lo que lo contiene, como haría quien lee.
    const enlace = page.locator('a', { hasText: 'ver la interpretación' }).first();
    await enlace.evaluate((el) => {
      for (let p = el.parentElement; p; p = p.parentElement)
        if (p instanceof HTMLDetailsElement) p.open = true;
    });
    await enlace.scrollIntoViewIfNeeded();
    await enlace.focus();
    await page.keyboard.press('Enter');
    const destino = page.locator(':focus');
    await expect(destino).toHaveCount(1);
    expect(await destino.evaluate((el) => /^h[1-6]$/i.test(el.tagName))).toBe(true);
    await expect(destino).toBeInViewport();
    // Todo lo que contiene el destino está abierto.
    expect(
      await destino.evaluate((el) => {
        for (let p = el.parentElement; p; p = p.parentElement)
          if (p instanceof HTMLDetailsElement && !p.open) return false;
        return true;
      }),
    ).toBe(true);
    await expect(page).toHaveURL(/#\/como-se-calcula$/);
  });

  test('«Mitos y realidades»: el índice de afirmaciones lleva el foco al título de la tarjeta', async ({
    page,
  }) => {
    await page.goto(url('/mitos-y-realidades'));
    await esperarPagina(page);
    // En ordenador, la barra del índice sale al bajar (fase UX8a).
    await page.locator('section.mito').last().scrollIntoViewIfNeeded();
    const indice = await abrirIndice(page, 'Afirmaciones');
    const enlaces = indice.getByRole('link');
    const ultimo = enlaces.last();
    const texto = (await ultimo.textContent())?.trim() ?? '';
    await ultimo.click();
    const titulo = page.getByRole('heading', { level: 2, name: texto });
    await expect(titulo).toBeFocused();
    await expect(titulo).toBeInViewport();
  });
});
