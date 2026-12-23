/**
 * Voz de la web (fase R1, `docs/GUIA_DE_VOZ.md`): ningún texto visible de ninguna ruta usa lenguaje
 * de proyecto interno («ficheros descargados», «repositorio», rutas `data/…`, «revisión
 * actuarial»…), salvo en la zona permitida (`ZONA_PERMITIDA` en `scripts/lib/voz.ts`).
 * Recorre las rutas del HashRouter con la aplicación completa (cabecera, pie y banner incluidos). La
 * prueba del detector, de la lista y de las cadenas de código está en `scripts/voz-web.test.ts`.
 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { frasesMetaEn } from '../../scripts/lib/frases-meta.ts';
import {
  EXCEPCIONES_TEMPORALES,
  excepcionesDe,
  metaTextoEn,
  type ExcepcionMetaTexto,
} from '../../scripts/lib/meta-texto.ts';
import {
  EXCEPCIONES_FUENTES_VISIBLES,
  EXCEPCIONES_TEMPORALES_FUENTES,
  fuenteVisibleEn,
  type ExcepcionFuenteVisible,
} from '../../scripts/lib/fuentes-visibles.ts';
import { relativizacionEn } from '../../scripts/lib/relativizacion.ts';
import { puntuacionSueltaEn, textoInternoEn } from '../../scripts/lib/texto-interno.ts';
import { ZONA_PERMITIDA, familiasExentasEn, vozEn } from '../../scripts/lib/voz.ts';
import { App } from '../App';
import { NOMBRE_POR_DEFECTO } from '../components/plegable';
import { esperarDiferidos } from '../test/diferidos';
import { SECCIONES } from '../modules/secciones';
import { escribirEnlace } from '../modules/tu-pension/enlace';
import { FORMULARIO_BASE } from '../modules/tu-pension/pruebas';

afterEach(() => {
  cleanup();
});

/**
 * Jubilación anticipada y demorada de «Calcula tu pensión» (Fase RS): enlaces que calculan el resultado, con
 * su bloque de modalidad, el gráfico por edad y los desplegables.
 */
const ENLACES_MODALIDAD: readonly string[] = (
  [
    ['anticipada-voluntaria', '64', '0'],
    ['anticipada-involuntaria', '63', '0'],
    ['demorada', '67', '0'],
  ] as const
).map(
  ([modalidad, edadAnios, edadMeses]) =>
    `/tu-pension${escribirEnlace({
      ...FORMULARIO_BASE,
      nacimientoMes: '6',
      nacimientoAnio: '1964',
      inicioMes: '1',
      inicioAnio: '1986',
      modalidad,
      edadAnios,
      edadMeses,
      mesesDemandante: modalidad === 'anticipada-involuntaria' ? '6' : '',
      ceseCausaTasada: modalidad === 'anticipada-involuntaria' ? 'si' : '',
    })}`,
);

/** Rutas de la web, con las tres variantes de «Calcula tu pensión» (p=inc, p=viu, p=orf). */
const RUTAS: readonly string[] = [
  '/',
  ...SECCIONES.map((s) => `/${s.slug}`),
  '/tu-pension?v=1&p=inc',
  '/tu-pension?v=1&p=viu&hc=2026-03',
  '/tu-pension?v=1&p=orf&hc=2026-03',
  ...ENLACES_MODALIDAD,
  '/fuentes',
  '/cambios',
  '/diseno',
  '/ruta-que-no-existe',
];

/** Textos visibles de un contenedor: nodos de texto y atributos que leen los lectores de pantalla. */
function textosVisibles(raiz: HTMLElement): string {
  const partes: string[] = [];
  const caminante = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = caminante.nextNode(); n; n = caminante.nextNode()) partes.push(n.textContent ?? '');
  for (const el of raiz.querySelectorAll('[aria-label],[title],[alt]')) {
    for (const a of ['aria-label', 'title', 'alt']) {
      const v = el.getAttribute(a);
      if (v) partes.push(v);
    }
  }
  partes.push(document.title);
  return partes.join('\n');
}

/**
 * ¿Está el nodo dentro de un desplegable (`<details>`), fuera de su `<summary>`, o en el panel cerrado
 * de un gráfico (tabla, «Cómo leerlo»)?
 */
