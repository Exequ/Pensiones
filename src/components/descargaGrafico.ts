/**
 * Descarga de un gráfico (fase UX10, propuesta E10), hecha entera en el navegador: la imagen PNG con el
 * titular, el título, qué son las cifras, la fuente y la dirección de la web, y los datos de su tabla en CSV.
 * Se carga al pulsar el botón.
 */
import * as Plot from '@observablehq/plot';
import type { Columna } from './DataTable';
import { aplicarEstiloCasa } from './estiloGrafico';
import type { ValorCelda } from './formatoCeldas';
import { NOMBRE_SITIO } from '../config';

/** Medidas de la imagen (px, antes de la escala). */
const ANCHO = 1200;
const MARGEN = 48;
const ESCALA = 2;
const ALTO_MINIMO = 440;
const SEPARACION = 14;
const LARGO_NOMBRE = 80;

const estilos = () => getComputedStyle(document.documentElement);
const tinteDe = (nombre: string): string =>
  estilos().getPropertyValue(`--color-${nombre}`).trim() || 'currentColor';
const familia = (nombre: 'titulares' | 'texto'): string =>
  estilos().getPropertyValue(`--fuente-${nombre}`).trim();

/** Nombre de fichero sin acentos ni signos, a partir del título del gráfico. */
export function nombreDeFichero(titulo: string, extension: string): string {
  const base = titulo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  // Sin cortar una palabra por la mitad.
  const corto =
    base.length <= LARGO_NOMBRE ? base : base.slice(0, LARGO_NOMBRE + 1).replace(/-[^-]*$/, '');
  return `${corto === '' ? 'grafico' : corto}.${extension}`;
}

/**
 * Tabla del gráfico en CSV: separado por punto y coma y con coma decimal, como lo abre una hoja de cálculo
 * en español. Los porcentajes que se guardan como fracción se escriben en tanto por ciento.
 */
