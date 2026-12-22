/**
 * Fase UX7: en móvil, ningún rótulo de un gráfico tapa una línea, una barra u otro rótulo, ni se sale de
 * la pantalla, con cualquier opción de los selectores y de las pestañas.
 */
import { expect, test, type Page } from '@playwright/test';
import { SECCIONES } from '../src/modules/secciones.ts';
import { esperarPagina, url } from './utilidades.ts';

/** Anchos (px): el móvil de las demás pruebas y el más estrecho que admite el diseño. */
const ANCHOS = [390, 360] as const;

/** Rótulos que pisan algo en los gráficos que se ven, como «gráfico | rótulo | qué pisa». */
async function solapes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const salida: string[] = [];
    for (const svg of document.querySelectorAll('.grafico-lienzo svg[role="img"]')) {
      if (svg.getBoundingClientRect().width === 0) continue;
      const grafico = svg.getAttribute('aria-label') ?? '';
      const lineas: { x: number; y: number }[] = [];
      for (const trazo of svg.querySelectorAll('path')) {
        const estilo = getComputedStyle(trazo);
        const matriz = trazo.getScreenCTM();
        const largo = trazo.getTotalLength();
        if (estilo.fill !== 'none' || estilo.stroke === 'none' || !matriz || largo < 12) continue;
        for (let l = 0; l <= largo; l += 1.5)
          lineas.push(trazo.getPointAtLength(l).matrixTransform(matriz));
      }
      for (const punto of svg.querySelectorAll('circle')) {
        const c = punto.getBoundingClientRect();
        lineas.push({ x: c.x + c.width / 2, y: c.y + c.height / 2 });
      }
      const barras = [...svg.querySelectorAll('rect')]
        .filter((r) => Number(getComputedStyle(r).fillOpacity) > 0.9)
        .map((r) => r.getBoundingClientRect());
      const rotulos = [...svg.querySelectorAll('text')].flatMap((texto) => {
        const partes = texto.querySelectorAll('tspan');
        return [...(partes.length > 0 ? partes : [texto])].flatMap((e) => {
          const caja = e.getBoundingClientRect();
          const rotulo = e.textContent;
          return caja.width === 0 || rotulo.trim() === '' ? [] : [{ texto, rotulo, caja }];
        });
      });
      for (const { texto, rotulo, caja } of rotulos) {
        // Las letras ocupan algo menos que su caja.
        const x0 = caja.left + 1;
        const x1 = caja.right - 1;
        const y0 = caja.top + 3;
        const y1 = caja.bottom - 3;
        const pisa = (c: DOMRect) => c.right > x0 && c.left < x1 && c.bottom > y0 && c.top < y1;
        const anotar = (que: string) => salida.push(`${grafico} | ${rotulo} | ${que}`);
        if (lineas.some((p) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1)) anotar('una línea');
        if (barras.some(pisa)) anotar('una barra');
        if (caja.left < -1 || caja.right > window.innerWidth + 1) anotar('el borde');
        const otro = rotulos.find(
          (o) =>
            o.texto !== texto &&
            o.caja.right > x0 &&
            o.caja.left < x1 &&
            o.caja.bottom - 3 > y0 &&
            o.caja.top + 3 < y1,
        );
        if (otro !== undefined) anotar(`el rótulo «${otro.rotulo}»`);
      }
    }
    return salida;
  });
}

test.describe('rótulos de los gráficos en móvil', () => {
  for (const { slug } of SECCIONES) {
    test(`/${slug}: ninguno tapa nada, con ninguna opción`, async ({ page }, info) => {
      test.skip(info.project.name !== 'movil', 'solo en móvil');
      test.slow();
      // Los bloques diferidos se cargan de golpe.
      await page.addInitScript(() => {
        delete (window as { IntersectionObserver?: unknown }).IntersectionObserver;
      });
      const encontrados = new Set<string>();
      for (const ancho of ANCHOS) {
        await page.setViewportSize({ width: ancho, height: 844 });
        await page.goto('about:blank');
        await page.goto(url(`/${slug}`));
        await esperarPagina(page);
        await page.waitForLoadState('networkidle');
        const mirar = async () => {
          for (const s of await solapes(page)) encontrados.add(`${String(ancho)} px | ${s}`);
        };
        await mirar();
        const opciones = page.locator(
          'main input[type="radio"], main [role="tab"], main button[aria-pressed]',
        );
        const total = await opciones.count();
        for (let i = 0; i < total; i++) {
          const pulsado = await opciones.nth(i).evaluate(
            (e: HTMLElement) => {
              (e.closest('label') ?? e).click();
              return true;
            },
            undefined,
            { timeout: 5000 },
          );
          expect(pulsado).toBe(true);
          await page.evaluate(
            () => new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo))),
          );
          await mirar();
        }
      }
      expect([...encontrados]).toEqual([]);
    });
  }
});
