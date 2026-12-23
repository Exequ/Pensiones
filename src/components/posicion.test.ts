import { afterEach, describe, expect, it, vi } from 'vitest';
import { elementoDe, huellaDe, iniciarPosicion, leerPosicion } from './posicion';

const PAGINA =
  '<main id="contenido"><h1>Título</h1><section><p>Uno 12</p><details><summary>Más</summary><p>Dos</p></details></section></main>';

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('volver al mismo punto al refrescar', () => {
  it('encuentra el mismo elemento en la página recargada, aunque cambien sus cifras', () => {
    document.body.innerHTML = PAGINA;
    const raiz = document.getElementById('contenido')!;
    const huella = huellaDe(raiz.querySelector('p')!, raiz);
    document.body.innerHTML = PAGINA.replace('Uno 12', 'Uno 13');
    const nueva = document.getElementById('contenido')!;
    expect(elementoDe(huella, nueva)).toBe(nueva.querySelector('p'));
    // Si en su sitio hay otra cosa, no se da por bueno.
    document.body.innerHTML = PAGINA.replace('Uno 12', 'Otro');
    expect(elementoDe(huella, document.getElementById('contenido')!)).toBeNull();
  });

  it('guarda qué desplegables estaban abiertos', () => {
    document.body.innerHTML = PAGINA.replace('<details>', '<details open>');
    const p = leerPosicion()!;
    expect(p.abiertos).toHaveLength(1);
    expect(p.abiertos[0]?.etiqueta).toBe('DETAILS');
    document.body.innerHTML = PAGINA;
    expect(leerPosicion()?.abiertos).toEqual([]);
  });

  it('se fija primero en lo que está a la vista, no en lo que ha quedado por encima', () => {
    document.body.innerHTML = PAGINA;
    const alturas: Record<string, number> = { H1: -900, P: -10, SUMMARY: 200 };
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return { top: alturas[this.tagName] ?? 0, height: 20 } as DOMRect;
    });
    expect(leerPosicion()?.referencias.map((r) => [r.etiqueta, r.arriba])).toEqual([
      ['SUMMARY', 200],
      ['P', -10],
      ['P', -10],
      ['H1', -900],
    ]);
  });

  it('en una visita normal no toca el desplazamiento', () => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      { type: 'navigate' } as unknown as PerformanceEntry,
    ]);
    const mover = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const antes = window.history.scrollRestoration;
    iniciarPosicion();
    expect(window.history.scrollRestoration).toBe(antes);
    expect(mover).not.toHaveBeenCalled();
  });
});
