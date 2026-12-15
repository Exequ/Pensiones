/**
 * Contador de gasto público de la portada (fase RCG). Prueba propia del bloque: está antes de «Lo
 * esencial», muestra siempre Pensiones, Sanidad y Educación (sin desplegar), cada cifra sale del cálculo
 * del motor con los datos de /data, la cifra que cambia no la lee el lector de pantalla y no hay región
 * `aria-live`, el desplegable de definiciones está cerrado, y el texto no valora ni relativiza ni lleva
 * cifras escritas a mano.
 */
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frasesMetaEn } from '../../../scripts/lib/frases-meta.ts';
import { politicaEn } from '../../../scripts/lib/politica.ts';
import { relativizacionEn } from '../../../scripts/lib/relativizacion.ts';
import { valoracionesEn, veredictosEn } from '../../../scripts/lib/valoraciones.ts';
import { App } from '../../App';
import { eurosPorSegundo, gastoDesdeInicioDeMes } from '../../engine/contador-gasto';
import { formatearEuros, formatearNumero } from '../../engine/formato';
import { esperarDiferidos } from '../../test/diferidos';
import { INTERVALO_NORMAL_MS, INTERVALO_REDUCIDO_MS, intervaloActualizacion } from './useAhora';
import {
  comprobarObligatorias,
  datosContador,
  PARTIDAS_OBLIGATORIAS,
  codigoLegible,
} from './datos-contador';

const AHORA = Date.parse('2026-12-15T14:15:00Z');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: AHORA });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function bloque(): Promise<HTMLElement> {
  window.location.hash = '#/';
  const { container } = render(createElement(App));
  await esperarDiferidos(container);
  const seccion = container.querySelector<HTMLElement>('section.contador');
  if (seccion === null) throw new Error('La portada no tiene el contador de gasto');
  return seccion;
}

describe('datos del contador (fase RCG)', () => {
  it('Pensiones, Sanidad y Educación van las primeras y con gasto positivo', () => {
    const { partidas } = datosContador();
    expect(partidas.slice(0, 3).map((p) => p.id)).toEqual([...PARTIDAS_OBLIGATORIAS]);
    expect(partidas.map((p) => p.id)).toEqual([
      'pensiones',
      'sanidad',
      'educacion',
      'defensa',
      'transporte',
      'idi',
      'deuda',
    ]);
    for (const p of partidas) {
      expect(p.gastoAnualMillones, p.id).toBeGreaterThan(0);
      expect(p.datos.length, p.id).toBeGreaterThan(0);
    }
  });

  it('el contador no se publica si falta Pensiones, Sanidad o Educación', () => {
    const { partidas } = datosContador();
    expect(() => {
      comprobarObligatorias(partidas);
    }).not.toThrow();
    for (const id of PARTIDAS_OBLIGATORIAS) {
      expect(() => {
        comprobarObligatorias(partidas.filter((p) => p.id !== id));
      }, id).toThrow();
    }
    expect(() => {
      comprobarObligatorias(
        partidas.map((p) => (p.id === 'sanidad' ? { ...p, gastoAnualMillones: 0 } : p)),
      );
    }).toThrow();
  });

  it('Pensiones suma las pensiones contributivas con mínimos, Clases Pasivas y no contributivas (sin transferencias)', () => {
    const d = datosContador();
    const pensiones = d.partidas[0]!;
    expect(d.componentesPensiones).toHaveLength(4);
    expect(d.componentesPensiones.map((c) => c.nombre).join(' ')).not.toMatch(/transferencia/i);
    expect(d.componentesPensiones.reduce((a, c) => a + c.millones, 0)).toBeCloseTo(
      pensiones.gastoAnualMillones,
      6,
    );
    // Ejecución de la Seguridad Social de 2025 (suma de pensiones, complemento a mínimos y no
    // contributivas) y Clases Pasivas de 2025, en millones de euros.
    expect(pensiones.anio).toBe(2025);
    expect(pensiones.gastoAnualMillones).toBeCloseTo(
      182_513.98 + 8_706.91 + 23_383.81 + (12_259.58 - 8_706.91),
      1,
    );
  });

  it('el gasto de la COFOG es el último año con dato de cada serie, y I+D suma las diez subfunciones', () => {
    const d = datosContador();
    const sanidad = d.partidas.find((p) => p.id === 'sanidad')!;
    expect(sanidad.anio).toBe(2024);
    expect(sanidad.gastoAnualMillones).toBeCloseTo(102_942, 6);
    const idi = d.partidas.find((p) => p.id === 'idi')!;
    expect(idi.datos).toHaveLength(10);
    expect(d.subfuncionesIdi.map((s) => s.codigo)).toEqual([
      '01.4',
      '02.4',
      '03.5',
      '04.8',
      '05.5',
      '06.5',
      '07.5',
      '08.5',
      '09.7',
      '10.8',
    ]);
    // 2024: 8.513 + 712 + 2 + 5.485 + 597 + 185 + 4.713 + 175 + 1.397 + 5 millones de euros.
    expect(idi.gastoAnualMillones).toBeCloseTo(21_784, 6);
  });

  it('da el código legible de una división y de un grupo', () => {
    expect(codigoLegible('GF07')).toBe('07');
    expect(codigoLegible('GF0405')).toBe('04.5');
  });
});