function plegado(nodo: Node): boolean {
  for (let el = nodo.parentElement; el; el = el.parentElement) {
    if (el.classList.contains('grafico-panel') && el.hidden) return true;
    if (el.tagName !== 'DETAILS') continue;
    const resumen = [...el.children].find((h) => h.tagName === 'SUMMARY');
    if (!resumen?.contains(nodo)) return true;
  }
  return false;
}

/**
 * Texto visible sin abrir nada (fase RV): los nodos de texto fuera de los desplegables y los
 * atributos que leen los lectores de pantalla de los elementos no plegados.
 */
function textoFueraDeDesplegables(raiz: HTMLElement): string {
  const partes: string[] = [];
  const caminante = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = caminante.nextNode(); n; n = caminante.nextNode()) {
    if (!plegado(n)) partes.push(n.textContent ?? '');
  }
  for (const el of raiz.querySelectorAll('[aria-label],[title],[alt]')) {
    if (plegado(el)) continue;
    for (const a of ['aria-label', 'title', 'alt']) {
      const v = el.getAttribute(a);
      if (v) partes.push(v);
    }
  }
  return partes.join('\n');
}

/**
 * Relativización vacía (fase RV, `scripts/lib/relativizacion.ts`): prohibida en el texto visible de
 * todas las páginas y en todo «Mitos y realidades» (plegado incluido); permitida en «Metodología» y
 * en los desplegables de las demás páginas.
 */
const RUTAS_SIN_RELATIVIZACION_EN_PLEGADO = new Set(['/mitos-y-realidades']);
const RUTAS_CON_LIMITACIONES = new Set(['/metodologia']);
const TEXTO_SIN_PLEGAR = new Map<string, string>();

/** Textos de fuente visibles de cada ruta (fase RF1): cada enlace y cada artículo de los desplegables. */
const TEXTOS_DE_FUENTE = new Map<string, string[]>();

/** Títulos de los desplegables de cada ruta (fase UX7: cada uno dice qué hay dentro). */
const NOMBRES_DE_DESPLEGABLE = new Map<string, string[]>();

/** Enlaces al «Registro de cambios» de cada ruta (fase RT: ninguna página lo enlaza). */
const ENLACES_A_CAMBIOS = new Map<string, string[]>();

/** Bloques de texto de cada ruta, para la puntuación (fase AU1). */
const BLOQUES = new Map<string, string[]>();

/** Opciones sin valor que siguen en la lista de un desplegable (fase AU1). */
const OPCIONES_VACIAS = new Map<string, string[]>();

/** Páginas que describen el código y los datos, o que son un laboratorio con datos ficticios. */
const RUTAS_TECNICAS = new Set(['/metodologia', '/diseno']);

