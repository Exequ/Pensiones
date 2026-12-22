/**
 * Contador de gasto público de la portada (fase RCG). Prueba propia del bloque: va tras «Lo esencial» y
 * «¿Por dónde empezar?» y antes del índice (fase UX4), cada partida es una barra con su cifra, muestra siempre Pensiones, Sanidad y Educación (sin desplegar), cada cifra sale del cálculo
 * del motor con los datos de /data, la cifra que cambia no la lee el lector de pantalla y no hay región
 * `aria-live`, el desplegable de definiciones está cerrado, y el texto no valora ni relativiza ni lleva
 * cifras escritas a mano.
 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frasesMetaEn } from '../../../scripts/lib/frases-meta.ts';
import { politicaEn } from '../../../scripts/lib/politica.ts';
import { relativizacionEn } from '../../../scripts/lib/relativizacion.ts';
import { valoracionesEn, veredictosEn } from '../../../scripts/lib/valoraciones.ts';
import { App } from '../../App';
import {
  anioEnMadrid,
  enMilesDeMillones,
  eurosPorSegundo,
  gastoAcumuladoEnAnio,
  gastoDesdeInicioDeAnio,
  gastoDesdeInicioDeMes,
  inicioDeAnio,
  largosDeBarra,
} from '../../engine/contador-gasto';
import { formatearEuros, formatearNumero } from '../../engine/formato';
import { esperarDiferidos } from '../../test/diferidos';
import { INTERVALO_NORMAL_MS, INTERVALO_REDUCIDO_MS, intervaloActualizacion } from './useAhora';
import {
  comprobarObligatorias,
  datosContador,
  PARTIDAS_OBLIGATORIAS,
  codigoLegible,
} from './datos-contador';

const AHORA = Date.parse('2026-12-28T14:15:00Z');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: AHORA });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function bloque(ruta = '#/'): Promise<HTMLElement> {
  window.location.hash = ruta;
  const { container } = render(createElement(App));
  await esperarDiferidos(container);
  const seccion = container.querySelector<HTMLElement>('section.contador');
  if (seccion === null) throw new Error('La portada no tiene el contador de gasto');
  return seccion;
}

const NOMBRES = ['Pensiones', 'Sanidad', 'Educación', 'Transporte', 'Defensa'];

describe('datos del contador (fase RCG, RCG3)', () => {
  it('quedan Pensiones, Sanidad, Educación, Transporte y Defensa, en ese orden y con gasto positivo', () => {
    const { partidas } = datosContador();
    expect(partidas.slice(0, 3).map((p) => p.id)).toEqual([...PARTIDAS_OBLIGATORIAS]);
    expect(partidas.map((p) => p.id)).toEqual([
      'pensiones',
      'sanidad',
      'educacion',
      'transporte',
      'defensa',
    ]);
    for (const p of partidas) {
      expect(p.gastoAnualMillones, p.id).toBeGreaterThan(0);
      expect(p.datos.length, p.id).toBeGreaterThan(0);
      expect(p.fuentes.length, p.id).toBeGreaterThan(0);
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

  it('el gasto de la COFOG es el último año con dato de cada serie', () => {
    const d = datosContador();
    const sanidad = d.partidas.find((p) => p.id === 'sanidad')!;
    expect(sanidad.anio).toBe(2024);
    expect(sanidad.gastoAnualMillones).toBeCloseTo(102_942, 6);
    expect(d.partidas.find((p) => p.id === 'transporte')!.gastoAnualMillones).toBeCloseTo(
      28_634,
      6,
    );
  });

  it('da el código legible de una división y de un grupo', () => {
    expect(codigoLegible('GF07')).toBe('07');
    expect(codigoLegible('GF0405')).toBe('04.5');
  });
});

describe('contador de gasto de la portada (fase RCG, RCG3)', () => {
  it('va tras «Lo esencial» y «¿Por dónde empezar?» y antes del índice, con Pensiones, Sanidad y Educación a la vista', async () => {
    const seccion = await bloque();
    const titulos = [...seccion.ownerDocument.querySelectorAll('main h2')].map((h) => h.id);
    expect(titulos).toEqual([
      'esencial-titulo',
      'titulo-puertas',
      'contador-titulo',
      'titulo-indice',
    ]);
    expect(seccion.closest('details')).toBeNull();
    const filas = [...seccion.querySelectorAll<HTMLElement>('li.contador-partida')];
    expect(filas.map((f) => f.querySelector('h3')?.textContent)).toEqual(NOMBRES);
    for (const f of filas.slice(0, 3)) expect(f.closest('details')).toBeNull();
    expect(seccion.querySelector('h2')?.textContent).toBe('Gasto público desde el 1 de enero');
  }, 60000);

  it('I+D y los intereses de la deuda ya no aparecen en ninguna parte del bloque', async () => {
    const seccion = await bloque();
    expect(seccion.querySelector('[data-partida="idi"], [data-partida="deuda"]')).toBeNull();
    const texto = seccion.textContent;
    expect(texto).not.toMatch(/I\+D/);
    expect(texto).not.toMatch(/[Ii]ntereses de la deuda/);
    expect(texto).not.toMatch(/se solapan/);
  }, 60000);

  it('por defecto cuenta desde el 1 de enero; cada cifra sale del motor, va con aria-hidden y su ritmo está en texto estático, sin aria-live', async () => {
    const seccion = await bloque();
    const { partidas } = datosContador();
    for (const p of partidas) {
      const fila = seccion.querySelector<HTMLElement>(`li[data-partida="${p.id}"]`)!;
      const cifra = fila.querySelector<HTMLElement>('.contador-cifra')!;
      expect(cifra.getAttribute('aria-hidden')).toBe('true');
      expect(cifra.getAttribute('data-valor')).toBe(
        formatearEuros(Math.floor(gastoDesdeInicioDeAnio(p.gastoAnualMillones, p.anio, AHORA))),
      );
      expect(fila.querySelector('.contador-ritmo')?.textContent).toBe(
        `${formatearNumero(eurosPorSegundo(p.gastoAnualMillones, p.anio), { decimales: 0 })} euros por segundo, al ritmo de ${String(p.anio)}`,
      );
    }
    expect(seccion.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
  }, 60000);

  it('con ?p=mes cuenta desde el día 1 del mes y cambia el título', async () => {
    const seccion = await bloque('#/?p=mes');
    const { partidas } = datosContador();
    expect(seccion.querySelector('h2')?.textContent).toBe('Gasto público desde el 1 de diciembre');
    for (const p of partidas) {
      const cifra = seccion.querySelector<HTMLElement>(`[data-contador="${p.id}"]`)!;
      expect(cifra.getAttribute('data-valor')).toBe(
        formatearEuros(Math.floor(gastoDesdeInicioDeMes(p.gastoAnualMillones, p.anio, AHORA))),
      );
    }
  }, 60000);

  it('un valor desconocido de «p» se trata como «anio»', async () => {
    const seccion = await bloque('#/?p=semana');
    expect(seccion.querySelector('h2')?.textContent).toBe('Gasto público desde el 1 de enero');
  }, 60000);

  it('el selector de periodo es un grupo de dos opciones: «Desde el 1 de enero» (por defecto) y «Desde el 1 del mes»; elegir una cambia la dirección', async () => {
    const seccion = await bloque();
    const grupo = seccion.querySelector('fieldset.pildoras')!;
    expect(grupo.querySelector('legend')?.textContent).toBe('Periodo del contador');
    const opciones = [...grupo.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(opciones.map((o) => o.nextElementSibling?.textContent)).toEqual([
      'Desde el 1 de enero',
      'Desde el 1 del mes',
    ]);
    expect(opciones.map((o) => o.checked)).toEqual([true, false]);
    fireEvent.click(opciones[1]!);
    expect(window.location.hash).toBe('#/?p=mes');
    expect(seccion.querySelector('h2')?.textContent).toBe('Gasto público desde el 1 de diciembre');
    expect(
      [...grupo.querySelectorAll<HTMLInputElement>('input[type="radio"]')].map((o) => o.checked),
    ).toEqual([false, true]);
    fireEvent.click(opciones[0]!);
    expect(window.location.hash).toBe('#/?p=anio');
    expect(seccion.querySelector('h2')?.textContent).toBe('Gasto público desde el 1 de enero');
  }, 60000);

  it('cada partida lleva una barra proporcional a la mayor, sin texto para el lector de pantalla (fase UX4)', async () => {
    const seccion = await bloque();
    const { partidas } = datosContador();
    const largos = largosDeBarra(
      partidas.map((p) => eurosPorSegundo(p.gastoAnualMillones, p.anio)),
    );
    expect(largos[0]).toBe(100);
    const barras = [...seccion.querySelectorAll('li.contador-partida svg.contador-barra')];
    expect(barras).toHaveLength(partidas.length);
    for (const [i, barra] of barras.entries()) {
      expect(barra.getAttribute('aria-hidden')).toBe('true');
      expect(barra.querySelector('rect')?.getAttribute('width')).toBe(`${largos[i]!.toFixed(2)}%`);
    }
  }, 60000);

  it('las fuentes visibles son el organismo y el conjunto de datos en forma corta, una vez, con el año de cada dato', async () => {
    const seccion = await bloque();
    const fuentes = [...seccion.querySelectorAll<HTMLElement>(':scope > .contador-fuente')];
    expect(fuentes.map((f) => f.textContent)).toEqual([
      'Fuente: Pensiones (2025), Seguridad Social e Intervención General de la Administración del Estado (IGAE). Sanidad, Educación, Transporte y Defensa (2024, provisional), Eurostat, gasto de las Administraciones Públicas por función, según la Clasificación de las Funciones de las Administraciones Públicas (COFOG).',
    ]);
    // Las cuatro partidas que comparten la línea salen de la misma fuente y del mismo año.
    const resto = datosContador().partidas.slice(1);
    expect(new Set(resto.map((p) => p.fuentes.map((f) => f.url).join(' '))).size).toBe(1);
    expect(new Set(resto.map((p) => `${String(p.anio)} ${String(p.provisional)}`)).size).toBe(1);
    const texto = seccion.textContent;
    expect(texto).not.toMatch(/gov_10a_exp|cofog99|Rótulo del código|GF0\d|Statistics Explained/);
    expect(seccion.querySelector('.linea-fuente-boton')).toBeNull();
  }, 60000);

  it('el primer uso de cada sigla del bloque lleva el nombre completo', async () => {
    const seccion = await bloque();
    const texto = seccion.textContent;
    const siglas: Readonly<Record<string, string>> = {
      COFOG: 'Clasificación de las Funciones de las Administraciones Públicas (COFOG)',
      IGAE: 'Intervención General de la Administración del Estado (IGAE)',
      OTAN: 'Organización del Tratado del Atlántico Norte (OTAN)',
    };
    for (const [sigla, completo] of Object.entries(siglas)) {
      const primera = texto.indexOf(sigla);
      expect(primera, sigla).toBeGreaterThan(-1);
      expect(texto.indexOf(completo) + completo.indexOf(`(${sigla})`) + 1, sigla).toBe(primera);
    }
  }, 60000);

  it('el desplegable «Definiciones y límites» está cerrado y define cada partida en una frase', async () => {
    const seccion = await bloque();
    const desplegables = seccion.querySelectorAll('details[data-plegable]');
    // Los del bloque: el del gráfico («Ver los datos…») no lleva `data-plegable`.
    const d = [...desplegables].find(
      (x) => x.querySelector('summary')?.textContent === 'Definiciones y límites',
    ) as HTMLDetailsElement;
    expect(d).toBeDefined();
    expect(d.open).toBe(false);
    const titulos = [...d.querySelectorAll('h3')].map((h) => h.textContent);
    expect(titulos).toEqual([
      'Cómo se calcula',
      'Pensiones',
      'Sanidad',
      'Educación',
      'Transporte',
      'Defensa',
    ]);
    const texto = d.textContent;
    // Se quita la explicación de euros por segundo.
    expect(texto).not.toMatch(/El ritmo es el gasto anual de cada partida/);
    expect(texto).toContain('Gasto relacionado con la sanidad.');
    expect(texto).toContain('Gasto relacionado con la educación.');
    expect(texto).toContain('Gasto relacionado con el transporte.');
    expect(texto).toContain('Gasto relacionado con la defensa.');
    // Pensiones conserva su detalle.
    expect(texto).toContain('no son un gasto más');
    expect(texto).toContain('lo contaría dos veces');
    // Defensa conserva el aviso de la OTAN.
    expect(texto).toContain('más bajo');
    expect(texto).toContain('Organización del Tratado del Atlántico Norte (OTAN)');
    expect(texto).toContain('las comunidades autónomas');
    // Tabla con las cinco partidas.
    expect(d.querySelectorAll('table')[0]!.querySelectorAll('tbody tr')).toHaveLength(5);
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

describe('gráfico anual del contador (fase RCG3)', () => {
  it('es una figura con título, descripción, tabla alternativa y fuente con el año de cada dato', async () => {
    const seccion = await bloque();
    const figura = seccion.querySelector('figure.grafico')!;
    expect(figura).not.toBeNull();
    // Queda a un clic: dentro de un desplegable cerrado (fase UX4).
    const plegable = figura.closest('details')!;
    expect(plegable.open).toBe(false);
    expect(plegable.querySelector('summary')?.textContent).toBe('Ver el gráfico del año');
    expect(figura.querySelector('figcaption')?.textContent).toContain(
      'Gasto acumulado a lo largo de 2026: Pensiones y resto',
    );
    expect(figura.querySelector('figcaption')?.textContent).toContain('miles de millones de euros');
    expect(figura.querySelector('svg[role="img"]')).not.toBeNull();
    expect(figura.querySelector('table')).not.toBeNull();
    const nota = figura.querySelector('.grafico-nota')!.textContent;
    expect(nota).toContain('Pensiones (2025)');
    expect(nota).toContain('Sanidad, Educación, Transporte y Defensa (2024, provisional)');
    // Sin leyenda aparte: las etiquetas van sobre las líneas.
    expect(figura.querySelector('[class*="leyenda-color"], [aria-label*="eyenda"]')).toBeNull();
  }, 60000);

  it('sus valores salen del mismo cálculo que el contador: la tabla trae el acumulado en miles de millones de euros', async () => {
    const seccion = await bloque();
    const { partidas } = datosContador();
    const ritmos = (ids: readonly string[]) =>
      partidas
        .filter((p) => ids.includes(p.id))
        .map((p) => ({ gastoAnualMillones: p.gastoAnualMillones, anioDato: p.anio }));
    const pensiones = ritmos(['pensiones']);
    const resto = ritmos(['sanidad', 'educacion', 'transporte', 'defensa']);
    const filas = [...seccion.querySelectorAll('figure.grafico tbody tr')].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    // 13 puntos (el día 1 de cada mes y fin de año) más la fila de «hoy».
    expect(filas).toHaveLength(14);
    expect(filas[0]![0]).toBe('1 de enero');
    expect(filas[0]![1]).toBe(formatearNumero(0, { decimales: 1 }));
    const fin = inicioDeAnio(anioEnMadrid(AHORA) + 1);
    const finFila = filas.find((f) => f[0] === 'Fin del año')!;
    expect(finFila[1]).toBe(
      formatearNumero(enMilesDeMillones(gastoAcumuladoEnAnio(pensiones, 2026, fin)), {
        decimales: 1,
      }),
    );
    expect(finFila[2]).toBe(
      formatearNumero(enMilesDeMillones(gastoAcumuladoEnAnio(resto, 2026, fin)), { decimales: 1 }),
    );
    const hoy = filas.find((f) => f[0]?.startsWith('Hoy'))!;
    expect(hoy[0]).toBe('Hoy, 28 de diciembre');
    expect(hoy[1]).toBe(
      formatearNumero(enMilesDeMillones(gastoAcumuladoEnAnio(pensiones, 2026, AHORA)), {
        decimales: 1,
      }),
    );
  }, 60000);

  it('no depende del periodo elegido: con «mes» el gráfico es el mismo', async () => {
    const anio = (await bloque('#/?p=anio')).querySelector('figure.grafico table')!.textContent;
    cleanup();
    const mes = (await bloque('#/?p=mes')).querySelector('figure.grafico table')!.textContent;
    expect(mes).toBe(anio);
  }, 60000);
});

describe('ritmo de actualización y animación (fase RCG2)', () => {
  it('se actualiza cada dos segundos y cada diez con movimiento reducido', () => {
    expect(INTERVALO_NORMAL_MS).toBe(2000);
    expect(INTERVALO_REDUCIDO_MS).toBe(10_000);
    expect(intervaloActualizacion(false)).toBe(INTERVALO_NORMAL_MS);
    expect(intervaloActualizacion(true)).toBe(INTERVALO_REDUCIDO_MS);
  });

  it('un botón nativo pausa y reanuda el contador; es el único botón nuevo y no cambia el resto (fase RA5b)', async () => {
    const seccion = await bloque();
    const boton = seccion.querySelector<HTMLButtonElement>('button.contador-pausa')!;
    expect(boton.type).toBe('button');
    expect(boton.textContent).toBe('Pausar el contador');
    fireEvent.click(boton);
    expect(boton.textContent).toBe('Reanudar el contador');
    fireEvent.click(boton);
    expect(boton.textContent).toBe('Pausar el contador');
  }, 60000);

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
});
