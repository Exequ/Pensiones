/**
 * Página «Metodología»: estructura, índice accesible, respaldo de cada apartado, recuentos
 * mostrados, modelos con fiabilidad y límites, pendientes sin esconder y neutralidad del texto.
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { valoracionesEn, veredictosEn } from '../../../scripts/lib/valoraciones.ts';
import { formatearNumero } from '../../engine/formato';
import { buscarSeccion } from '../secciones';
import { APARTADOS_INDICE, INDICE_DE, PESTANAS, apartadosDe } from './apartados';
import { nombreDeFichero, nombreDePendiente, textoPublico, tituloDeModelo } from './nombres';
import Metodologia from './Pagina';
import { organismosCortos } from './organismos';
import { recuentos } from './recuentos';
import { LIMITES, REPOSITORIO, RESPALDO } from './respaldo';
import { TEXTOS_MODELOS } from './modelos';
import { textoSinInterpretaciones } from '../../test/interpretaciones';

const seccion = buscarSeccion('metodologia');

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

const pintar = () =>
  render(
    <MemoryRouter>
      <Metodologia />
    </MemoryRouter>,
  );

const filasDe = (tabla: HTMLElement) => [...tabla.querySelectorAll('tbody tr')];

function tablaPorTitulo(contenedor: HTMLElement, titulo: string): HTMLElement {
  const t = [...contenedor.querySelectorAll('table')].find(
    (x) => x.querySelector('caption')?.textContent === titulo,
  );
  if (t === undefined) throw new Error(`Sin tabla «${titulo}»`);
  return t;
}

describe('estructura de la página', () => {
  it('tiene el título de la sección, el aviso de neutralidad y ningún marcador de construcción', () => {
    const { container } = pintar();
    expect(container.querySelector('h1')?.textContent).toBe(seccion.titulo);
    expect(container.querySelector('.hist-aviso')?.textContent).toMatch(
      /describe cómo se hace la web/,
    );
    expect(container.textContent).not.toMatch(/en construcci/i);
  });

  it('los apartados salen en el orden del índice, cada uno con su encabezado y su respaldo', () => {
    const { container } = pintar();
    const secciones = [...container.querySelectorAll<HTMLElement>('section.met-seccion')];
    expect(secciones.map((s) => s.id)).toEqual(APARTADOS_INDICE.map((e) => e.id));
    for (const [i, s] of secciones.entries()) {
      expect(s.querySelector('h2')?.textContent, s.id).toBe(APARTADOS_INDICE[i]?.titulo);
      expect(s.querySelector('h2')?.id).toBe(`${s.id}-titulo`);
      expect(
        s.querySelectorAll('a[href^="https://github.com/"], ul li').length,
        s.id,
      ).toBeGreaterThan(0);
    }
  });

  it('cada apartado, salvo «Qué no hace», termina con «Dónde consta» y enlaces a ficheros del repositorio', () => {
    const { container } = pintar();
    for (const [id, entradas] of Object.entries(RESPALDO)) {
      if (entradas.length === 0) continue;
      const lista = container.querySelector<HTMLElement>(`#met-${id}-respaldo`);
      expect(lista, id).not.toBeNull();
      const enlaces = [...(lista?.parentElement?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
      expect(enlaces.length, id).toBe(entradas.length);
      for (const [i, a] of enlaces.entries()) {
        expect(a.href).toBe(`${REPOSITORIO}/blob/main/${entradas[i]?.fichero ?? ''}`);
        expect(a.rel).toContain('noopener');
        expect(a.textContent).toBe(nombreDeFichero(entradas[i]?.fichero ?? ''));
      }
    }
  });

  it('«Límites de la web» lista todos los límites con su fichero', () => {
    const { container } = pintar();
    const items = [...container.querySelectorAll('#met-limites li')];
    expect(items.length).toBe(LIMITES.length);
    for (const [i, li] of items.entries()) {
      expect(li.textContent).toContain(LIMITES[i]?.texto.slice(0, 30));
      expect(li.querySelector('a')?.getAttribute('href')).toContain(LIMITES[i]?.fichero);
    }
  });

  it('enlaza con las otras secciones', () => {
    const { container } = pintar();
    const destinos = [...container.querySelectorAll('a')]
      .map((a) => a.getAttribute('href'))
      .filter((h): h is string => h !== null && h.startsWith('/'));
    for (const ruta of ['/como-se-calcula', '/proyecciones']) expect(destinos).toContain(ruta);
  });
});

describe('las dos partes, el índice y la navegación con teclado', () => {
  it('hay dos pestañas, «Lo básico» y «Para especialistas», y cada apartado está en la suya', () => {
    const { container } = pintar();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(
      PESTANAS.map((p) => p.etiqueta),
    );
    for (const { valor } of PESTANAS) {
      const panel = container.querySelector(`#met-panel-${valor}`);
      expect([...(panel?.querySelectorAll('section.met-seccion') ?? [])].map((s) => s.id)).toEqual(
        apartadosDe(valor).map((a) => a.id),
      );
    }
  });

  it('el índice es el de la pestaña elegida', async () => {
    const usuario = userEvent.setup();
    const { container } = pintar();
    const nav = screen.getByRole('navigation', { name: 'En esta página' });
    expect(nav.contains(container.querySelector('.indice-pagina'))).toBe(true);
    for (const { valor, etiqueta } of PESTANAS) {
      await usuario.click(screen.getByRole('tab', { name: etiqueta }));
      const enlaces = [...nav.querySelectorAll('a')];
      expect(enlaces.map((a) => a.textContent)).toEqual(apartadosDe(valor).map((e) => e.titulo));
      // Cada enlace lleva al encabezado de su apartado sin cambiar de ruta (`InternalLink`).
      expect(enlaces.map((a) => a.dataset.destino)).toEqual(INDICE_DE[valor].map((e) => e.destino));
      // El `href` es la propia página (la ruta del `MemoryRouter` de la prueba), no un «#id».
      for (const a of enlaces) expect(a.getAttribute('href')).toMatch(/^\/(\?pestana=\w+)?$/);
    }
  });

  it('con el teclado, Intro en un enlace del índice lleva el foco al encabezado del apartado', async () => {
    const usuario = userEvent.setup();
    const { container } = pintar();
    const enlace = container.querySelector<HTMLAnchorElement>(
      '.indice-pagina a[data-destino="met-limites-titulo"]',
    );
    expect(enlace).not.toBeNull();
    enlace?.focus();
    await usuario.keyboard('{Enter}');
    expect(document.activeElement?.id).toBe('met-limites-titulo');
  });

  it('los encabezados de apartado admiten el foco programático y están en orden descendente', () => {
    const { container } = pintar();
    for (const h of container.querySelectorAll('section.met-seccion > h2'))
      expect(h.getAttribute('tabindex')).toBe('-1');
    const niveles = [...container.querySelectorAll('h1, h2, h3, h4')].map((h) =>
      Number(h.tagName[1]),
    );
    for (let i = 1; i < niveles.length; i++)
      expect((niveles[i] ?? 0) - (niveles[i - 1] ?? 0)).toBeLessThanOrEqual(1);
  });
});

describe('recuentos mostrados', () => {
  it('«De dónde salen los datos» muestra los recuentos de las fuentes, los ficheros y las confianzas', () => {
    const { container } = pintar();
    const texto = container.querySelector('#met-datos')?.textContent ?? '';
    const { fuentes, datos } = recuentos;
    for (const n of [
      fuentes.distintas,
      organismosCortos(fuentes.porOrganismo).length,
      datos.ficheros,
      datos.json,
      datos.csv,
      datos.elementosConConfianza.total,
      datos.elementosConConfianza.alta,
      datos.elementosConConfianza.media,
      datos.elementosConConfianza.baja,
    ])
      expect(texto).toContain(formatearNumero(n));
    const tabla = tablaPorTitulo(container, 'Ficheros de datos por tema');
    expect(filasDe(tabla).length).toBe(datos.porCarpeta.length);
  });

  it('no lista las lecturas del motor ni sus estados; deja una frase general sobre las interpretaciones (fase RV3)', () => {
    const { container } = pintar();
    expect(container.querySelector('#met-lecturas')).toBeNull();
    const texto = container.textContent;
    expect(texto).not.toMatch(/Lecturas del motor|lecturas abiertas|Pendiente de decidir/);
    expect(texto).not.toMatch(/Decididas|Provisionales/);
    const limites = container.querySelector('#met-limites')?.textContent ?? '';
    expect(limites).toContain(
      'Cuando la norma admite más de una interpretación, el cálculo aplica la más extendida y lo indica junto al resultado.',
    );
  });

  it('las afirmaciones con revisión pendiente van cada una en su ficha, con título y estado', () => {
    const { container } = pintar();
    const fichas = [...container.querySelectorAll<HTMLElement>('li.met-ficha')];
    const { pendientes, revision } = recuentos.afirmaciones;
    expect(fichas.length).toBe(revision.pendiente);
    expect(fichas.map((f) => f.id)).toEqual(pendientes.map((p) => `met-pendiente-${p.id}`));
    for (const [i, f] of fichas.entries()) {
      const p = pendientes[i]!;
      expect(f.querySelector('h4')?.textContent).toBe(nombreDePendiente(p.id, p.ubicacion).titulo);
      expect(f.querySelector('.met-ficha-estado')?.textContent).toMatch(
        /^Pendiente de revisión · /,
      );
      expect(f.querySelector('.met-ficha-origen')?.textContent).toMatch(/tercera ronda/i);
      // Ni el identificador ni los nombres de variables o ficheros.
      expect(f.textContent).not.toContain(p.id);
      expect(f.textContent).not.toMatch(/[a-z][A-Z]\w* = |docs\/|\btanda\b|\(web-/);
      expect(f.textContent.length).toBeGreaterThan(80);
    }
  });

  it('las tandas muestran el estado de cada parte, también las preguntas pendientes', () => {
    const { container } = pintar();
    const tabla = tablaPorTitulo(container, 'Tercera ronda: preguntas por parte y estado final');
    const filas = filasDe(tabla);
    expect(filas.length).toBe(recuentos.tandas.tanda3.partes.length);
    for (const [i, f] of filas.entries()) {
      const p = recuentos.tandas.tanda3.partes[i];
      const celdas = [...f.querySelectorAll('th, td')].map((c) => c.textContent);
      expect(celdas).toEqual([
        p?.parte,
        formatearNumero(p?.preguntasRevisadas ?? -1),
        formatearNumero(p?.preguntasPendientes ?? -1),
        formatearNumero(p?.afirmacionesRevisadas ?? -1),
      ]);
    }
  });

  it('los casos de oro y la auditoría muestran los recuentos calculados', () => {
    const { container } = pintar();
    const texto = container.querySelector('#met-comprobaciones')?.textContent ?? '';
    const { casosOro, auditoria, pruebas } = recuentos;
    expect(texto).toContain(
      `${formatearNumero(casosOro.total)} casos de oro: ${formatearNumero(casosOro.independientes)} independientes y ${formatearNumero(casosOro.derivados)} derivados de la norma`,
    );
    expect(texto).toContain(formatearNumero(pruebas.ficheros));
    const tabla = tablaPorTitulo(
      container,
      'Series contrastadas con una segunda fuente, por resultado',
    );
    expect(filasDe(tabla).length).toBe(auditoria.porResultado.length);
  });

  it('las tablas tienen título, cabeceras de columna y de fila', () => {
    const { container } = pintar();
    const tablas = [...container.querySelectorAll('table')];
    expect(tablas.length).toBeGreaterThanOrEqual(9);
    for (const t of tablas) {
      expect(t.querySelector('caption')?.textContent.length).toBeGreaterThan(5);
      expect(t.querySelectorAll('thead th[scope="col"]').length).toBeGreaterThan(1);
      for (const f of t.querySelectorAll('tbody tr'))
        expect(f.querySelector('th[scope="row"]')).not.toBeNull();
    }
  });
});

describe('los modelos de proyección', () => {
  it('cada modelo tiene su tarjeta con qué responde, hipótesis, fiabilidad indicada y límites', () => {
    const { container } = pintar();
    const tarjetas = [...container.querySelectorAll<HTMLElement>('article.met-modelo')];
    expect(tarjetas.length).toBe(recuentos.modelos.length);
    for (const [i, t] of tarjetas.entries()) {
      const m = recuentos.modelos[i];
      expect(t.querySelector('h3')?.textContent).toBe(tituloDeModelo(m?.titulo ?? ''));
      expect([...t.querySelectorAll('h4')].map((h) => h.textContent)).toEqual([
        'Qué responde',
        'Hipótesis',
        'Fiabilidad indicada',
        'Límites',
      ]);
      const texto = TEXTOS_MODELOS[m?.modelo ?? ''];
      expect(t.textContent).toContain(texto?.fiabilidad);
      const listas = t.querySelectorAll('ul');
      expect(listas[1]?.querySelectorAll('li').length).toBe(texto?.limites.length);
      expect(listas[1]?.querySelectorAll('li').length).toBeGreaterThanOrEqual(3);
      expect(t.querySelector('a')?.getAttribute('href')).toBe(
        `${REPOSITORIO}/blob/main/${m?.descripcion ?? ''}`,
      );
    }
  });

  it('los modelos sin salidas dicen que no tienen metadatos de confianza y los demás, su confianza y fecha', () => {
    const { container } = pintar();
    const tarjetas = [...container.querySelectorAll<HTMLElement>('article.met-modelo')];
    for (const [i, t] of tarjetas.entries()) {
      const m = recuentos.modelos[i];
      if (m === undefined) continue;
      if (m.ficheros === 0)
        expect(t.textContent).toContain('Sin ficheros de datos ni metadatos de confianza');
      else {
        expect(t.textContent).toContain(`Confianza de sus ficheros de datos: ${m.confianza ?? ''}`);
        expect(t.textContent).toContain(m.ejecutadoEl ?? '¿?');
      }
    }
  });

  it('la tabla de salidas coincide con los recuentos', () => {
    const { container } = pintar();
    const tabla = tablaPorTitulo(container, 'Salidas publicadas de los modelos de proyección');
    const filas = filasDe(tabla);
    expect(filas.length).toBe(recuentos.modelos.length);
    for (const [i, f] of filas.entries()) {
      const m = recuentos.modelos[i];
      const celdas = [...f.querySelectorAll('th, td')].map((c) => c.textContent);
      expect(celdas[0]).toBe(tituloDeModelo(m?.titulo ?? ''));
      expect(celdas[1]).toBe(formatearNumero(m?.ficheros ?? -1));
      expect(celdas[2]).toBe(m?.confianza ?? 'Sin metadatos');
    }
  });
});

describe('neutralidad y texto', () => {
  it('el texto de la página, sin las tablas de datos, no tiene términos de valoración ni de veredicto', () => {
    const { container } = pintar();
    const copia = container.cloneNode(true) as HTMLElement;
    // Fuera las tablas de datos, los comandos (`code`) y, de las fichas de pendientes, la pregunta y el
    // lugar, que son el registro de afirmaciones y nombres de páginas: no son texto propio.
    for (const t of copia.querySelectorAll(
      '.tabla-datos, code, .met-ficha-pregunta, .met-ficha-estado',
    ))
      t.remove();
    const texto = textoSinInterpretaciones(copia);
    expect(valoracionesEn(texto)).toEqual([]);
    expect(veredictosEn(texto)).toEqual([]);
  });

  it('las tablas con datos propios del proyecto (recuentos y modelos) tampoco', () => {
    const { container } = pintar();
    for (const titulo of [
      'Series contrastadas con una segunda fuente, por resultado',
      'Direcciones de la muestra, por resultado',
      'Salidas publicadas de los modelos de proyección',
      'Afirmaciones registradas por estado de revisión actuarial',
    ]) {
      const texto = tablaPorTitulo(container, titulo).textContent;
      expect(valoracionesEn(texto), titulo).toEqual([]);
      expect(veredictosEn(texto), titulo).toEqual([]);
    }
  });

  it('dice qué no hace la web', () => {
    const { container } = pintar();
    const limites = within(
      container.querySelector<HTMLElement>('#met-limites') ?? container.ownerDocument.body,
    );
    expect(limites.getByRole('heading', { level: 2 }).textContent).toBe('Límites de la web');
    expect(container.textContent).not.toMatch(/No defiende/);
  });
});

describe('nombres legibles', () => {
  it('todo fichero enlazado tiene nombre propio y ningún enlace muestra su ruta', () => {
    const ficheros = [
      ...Object.values(RESPALDO).flatMap((l) => l.map((e) => e.fichero)),
      ...LIMITES.map((l) => l.fichero),
    ];
    for (const f of ficheros) expect(nombreDeFichero(f), f).not.toBe('Fichero del proyecto');
    const { container } = pintar();
    for (const a of container.querySelectorAll('a[href*="/blob/main/"]'))
      expect(a.textContent).not.toMatch(/[\w-]+\.(md|ts|tsx|py|json|yml)\b|\//);
  });

  it('una afirmación pendiente sin nombre propio no enseña su identificador', () => {
    const n = nombreDePendiente('web-nueva-sin-nombre', 'Página «Reformas» (docs/X.md)');
    expect(n.titulo).toBe('Afirmación por revisar');
    expect(n.lugar).toBe('Página «Reformas»');
  });

  it('quita variables internas y conserva lo demás', () => {
    expect(textoPublico('Se calcula (maximaEnParcial = antes-de-reducir, por defecto).')).toBe(
      'Se calcula (por defecto).',
    );
    expect(
      textoPublico('usa la base (lectura lagunasCese = minima-del-regimen); alternativa'),
    ).toBe('usa la base; alternativa');
  });

  it('la versión de un modelo se lee en palabras', () => {
    expect(tituloDeModelo('M · Modelo (v0)')).toBe('M · Modelo (versión preliminar)');
  });
});