async function textoDeRuta(ruta: string): Promise<string> {
  window.location.hash = `#${ruta}`;
  const { container } = render(createElement(App));
  // Fase RT: espera también a los apartados diferidos de cada página («Cargando el apartado…»,
  // «Cargando los gráficos…»…). El contenido plegado (`<details>`) está en el DOM y se recorre.
  await esperarDiferidos(container);
  TEXTO_SIN_PLEGAR.set(ruta, textoFueraDeDesplegables(container));
  NOMBRES_DE_DESPLEGABLE.set(
    ruta,
    [...container.querySelectorAll('summary')].map((s) => s.textContent),
  );
  BLOQUES.set(
    ruta,
    [...container.querySelectorAll('p, li, figcaption, td, th, dd, h1, h2, h3, h4, summary')]
      // Una frase con campos se lee con lo elegido, no con la lista entera de opciones.
      .filter((b) => b.querySelector('select, input') === null)
      .map((b) => b.textContent),
  );
  OPCIONES_VACIAS.set(
    ruta,
    [...container.querySelectorAll<HTMLOptionElement>('option[value=""]:not([hidden])')]
      .map((o) => o.textContent)
      // La única opción vacía admitida borra lo elegido en un campo que no es obligatorio.
      .filter((t) => !t.startsWith('Quitar')),
  );
  ENLACES_A_CAMBIOS.set(
    ruta,
    [...container.querySelectorAll('a[href]')]
      .map((a) => a.getAttribute('href') ?? '')
      .filter((h) => /\/cambios(\?|#|$)/.test(h)),
  );
  TEXTOS_DE_FUENTE.set(ruta, textosDeFuente(container));
  return [textosVisibles(container), ...textosDeDesplegables(container)].join('\n');
}

/**
 * Textos de fuente que ve el lector al abrir cada «Fuente(s)»: el enlace de cada fuente y los artículos
 * (fase RF1, `scripts/lib/fuentes-visibles.ts`).
 */
function textosDeFuente(container: HTMLElement): string[] {
  const textos: string[] = [];
  for (const boton of container.querySelectorAll<HTMLButtonElement>('.linea-fuente-boton')) {
    fireEvent.click(boton);
    const dialogo = container.querySelector('dialog');
    if (dialogo) {
      for (const a of dialogo.querySelectorAll('.fuentes-dialogo-enlace'))
        textos.push(a.textContent.replace(/\s+/g, ' ').trim());
      for (const dd of dialogo.querySelectorAll('.fuentes-dialogo-fuente dd'))
        textos.push(dd.textContent.replace(/\s+/g, ' ').trim());
    }
    const cerrar = container.querySelector<HTMLButtonElement>('.fuentes-dialogo-cerrar');
    if (cerrar) fireEvent.click(cerrar);
  }
  return textos;
}

/**
 * Texto de cada desplegable de fuentes (fase R2): se abre uno a uno, se lee y se cierra. Así la voz
 * se comprueba también en lo que solo aparece al abrir «Fuentes».
 */
function textosDeDesplegables(container: HTMLElement): string[] {
  const textos: string[] = [];
  for (const boton of container.querySelectorAll<HTMLButtonElement>('.linea-fuente-boton')) {
    fireEvent.click(boton);
    const dialogo = container.querySelector('dialog');
    if (dialogo) textos.push(textosVisibles(dialogo));
    const cerrar = container.querySelector<HTMLButtonElement>('.fuentes-dialogo-cerrar');
    if (cerrar) fireEvent.click(cerrar);
  }
  return textos;
}

const EXCEPCIONES_USADAS = new Set<ExcepcionMetaTexto>();
const FUENTES_USADAS = new Set<ExcepcionFuenteVisible>();

describe('voz de la web en todas las rutas', () => {
  const textos = new Map<string, string>();

  for (const ruta of RUTAS) {
    it(`${ruta}: sin expresiones de proyecto interno fuera de la zona permitida`, async () => {
      const texto = await textoDeRuta(ruta);
      textos.set(ruta, texto);
      expect(texto.length).toBeGreaterThan(300);
      const rutaSola = ruta.split('?')[0] ?? ruta;
      const hallazgos = vozEn(texto, familiasExentasEn(rutaSola));
      expect(
        hallazgos.map((h) => `${h.nombre}: …${h.contexto}…`),
        ruta,
      ).toEqual([]);
      // Fase RT: el «Registro de cambios» ya no se enlaza (ni menú, ni pie, ni portada, ni páginas).
      // (La propia página, que sigue en su ruta, puede citarse a sí misma en sus entradas.)
      if (ruta !== '/cambios')
        expect(ENLACES_A_CAMBIOS.get(ruta), `${ruta}: enlace al registro de cambios`).toEqual([]);
      // Fase UX7: cada desplegable dice qué hay dentro (`NOMBRE_POR_DEFECTO` es el nombre que falta).
      expect(
        (NOMBRES_DE_DESPLEGABLE.get(ruta) ?? []).filter((n) => n.includes(NOMBRE_POR_DEFECTO)),
        `${ruta}: desplegable sin nombre propio`,
      ).toEqual([]);
      // Fase RL: ninguna frase declara la postura de la propia web (`scripts/lib/frases-meta.ts`).
      expect(
        frasesMetaEn(texto).map((h) => `${h.nombre}: …${h.contexto}…`),
        ruta,
      ).toEqual([]);
      // Fase RV2: voz impersonal; ni usuario, ni proceso interno, ni justificaciones defensivas
      // (`scripts/lib/meta-texto.ts`). Las excepciones temporales llevan «pendiente de RV2b».
      expect(
        metaTextoEn(texto, excepcionesDe(rutaSola), 60, EXCEPCIONES_USADAS).map(
          (h) => `${h.nombre}: …${h.contexto}…`,
        ),
        `${ruta} (voz impersonal)`,
      ).toEqual([]);
      // Fase RF1: fuentes sencillas; el organismo y el conjunto de datos, sin rótulos ni más de 140 caracteres
      // (`scripts/lib/fuentes-visibles.ts`). Las excepciones temporales llevan «pendiente de RF2».
      const excepcionesFuentes: readonly ExcepcionFuenteVisible[] = [
        ...EXCEPCIONES_FUENTES_VISIBLES,
        ...EXCEPCIONES_TEMPORALES_FUENTES.filter((e) => e.ambito === rutaSola),
      ];
      expect(
        (TEXTOS_DE_FUENTE.get(ruta) ?? []).flatMap((t) =>
          fuenteVisibleEn(t, excepcionesFuentes, FUENTES_USADAS).map((h) => `${h.nombre}: ${t}`),
        ),
        `${ruta} (fuentes sencillas)`,
      ).toEqual([]);
      // Fase AU1: «mes», «año» u «hombre o mujer» se leen en el cuadro, no son una opción de la lista.
      expect(OPCIONES_VACIAS.get(ruta), `${ruta}: opción vacía en un desplegable`).toEqual([]);
      // Fase AU1: sin restos de trabajo interno ni puntuación suelta (`scripts/lib/texto-interno.ts`).
      if (!RUTAS_TECNICAS.has(rutaSola)) {
        expect(
          textoInternoEn(texto).map((h) => `${h.nombre}: …${h.contexto}…`),
          `${ruta} (texto interno)`,
        ).toEqual([]);
        expect(puntuacionSueltaEn(BLOQUES.get(ruta) ?? []), `${ruta} (puntuación)`).toEqual([]);
      }
      // Fase RV: sin relativización vacía en el texto visible (en «Mitos», en ningún texto).
      if (!RUTAS_CON_LIMITACIONES.has(rutaSola)) {
        const revisado = RUTAS_SIN_RELATIVIZACION_EN_PLEGADO.has(rutaSola)
          ? texto
          : (TEXTO_SIN_PLEGAR.get(ruta) ?? '');
        expect(revisado.length).toBeGreaterThan(300);
        expect(
          relativizacionEn(revisado).map((h) => `${h.nombre}: …${h.contexto}…`),
          `${ruta} (relativización vacía)`,
        ).toEqual([]);
      }
    }, 60000);
  }

  it('cada excepción temporal «pendiente de RV2b» de una ruta se sigue usando', () => {
    const sinUso = EXCEPCIONES_TEMPORALES.filter(
      (e) => e.ambito.startsWith('/') && !EXCEPCIONES_USADAS.has(e),
    ).map((e) => `${e.ambito}: ${e.fragmento}`);
    expect(sinUso).toEqual([]);
  });

  it('cada excepción de fuentes visibles se sigue usando; si ya no, se retira (fase RF1)', () => {
    const sinUso = [...EXCEPCIONES_FUENTES_VISIBLES, ...EXCEPCIONES_TEMPORALES_FUENTES].filter(
      (e) => !FUENTES_USADAS.has(e),
    );
    expect(sinUso.map((e) => e.fragmento)).toEqual([]);
  });

  it('la zona permitida es la única exención y sigue renderizándose', async () => {
    const rutas = new Set(ZONA_PERMITIDA.map((e) => e.ruta));
    expect([...rutas]).toEqual(['/metodologia']);
    for (const exencion of ZONA_PERMITIDA) {
      expect(RUTAS, exencion.ruta).toContain(exencion.ruta);
      const texto = textos.get(exencion.ruta) ?? (await textoDeRuta(exencion.ruta));
      for (const familia of exencion.familias) {
        // Una exención sin ninguna aparición sería huérfana: se retira.
        const sin = vozEn(
          texto,
          exencion.familias.filter((f) => f !== familia),
        );
        expect(
          sin.filter((h) => h.familia === familia).length,
          `${exencion.ruta}: la familia «${familia}» ya no aparece; retira la exención`,
        ).toBeGreaterThan(0);
      }
    }
  }, 60000);
});
