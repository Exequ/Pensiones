/**
 * Peso de carga de cada ruta (fase R17a). Sirve `dist/` con `vite preview` en un puerto libre, abre
 * cada ruta con Chromium (escritorio, 1360 × 900) y suma las respuestas: bytes sin comprimir, bytes
 * con gzip (nivel 6, como un servidor estático) y número de peticiones. Mide dos momentos: al cargar
 * (red en reposo) y tras recorrer la página hasta el final (carga diferida de lo que está más abajo).
 *
 * Uso: `npm run build && npx tsx scripts/medir-peso.ts [salida.json]`.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { chromium, type Page } from '@playwright/test';
import { SECCIONES } from '../src/modules/secciones.ts';

const PUERTO = 4199;
const BASE = `http://localhost:${PUERTO}/Pensiones/`;
const RUTAS = ['/', ...SECCIONES.map((s) => `/${s.slug}`), '/fuentes', '/cambios'];

interface Medida {
  readonly bytes: number;
  readonly gzip: number;
  readonly peticiones: number;
  /** Recursos descargados (ruta dentro de la web y bytes sin comprimir), de mayor a menor. */
  readonly recursos: readonly { readonly recurso: string; readonly bytes: number }[];
}

export interface PesoRuta {
  readonly ruta: string;
  readonly alCargar: Medida;
  readonly trasRecorrer: Medida;
}

async function esperarServidor(): Promise<void> {
  for (let i = 0; i < 100; i += 1) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return;
    } catch {
      // Aún arrancando.
    }
    await new Promise((resolver) => setTimeout(resolver, 200));
  }
  throw new Error('El servidor de vista previa no responde');
}

async function recorrer(page: Page): Promise<void> {
  for (let i = 0; i < 200; i += 1) {
    const fin = await page.evaluate(() => {
      // Sin desplazamiento suave (`scroll-behavior: smooth`): cada paso debe llegar de verdad.
      window.scrollBy({ top: window.innerHeight, behavior: 'instant' });
      return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    });
    await page.waitForTimeout(60);
    if (fin) break;
  }
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);
}

async function medirRuta(page: Page, ruta: string): Promise<PesoRuta> {
  const cuerpos = new Map<string, Buffer>();
  const pendientes: Promise<void>[] = [];
  page.on('response', (respuesta) => {
    const u = respuesta.url();
    if (!u.startsWith(BASE)) return;
    pendientes.push(
      respuesta
        .body()
        .then((b) => {
          cuerpos.set(u, b);
        })
        .catch(() => undefined),
    );
  });
  const sumar = async (): Promise<Medida> => {
    await Promise.all(pendientes);
    let bytes = 0;
    let gzip = 0;
    for (const b of cuerpos.values()) {
      bytes += b.length;
      gzip += gzipSync(b, { level: 6 }).length;
    }
    const recursos = [...cuerpos]
      .map(([u, b]) => ({ recurso: u.slice(BASE.length), bytes: b.length }))
      .sort((x, y) => y.bytes - x.bytes);
    return { bytes, gzip, peticiones: cuerpos.size, recursos };
  };
  await page.goto(`${BASE}#${ruta}`);
  await page.locator('h1').first().waitFor();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);
  const alCargar = await sumar();
  await recorrer(page);
  const trasRecorrer = await sumar();
  return { ruta, alCargar, trasRecorrer };
}

async function principal(): Promise<void> {
  const servidor = spawn(
    'node_modules/.bin/vite',
    ['preview', '--port', String(PUERTO), '--strictPort'],
    {
      stdio: 'ignore',
    },
  );
  try {
    await esperarServidor();
    const navegador = await chromium.launch();
    const resultados: PesoRuta[] = [];
    for (const ruta of RUTAS) {
      // Contexto nuevo por ruta: sin caché compartida entre páginas.
      const contexto = await navegador.newContext({ viewport: { width: 1360, height: 900 } });
      const page = await contexto.newPage();
      resultados.push(await medirRuta(page, ruta));
      await contexto.close();
    }
    await navegador.close();
    const salida = process.argv[2];
    if (salida) writeFileSync(salida, `${JSON.stringify(resultados, null, 2)}\n`);
    for (const r of resultados) {
      const a = r.alCargar;
      const t = r.trasRecorrer;
      console.log(
        `${r.ruta}\t${a.bytes}\t${a.gzip}\t${a.peticiones}\t${t.bytes}\t${t.gzip}\t${t.peticiones}`,
      );
    }
  } finally {
    servidor.kill();
  }
}

await principal();
