import { expect } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { fuenteVisibleEn } from '../../scripts/lib/fuentes-visibles';

/** Líneas de fuente de un texto o una tabla y fila de botones de un gráfico (fase UX5). */
export const SELECTOR_FUENTES =
  '.linea-fuente, .grafico-pie:has(> .grafico-botones > .grafico-boton--fuente)';

const botonFuente = (linea: Element | null) =>
  linea?.querySelector<HTMLButtonElement>('.linea-fuente-boton, .grafico-boton--fuente') ?? null;

/** Parte de la línea que habla de la fuente: en un gráfico, solo su botón y su panel abierto. */
const zonaFuente = (linea: Element): string =>
  linea.classList.contains('grafico-pie')
    ? `${botonFuente(linea)?.textContent ?? ''} ${linea.querySelector('.grafico-panel--fuente')?.textContent ?? ''}`
    : linea.textContent;

/**
 * Abre las fuentes de una línea de fuente (`.linea-fuente`) o de la fila de botones de un gráfico
 * (`.grafico-pie`) con un clic normal. Mientras están abiertas, su contenido está en `linea`.
 */
export function abrirFuente(linea: Element | null, nombre = 'línea de fuente'): HTMLElement {
  if (!linea) throw new Error(`No hay ${nombre}`);
  const boton = botonFuente(linea);
  if (!boton) throw new Error(`La ${nombre} no tiene botón «Fuente(s)»`);
  if (boton.getAttribute('aria-expanded') !== 'true') fireEvent.click(boton);
  return linea as HTMLElement;
}

/** Cierra las fuentes de una línea o de un gráfico, si están abiertas. */
export function cerrarFuente(linea: Element | null): void {
  const cerrar = linea?.querySelector<HTMLButtonElement>('.fuentes-dialogo-cerrar');
  if (cerrar) cerrar.click();
  else if (linea?.classList.contains('grafico-pie')) {
    const boton = botonFuente(linea);
    if (boton?.getAttribute('aria-expanded') === 'true') fireEvent.click(boton);
  }
}

/** Lo que muestra una o varias líneas de fuente al abrirlas una a una. */
export interface FuentesLeidas {
  /** Texto de cada línea abierta (botón, naturaleza y desplegable), unido. */
  readonly texto: string;
  /** Destino de cada enlace de los desplegables. */
  readonly enlaces: readonly string[];
  /** Texto de cada enlace de los desplegables: el organismo y el conjunto de datos, o la norma. */
  readonly nombres: readonly string[];
  /** Número de líneas de fuente leídas. */
  readonly lineas: number;
}

/**
 * Abre el desplegable de cada línea de fuente de un contenedor, lo lee y lo cierra (un clic normal,
 * sin forzar nada).
 */
export function leerFuentes(
  contenedor: Element | null,
  selector = SELECTOR_FUENTES,
): FuentesLeidas {
  const textos: string[] = [];
  const enlaces: string[] = [];
  const nombres: string[] = [];
  let lineas = 0;
  for (const linea of contenedor?.querySelectorAll(selector) ?? []) {
    abrirFuente(linea);
    lineas += 1;
    textos.push(zonaFuente(linea));
    for (const a of linea.querySelectorAll('dialog a[href], .grafico-panel--fuente a[href]')) {
      enlaces.push(a.getAttribute('href') ?? '');
      nombres.push(a.textContent.replace(/\s+/g, ' ').trim());
    }
    cerrarFuente(linea);
  }
  return { texto: textos.join(' '), enlaces, nombres, lineas };
}

/** Texto de las fuentes de un contenedor (véase `leerFuentes`). */
export function textoDeFuentes(contenedor: Element | null, selector = SELECTOR_FUENTES): string {
  return leerFuentes(contenedor, selector).texto;
}

/**
 * Comprueba que un contenedor tiene al menos una línea de fuente, que abierta muestra el nombre corto de
 * la fuente (organismo y conjunto de datos, o la norma) como enlace, sin rótulos detallados ni más de
 * 140 caracteres (fase RF1), y que no muestra la fecha de descarga ni la confianza. Devuelve el texto
 * leído, por si el test quiere comprobar algo más (la naturaleza…).
 */
export function expectFuente(contenedor: Element | null, mensaje = 'fuente'): string {
  const { texto, enlaces, nombres, lineas } = leerFuentes(contenedor);
  expect(lineas, `${mensaje}: hay una línea de fuente`).toBeGreaterThan(0);
  expect(enlaces.length, `${mensaje}: el desplegable enlaza la fuente`).toBeGreaterThan(0);
  for (const nombre of nombres) {
    expect(nombre.length, `${mensaje}: el enlace nombra la fuente`).toBeGreaterThan(5);
    expect(
      fuenteVisibleEn(nombre).map((h) => h.nombre),
      `${mensaje}: «${nombre}»`,
    ).toEqual([]);
  }
  expect(texto, `${mensaje}: ni cita, ni ubicación, ni fecha de descarga ni confianza`).not.toMatch(
    /Ubicación en el documento|Se refiere a|Identificador del documento|descargad|confianza/i,
  );
  return texto;
}
