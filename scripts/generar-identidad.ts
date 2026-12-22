/**
 * npm run generar:identidad
 *
 * Genera en `public/` las imágenes de la identidad que tienen que ser PNG, a partir de los SVG de
 * `docs/identidad/` y `public/favicon.svg` y de los tokens de color: el icono de pestaña para
 * navegadores sin SVG, el icono de pantalla de inicio y la imagen para redes (1200 × 630).
 */
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { NOMBRE_SITIO } from '../src/config.ts';
import { leerTokensColor } from './lib/paleta.ts';

const FRASE = 'El sistema de pensiones español, explicado con datos';
const FUENTES = 'node_modules/@fontsource-variable';

const base64 = async (fichero: string): Promise<string> =>
  (await readFile(fichero)).toString('base64');
const tokens = leerTokensColor(await readFile('src/styles/tokens.css', 'utf8'));
const color = (nombre: string): string => {
  const hex = tokens.get(`--color-${nombre}`);
  if (!hex) throw new Error(`Falta el token ${nombre}`);
  return hex;
};
const svg = async (fichero: string): Promise<string> =>
  `data:image/svg+xml;base64,${await base64(fichero)}`;
const fuente = async (familia: string, fichero: string): Promise<string> =>
  `@font-face{font-family:'${familia}';font-weight:100 900;src:url(data:font/woff2;base64,${await base64(`${FUENTES}/${fichero}`)})}`;

const navegador = await chromium.launch();
const pagina = await navegador.newPage();

const captura = async (ancho: number, alto: number, html: string, destino: string) => {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.setContent(`<style>body{margin:0}</style>${html}`);
  await pagina.evaluate(async () => {
    await document.fonts.ready;
  });
  await pagina.screenshot({ path: destino });
  console.log(`✓ ${destino} (${ancho} × ${alto})`);
};

const icono = await svg('public/favicon.svg');
for (const [lado, destino] of [
  [32, 'public/favicon-32.png'],
  [180, 'public/icono-inicio.png'],
] as const) {
  await captura(
    lado,
    lado,
    `<img src="${icono}" width="${lado}" height="${lado}" style="display:block">`,
    destino,
  );
}

await captura(
  1200,
  630,
  `<style>
    ${await fuente('Bitter', 'bitter/files/bitter-latin-wght-normal.woff2')}
    ${await fuente('Atkinson', 'atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2')}
    main{position:relative;width:1200px;height:630px;overflow:hidden;background:${color('fondo-suave')};color:${color('principal')}}
    h1{position:absolute;left:72px;top:72px;margin:0;font:800 104px/1.05 Bitter;letter-spacing:-.02em}
    p{position:absolute;left:76px;top:318px;width:500px;margin:0;text-wrap:balance;font:500 38px/1.3 Atkinson;color:${color('tinta')}}
    img{position:absolute;right:72px;bottom:38px;width:500px}
    div{position:absolute;left:0;right:0;bottom:0;height:64px;background:${color('principal')}}
  </style>
  <main><h1>${NOMBRE_SITIO.replace(', ', ',<br>')}</h1><p>${FRASE}</p>
  <img src="${await svg('docs/identidad/simbolo.svg')}"><div></div></main>`,
  'public/imagen-redes.png',
);
await navegador.close();