describe('contador de gasto de la portada (fase RCG)', () => {
  it('está antes de «Lo esencial» y del índice, con Pensiones, Sanidad y Educación a la vista', async () => {
    const seccion = await bloque();
    const esencial = seccion.ownerDocument.querySelector('section.esencial');
    expect(esencial).not.toBeNull();
    expect(
      seccion.compareDocumentPosition(esencial!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(seccion.closest('details')).toBeNull();
    const filas = [...seccion.querySelectorAll<HTMLElement>('li.contador-partida')];
    expect(filas.map((f) => f.querySelector('h3')?.textContent)).toEqual([
      'Pensiones',
      'Sanidad',
      'Educación',
      'Defensa',
      'Transporte',
      'I+D',
      'Intereses de la deuda',
    ]);
    for (const f of filas.slice(0, 3)) expect(f.closest('details')).toBeNull();
    expect(seccion.querySelector('h2')?.textContent).toBe('Gasto público desde el 1 de diciembre');
  }, 60000);

  it('cada cifra sale del motor, va con aria-hidden y su ritmo está en texto estático, sin aria-live', async () => {
    const seccion = await bloque();
    const { partidas } = datosContador();
    for (const p of partidas) {
      const fila = seccion.querySelector<HTMLElement>(`li[data-partida="${p.id}"]`)!;
      const cifra = fila.querySelector<HTMLElement>('.contador-cifra')!;
      expect(cifra.getAttribute('aria-hidden')).toBe('true');
      expect(cifra.getAttribute('data-valor')).toBe(
        formatearEuros(Math.floor(gastoDesdeInicioDeMes(p.gastoAnualMillones, p.anio, AHORA))),
      );
      expect(fila.querySelector('.contador-ritmo')?.textContent).toBe(
        `${formatearNumero(eurosPorSegundo(p.gastoAnualMillones, p.anio), { decimales: 0 })} euros por segundo, al ritmo de ${String(p.anio)}`,
      );
      expect(fila.querySelector('.linea-fuente-boton'), p.id).not.toBeNull();
    }
    expect(seccion.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
  }, 60000);

  it('el desplegable «Definiciones y límites» está cerrado y reúne las definiciones de cada partida', async () => {
    const seccion = await bloque();
    const desplegables = seccion.querySelectorAll('details[data-plegable]');
    expect(desplegables).toHaveLength(1);
    const d = desplegables[0] as HTMLDetailsElement;
    expect(d.open).toBe(false);
    expect(d.querySelector('summary')?.textContent).toBe('Definiciones y límites');
    const texto = d.textContent;
    for (const titulo of [
      'Cómo se calcula',
      'Pensiones',
      'Sanidad y Educación',
      'Defensa',
      'Transporte',
      'I+D',
      'Intereses de la deuda',
    ]) {
      expect(texto, titulo).toContain(titulo);
    }
    expect(texto).toContain('más alto');
    expect(texto).toContain('OTAN');
    expect(texto).toContain('no son un gasto más');
    expect(texto).toContain('lo contaría dos veces');
    expect(texto).toContain('las comunidades autónomas');
    expect(texto).toContain('infraestructuras');
    // Tabla con las siete partidas.
    expect(d.querySelectorAll('table')).toHaveLength(2);
    expect(d.querySelectorAll('table')[0]!.querySelectorAll('tbody tr')).toHaveLength(7);
  }, 60000);

  it('no nombra partidos ni términos electorales, ni valora, ni relativiza', async () => {
    const texto = (await bloque()).textContent;
    expect(politicaEn(texto)).toEqual([]);
    expect(valoracionesEn(texto)).toEqual([]);
    expect(veredictosEn(texto)).toEqual([]);
    expect(relativizacionEn(texto).map((h) => h.contexto)).toEqual([]);
    expect(frasesMetaEn(texto).map((h) => h.contexto)).toEqual([]);
  }, 60000);
});

describe('ritmo de actualización y animación (fase RCG2)', () => {
  it('se actualiza cada cinco segundos y cada diez con movimiento reducido', () => {
    expect(INTERVALO_NORMAL_MS).toBe(5000);
    expect(INTERVALO_REDUCIDO_MS).toBe(10_000);
    expect(intervaloActualizacion(false)).toBe(INTERVALO_NORMAL_MS);
    expect(intervaloActualizacion(true)).toBe(INTERVALO_REDUCIDO_MS);
  });

  it('cada cifra son dígitos en tiras 0-9 con separadores fijos, sin animación al pintar', async () => {
    const seccion = await bloque();
    const cifra = seccion.querySelector<HTMLElement>('[data-contador="pensiones"]')!;
    const texto = cifra.getAttribute('data-valor')!;
    expect(cifra.querySelectorAll('.rodillo-ventana')).toHaveLength(
      texto.replace(/\D/g, '').length,
    );
    expect(cifra.querySelector('.rodillo-fijo')?.textContent).toBe('.');
    expect(typeof cifra.getAnimations === 'function' ? cifra.getAnimations() : []).toHaveLength(0);
  }, 60000);

  it('el desplegable explica que I+D se solapa con otras partidas, con sus importes', async () => {
    const seccion = await bloque();
    const { idiEnOtrasPartidas: s } = datosContador();
    const texto = seccion.textContent;
    expect(texto).toContain('Las filas se solapan y no se suman');
    expect(texto).toContain(formatearNumero(s.sanidad, { decimales: 0 }));
    expect(texto).toContain(formatearNumero(s.defensa, { decimales: 0 }));
  }, 60000);
});