export function csvDeTabla<F extends Record<string, ValorCelda>>(
  columnas: readonly Columna<F>[],
  filas: readonly F[],
): string {
  const celda = (texto: string) =>
    /[";\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
  const valor = (v: ValorCelda, c: Columna<F>): string => {
    if (v === null) return '';
    if (typeof v === 'string') return celda(v);
    const n = c.tipo === 'porcentaje' ? v * 100 : v;
    // Doce cifras significativas: sin los restos de la coma flotante.
    return String(Number(n.toPrecision(12))).replace('.', ',');
  };
  const cabecera = columnas.map((c) =>
    celda(c.tipo === 'porcentaje' && !c.titulo.includes('%') ? `${c.titulo} (%)` : c.titulo),
  );
  return [
    cabecera.join(';'),
    ...filas.map((f) => columnas.map((c) => valor(f[c.clave] ?? null, c)).join(';')),
    '',
  ].join('\r\n');
}

/** Dirección de la página, sin los datos que un lector haya escrito en la calculadora. */
export function direccionDeLaPagina(url: string): string {
  const [base = '', hash = ''] = url.split('#');
  const [ruta = '', parametros = ''] = hash.split('?');
  const pestana = new URLSearchParams(parametros).get('pestana');
  const limpia = base.split('?')[0] ?? base;
  return `${limpia}#${ruta === '' ? '/' : ruta}${pestana === null ? '' : `?pestana=${pestana}`}`;
}

function guardar(contenido: Blob, nombre: string): void {
  const url = URL.createObjectURL(contenido);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}

export function descargarDatos<F extends Record<string, ValorCelda>>(
  titulo: string,
  columnas: readonly Columna<F>[],
  filas: readonly F[],
): void {
  // La marca inicial dice a la hoja de cálculo que el texto es UTF-8.
  guardar(
    new Blob(['\ufeff', csvDeTabla(columnas, filas)], { type: 'text/csv;charset=utf-8' }),
    nombreDeFichero(titulo, 'csv'),
  );
}

/** El fichero de la fuente del texto, para que el gráfico la conserve al pasar a imagen. */
async function fuenteIncrustada(): Promise<string> {
  const nombre = familia('texto').split(',')[0]?.replace(/["']/g, '').trim() ?? '';
  for (const hoja of document.styleSheets) {
    for (const regla of hoja.cssRules) {
      if (!(regla instanceof CSSFontFaceRule)) continue;
      const e = regla.style;
      if (e.getPropertyValue('font-family').replace(/["']/g, '').trim() !== nombre) continue;
      if (e.getPropertyValue('font-style') === 'italic') continue;
      // El juego latino básico: el que empieza en el carácter cero.
      if (!/U\+0+(-|,|$)|U\+0000/i.test(e.getPropertyValue('unicode-range'))) continue;
      const src = /url\(["']?([^"')]+)["']?\)/.exec(e.getPropertyValue('src'))?.[1];
      if (src === undefined) continue;
      const respuesta = await fetch(new URL(src, hoja.href ?? document.baseURI));
      const bytes = new Uint8Array(await respuesta.arrayBuffer());
      let binario = '';
      for (const b of bytes) binario += String.fromCharCode(b);
      const peso = e.getPropertyValue('font-weight') || 'normal';
      return `@font-face{font-family:"${nombre}";font-weight:${peso};src:url(data:font/woff2;base64,${btoa(binario)}) format("woff2")}`;
    }
  }
  return '';
}

/** El SVG sin depender de la página: con los valores de los tokens y la fuente dentro. */
function svgAutonomo(svg: Element, fuente: string): string {
  const raiz = estilos();
  const resolver = (texto: string): string => {
    let salida = texto;
    // Un token puede apuntar a otro.
    for (let i = 0; i < 4 && salida.includes('var('); i++)
      salida = salida.replace(/var\((--[a-z0-9-]+)\)/g, (_, token: string) =>
        raiz.getPropertyValue(token).trim().replaceAll('"', "'"),
      );
    return salida;
  };
  const texto = resolver(new XMLSerializer().serializeToString(svg));
  return texto.replace(/(<svg[^>]*>)/, `$1<style>${fuente}</style>`);
}

async function cargarImagen(src: string): Promise<HTMLImageElement> {
  const imagen = new Image();
  imagen.src = src;
  await imagen.decode();
  return imagen;
}

/** Parte un texto en líneas que caben en el ancho. */
function enLineas(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of texto.split(/[ \n\t]+/)) {
    const prueba = actual === '' ? palabra : `${actual} ${palabra}`;
    if (actual !== '' && ctx.measureText(prueba).width > ancho) {
      lineas.push(actual);
      actual = palabra;
    } else actual = prueba;
  }
  if (actual !== '') lineas.push(actual);
  return lineas;
}

export interface ImagenDeGrafico {
  readonly titulo: string;
  readonly titular?: string | undefined;
  /** Qué son las cifras: «Dato observado», «Proyección»… */
  readonly etiquetas: readonly string[];
  readonly descripcion?: string | undefined;
  readonly nota?: string | undefined;
  readonly fuentes: readonly string[];
  readonly opciones: (contexto: { ancho: number; alto: number }) => Plot.PlotOptions;
  readonly alto: number;
}

/** Dibuja la imagen y la devuelve como lienzo. */
export async function dibujarImagen(g: ImagenDeGrafico): Promise<HTMLCanvasElement> {
  const util = ANCHO - 2 * MARGEN;
  const altoGrafico = Math.max(g.alto, ALTO_MINIMO);
  const titulares = familia('titulares');
  const texto = familia('texto');
  const parrafos = [
    { texto: g.etiquetas.join(' y '), fuente: `600 17px ${texto}`, alto: 24, color: 'tinta-2' },
    { texto: g.titular ?? '', fuente: `700 34px ${titulares}`, alto: 42, color: 'principal' },
    {
      texto: g.titulo,
      fuente: g.titular === undefined ? `700 30px ${titulares}` : `600 20px ${texto}`,
      alto: g.titular === undefined ? 38 : 28,
      color: g.titular === undefined ? 'principal' : 'tinta',
    },
    { texto: g.descripcion ?? '', fuente: `400 16px ${texto}`, alto: 23, color: 'apagado' },
  ];
  const pie = [
    { texto: g.nota ?? '', fuente: `400 16px ${texto}`, alto: 23, color: 'apagado' },
    {
      texto: g.fuentes.length === 0 ? '' : `Fuente: ${g.fuentes.join('; ')}.`,
      fuente: `400 16px ${texto}`,
      alto: 23,
      color: 'tinta',
    },
    {
      texto: `${NOMBRE_SITIO} · ${direccionDeLaPagina(window.location.href)}`,
      fuente: `600 16px ${texto}`,
      alto: 23,
      color: 'principal',
    },
  ];
  await Promise.all(
    [...parrafos, ...pie].map((p) => document.fonts.load(p.fuente, p.texto || 'a')),
  );

  const lienzo = document.createElement('canvas');
  const ctx = lienzo.getContext('2d');
  if (ctx === null) throw new Error('El navegador no puede dibujar la imagen');
  const componer = (lista: typeof parrafos) =>
    lista
      .filter((p) => p.texto !== '')
      .map((p) => {
        ctx.font = p.fuente;
        return { ...p, lineas: enLineas(ctx, p.texto, util) };
      });
  const arriba = componer(parrafos);
  const abajo = componer(pie);
  const altoDe = (lista: typeof arriba) =>
    lista.reduce((t, p) => t + p.lineas.length * p.alto + SEPARACION, 0);
  const alto = MARGEN * 2 + altoDe(arriba) + altoGrafico + SEPARACION * 2 + altoDe(abajo);

  const svg = Plot.plot(
    aplicarEstiloCasa(g.opciones({ ancho: util, alto: altoGrafico }), util, altoGrafico),
  );
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const fuente = svgAutonomo(svg, await fuenteIncrustada());
  const dibujo = await cargarImagen(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fuente)}`,
  );

  lienzo.width = ANCHO * ESCALA;
  lienzo.height = Math.round(alto) * ESCALA;
  ctx.scale(ESCALA, ESCALA);
  ctx.fillStyle = tinteDe('papel');
  ctx.fillRect(0, 0, ANCHO, alto);
  ctx.textBaseline = 'top';
  let y = MARGEN;
  const escribir = (lista: typeof arriba) => {
    for (const p of lista) {
      ctx.font = p.fuente;
      ctx.fillStyle = tinteDe(p.color);
      for (const linea of p.lineas) {
        ctx.fillText(linea, MARGEN, y);
        y += p.alto;
      }
      y += SEPARACION;
    }
  };
  escribir(arriba);
  ctx.drawImage(dibujo, MARGEN, y, util, altoGrafico);
  y += altoGrafico + SEPARACION * 2;
  escribir(abajo);
  return lienzo;
}

export async function descargarImagen(g: ImagenDeGrafico): Promise<void> {
  const lienzo = await dibujarImagen(g);
  const imagen = await new Promise<Blob | null>((listo) => {
    lienzo.toBlob(listo, 'image/png');
  });
  if (imagen === null) throw new Error('No se ha podido crear la imagen');
  guardar(imagen, nombreDeFichero(g.titular ?? g.titulo, 'png'));
}
