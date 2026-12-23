/**
 * Página «Mitos y realidades»: estructura de cada tarjeta, índice, orden del catálogo, enlaces y
 * cálculos que se muestran. La neutralidad y la ausencia de cifras escritas a mano se comprueban en
 * `neutralidad.test.tsx` y en `scripts/mitos-fase.test.ts`.
 */
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { irAEncabezado } from '../../components/anclas';
import { buscarSeccion } from '../secciones';
import { definicionPorId } from '../../contenido/definiciones';
import { catalogo, datosMitos } from './datos-mitos';
import { datosJubilados } from './datos-jubilados';
import { formatearNumero, formatearPorcentaje } from '../../engine/formato';
import CuerpoPobreza from './CuerpoPobreza';
import CuerpoSolvencia from './CuerpoSolvencia';
import MitosYRealidades from './Pagina';
import { mitoPendienteDeRevision } from './revision';
import { TARJETAS } from './tarjetas';

/** Tarjetas sin gráficos propios hasta que se descarga su cuerpo diferido. */
const CON_CUERPO_DIFERIDO = ['mas-cotizantes-sistema-mas-sano'];

function pintar() {
  return render(
    <MemoryRouter>
      <MitosYRealidades />
    </MemoryRouter>,
  );
}

/** Conclusión entera de una tarjeta: la respuesta corta y lo que sigue al abrirla (fase UX8a). */
const conclusion = (t: Element | null | undefined): string =>
  [...(t?.querySelectorAll('.mito-respuesta, .mito-resumen') ?? [])]
    .map((x) => x.textContent)
    .join(' ');

const tarjetas = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('section.mito')];

describe('página «Mitos y realidades»', () => {
  it('renderiza el título y sustituye el marcador en construcción', () => {
    pintar();
    expect(
      screen.getByRole('heading', { level: 1, name: buscarSeccion('mitos-y-realidades').titulo }),
    ).toBeInTheDocument();
    expect(screen.queryByText('En construcción')).not.toBeInTheDocument();
  });

  it('hay una tarjeta por afirmación del catálogo, en el orden del catálogo', () => {
    const { container } = pintar();
    const mitos = catalogo().mitos;
    expect(Object.keys(TARJETAS).sort()).toEqual(mitos.map((m) => m.id).sort());
    expect(tarjetas(container).map((t) => t.id)).toEqual(mitos.map((m) => m.id));
  });

  it('cada tarjeta lleva el enunciado literal, definiciones, «Cómo leerlo» y fuente', () => {
    const { container } = pintar();
    const mitos = catalogo().mitos;
    tarjetas(container).forEach((t, i) => {
      const mito = mitos[i]!;
      const titulo = t.querySelector('h2');
      expect(titulo?.textContent, mito.id).toBe(mito.enunciado);
      const nombres = [...t.querySelectorAll('.mito-definiciones dfn')].map((n) => n.textContent);
      expect(nombres, mito.id).toEqual(
        mito.definiciones.map((d) =>
          d.definicionId === undefined ? d.nombre : definicionPorId(d.definicionId).termino,
        ),
      );
      // Las tarjetas cuyo cuerpo es diferido (fase R11) se comprueban aparte, con su cuerpo.
      if (!CON_CUERPO_DIFERIDO.includes(mito.id)) {
        expect(
          t.querySelectorAll('.como-leerlo, .grafico-panel--lectura').length,
          `«Cómo leerlo» de ${mito.id}`,
        ).toBeGreaterThan(0);
        expect(
          t.querySelector('.linea-fuente, .grafico-boton--fuente'),
          `fuente de ${mito.id}`,
        ).not.toBeNull();
      }
      expect(t.textContent).toContain('Qué se puede medir');
      expect(t.textContent).toContain('Definiciones alternativas');
      expect(t.textContent).toContain('Límites de los datos');
      for (const texto of mito.noSePuedeConcluir) expect(t.textContent).toContain(texto);
      for (const texto of mito.faltan ?? []) expect(t.textContent).toContain(texto);
    });
  });

  it('cada afirmación se ve con su respuesta corta y la explicación, plegada, se abre con su botón', async () => {
    const usuario = userEvent.setup();
    const { container } = pintar();
    for (const t of tarjetas(container)) {
      const boton = t.querySelector<HTMLButtonElement>('h2 > button')!;
      const panel = document.getElementById(boton.getAttribute('aria-controls') ?? '')!;
      const respuesta = document.getElementById(boton.getAttribute('aria-describedby') ?? '')!;
      // Frases enteras, fuera del panel.
      expect(respuesta.textContent.trim(), t.id).toMatch(/^\p{Lu}.*\S\.$/u);
      expect(panel.contains(respuesta), t.id).toBe(false);
      expect(boton.getAttribute('aria-expanded'), t.id).toBe('false');
      expect(panel.getAttribute('hidden'), t.id).toBe('until-found');
      expect(panel.querySelector('.mito-detalle'), t.id).not.toBeNull();
      // Lo que sigue no repite la respuesta corta.
      const resto = panel.querySelector('.mito-resumen')?.textContent ?? '';
      expect(resto.includes(respuesta.textContent.trim()), t.id).toBe(false);
    }
    const primera = tarjetas(container)[0]!;
    const boton = primera.querySelector<HTMLButtonElement>('h2 > button')!;
    await usuario.click(boton);
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(primera.querySelector('.mito-panel')?.hasAttribute('hidden')).toBe(false);
    await usuario.click(boton);
    expect(primera.querySelector('.mito-panel')?.getAttribute('hidden')).toBe('until-found');
  });

  it('un enlace a algo de dentro de una explicación la abre, y la búsqueda del navegador también', () => {
    const { container } = pintar();
    const [primera, segunda] = tarjetas(container);
    const dentro = primera!.querySelector('.mito-panel h3')!;
    dentro.id = 'destino-de-prueba';
    act(() => {
      irAEncabezado('destino-de-prueba');
    });
    expect(document.activeElement).toBe(dentro);
    expect(primera!.querySelector('h2 > button')?.getAttribute('aria-expanded')).toBe('true');
    act(() => {
      segunda!.querySelector('.mito-panel')!.dispatchEvent(new Event('beforematch'));
    });
    expect(segunda!.querySelector('h2 > button')?.getAttribute('aria-expanded')).toBe('true');
  });

  it('los subtítulos de «Definiciones y límites» dicen qué hay debajo', () => {
    const { container } = pintar();
    const subtitulos = [...container.querySelectorAll('.mito-detalle .plegable-subtitulo')].map(
      (h) => h.textContent,
    );
    expect(subtitulos).not.toContain('Más detalle');
    expect(subtitulos).not.toContain('');
    for (const s of ['El Fondo, en meses de gasto', 'Otras medidas del déficit'])
      expect(subtitulos).toContain(s);
    expect(subtitulos.filter((s) => s === 'Confianza del modelo')).toHaveLength(2);
  });

  it('cada gráfico lleva imagen con nombre, tabla alternativa y fuente', () => {
    const { container } = pintar();
    const figuras = [...container.querySelectorAll('figure.grafico')];
    expect(figuras.length).toBeGreaterThanOrEqual(12);
    for (const f of figuras) {
      const titulo = f.querySelector('.grafico-titulo')?.textContent ?? '';
      const svg = f.querySelector('svg[role="img"]');
      expect(svg, titulo).not.toBeNull();
      expect(svg?.getAttribute('aria-label')).toBe(titulo);
      expect(f.querySelectorAll('tbody tr').length, titulo).toBeGreaterThan(0);
      expect(f.querySelector('.grafico-boton--fuente'), titulo).not.toBeNull();
    }
  });

  it('el índice enlaza con todas las afirmaciones, en orden, y mueve el foco al título', async () => {
    const usuario = userEvent.setup();
    const { container } = pintar();
    const indice = screen.getByRole('navigation', { name: 'Afirmaciones' });
    const enlaces = within(indice).getAllByRole('link');
    const mitos = catalogo().mitos;
    expect(enlaces.map((a) => a.textContent)).toEqual(mitos.map((m) => m.enunciado));
    // jsdom no implementa scrollIntoView.
    Element.prototype.scrollIntoView = () => undefined;
    await usuario.click(enlaces[3]!);
    const titulo = container.ownerDocument.activeElement;
    expect(titulo?.id).toBe(`${mitos[3]!.id}-titulo`);
    // Y abre la afirmación (fase UX8a); las demás siguen cerradas.
    expect(titulo?.querySelector('button')?.getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelectorAll('.mito-boton[aria-expanded="true"]')).toHaveLength(1);
  });

  it('los enlaces a otras páginas apuntan a rutas de secciones existentes', () => {
    const { container } = pintar();
    const rutas = [...container.querySelectorAll<HTMLAnchorElement>('.mito-enlaces a')].map((a) =>
      a.getAttribute('href'),
    );
    expect(rutas.length).toBeGreaterThan(12);
    for (const r of rutas) expect(r).toMatch(/^\/[a-z-]+$/);
  });

  it('no muestra el estado de la revisión interna del catálogo (voz de la web, fase R1); el catálogo lo conserva', () => {
    const { container } = pintar();
    const mitos = catalogo().mitos;
    expect(tarjetas(container)).toHaveLength(mitos.length);
    tarjetas(container).forEach((t, i) => {
      expect(t.querySelector('.mito-estado'), mitos[i]?.id).toBeNull();
      expect(t.textContent, mitos[i]?.id).not.toMatch(/revisi[oó]n actuarial/i);
    });
  });

  it('la etiqueta «pendiente de revisión» sale de los datos, con su definición del módulo', () => {
    const { container } = pintar();
    const mitos = catalogo().mitos;
    let conEtiqueta = 0;
    tarjetas(container).forEach((t, i) => {
      const mito = mitos[i]!;
      const etiqueta = t.querySelector('.mito-revision > summary');
      if (mitoPendienteDeRevision(mito)) {
        conEtiqueta += 1;
        expect(etiqueta?.textContent, mito.id).toBe('Pendiente de revisión');
        expect(t.querySelector('.mito-revision .definicion'), mito.id).not.toBeNull();
      } else {
        expect(etiqueta, mito.id).toBeNull();
      }
    });
    expect(conEtiqueta).toBe(mitos.filter(mitoPendienteDeRevision).length);
    expect(conEtiqueta).toBeGreaterThan(0);
  });

  it('el catálogo conserva el estado de la revisión', () => {
    const mitos = catalogo().mitos;
    // El estado sigue en los datos (y en «Metodología», que lista las afirmaciones pendientes).
    for (const mito of mitos) {
      expect(['pendiente', 'revisada'], mito.id).toContain(mito.revisionActuarial);
      if (mito.revisionActuarial === 'revisada')
        expect(mito.respuestaActuarial, mito.id).toMatch(/\S/);
    }
  });
});

describe('cuerpos diferidos (fase R11)', () => {
  it('los gráficos de pobreza llevan una sola fuente por gráfico, su definición y «Cómo leerlo»', () => {
    const { container } = render(
      <MemoryRouter>
        <CuerpoPobreza />
      </MemoryRouter>,
    );
    expect(container.querySelectorAll('figure').length).toBe(3);
    expect(container.querySelectorAll('.definicion').length).toBe(2);
    expect(container.querySelectorAll('.como-leerlo').length).toBeGreaterThan(0);
    for (const f of container.querySelectorAll('figure')) {
      expect(f.querySelector('figcaption'), f.textContent).not.toBeNull();
    }
  });

  it('la tarjeta «más cotizantes, sistema más sano» atribuye la lectura a sus autores', () => {
    const { container } = render(
      <MemoryRouter>
        <CuerpoSolvencia />
      </MemoryRouter>,
    );
    const texto = container.textContent;
    expect(texto).toMatch(/documento de trabajo de los autores/);
    expect(texto).not.toMatch(/esta web no la adopta|no son datos oficiales/);
    // La conclusión, atribuida una vez con «Según…», está en la tarjeta (fase RV).
    const tarjeta = pintar().container.querySelector('#mas-cotizantes-sistema-mas-sano');
    expect(tarjeta?.querySelector('.mito-respuesta')?.textContent).toMatch(
      /^No necesariamente\. Según el balance actuarial de un grupo de autores académicos \(Garvey/,
    );
    expect(container.querySelectorAll('table').length).toBeGreaterThan(0);
    expect(container.querySelector('.linea-fuente')).not.toBeNull();
  });
});

describe('cálculos que muestra la página', () => {
  it('las filas de revalorización coinciden con /data y declaran los huecos que haya (ninguno desde la fase RC3)', () => {
    const d = datosMitos().ipc;
    expect(d.aniosSinRevalorizacion).toEqual([]);
    expect(d.filas.find((f) => f.anio === 2012)?.revalorizacion).toBe(1);
    for (const [desde, hasta] of d.aniosSinRevalorizacion) {
      for (let a = desde; a <= hasta; a++) {
        const fila = d.filas.find((f) => f.anio === a);
        expect(fila?.revalorizacion, `revalorización ${a}`).toBeNull();
        expect(fila?.diferenciaMedia, `diferencia ${a}`).toBeNull();
      }
    }
  });

  it('la tarjeta del IPC no publica ningún acumulado', () => {
    const { container } = pintar();
    const t = container.querySelector('#pensiones-siempre-con-el-ipc');
    expect(t?.textContent).toMatch(/no el acumulado/);
    expect(t?.textContent).not.toMatch(/acumulado de \w+ por ciento/);
  });

  it('la tarjeta del IPC resume la regla de 2011 de los BOE: suspensión, porcentaje de las excluidas y huecos que quedan (Fase 5-A4)', () => {
    const { container } = pintar();
    const t = container.querySelector('#pensiones-siempre-con-el-ipc');
    const r = datosMitos().ipc.regla2011;
    const tabla = [...(t?.querySelectorAll('table') ?? [])].find((x) =>
      /general nula y excepciones/.test(x.querySelector('caption')?.textContent ?? ''),
    );
    if (!tabla) throw new Error('Sin la tabla de la regla de 2011');
    const filas = [...tabla.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.querySelectorAll('th, td')].map((c) => c.textContent),
    );
    expect(filas).toHaveLength(3);
    expect(filas[0]?.[1]).toBe('Suspendida');
    expect(r.excluidas.valor).toBe(1);
    expect(filas[1]?.[1]).toBe('1,0\u00a0%');
    expect(filas[2]?.[1]).toBe('2,3\u00a0%');
    // cita el artículo y la norma de cada fila
    expect(filas[0]?.[2]).toMatch(/Artículo 4\.Uno/);
    expect(filas[1]?.[2]).toMatch(/Exposición de motivos/);
    // el año de la regla se registra como incremento nulo (consulta del 9-12-2026, B40) y el
    // siguiente es el 1 % del RDL 20/2011 (fase RC3): la serie ya no tiene años sin norma
    const texto = t?.textContent ?? '';
    expect(texto).toMatch(/se registra como un incremento nulo/);
    expect(texto).not.toMatch(/no tiene porcentaje general/);
    expect(texto).toMatch(/no el acumulado/);
    // la serie general registra el año de la regla como incremento nulo, con sus excepciones
    expect(datosMitos().ipc.filas.find((f) => f.anio === r.anio)?.revalorizacion).toBe(0);
  });

  it('la tarjeta de «cobran más de lo cotizado» concluye con las cifras de M7 y de Devesa et al. y enlaza la página del cálculo', () => {
    const { container } = pintar();
    const t = container.querySelector('#jubilados-cobran-mas-de-lo-cotizado');
    const resumen = conclusion(t);
    const d = datosJubilados();
    const dos = (v: number) => formatearNumero(v, { decimales: 2 });
    expect(resumen).toMatch(/^En promedio, sí\./);
    for (const v of [d.imputable.minimo, d.imputable.maximo, d.total.minimo, d.total.maximo])
      expect(resumen).toContain(dos(v));
    // El promedio es el de Devesa et al., con un solo descuento, y la condición va en la respuesta.
    expect(resumen).toContain(
      `Contando solo la parte de la cotización que corresponde a la jubilación, ${d.devesa.cita} obtienen ${dos(d.devesa.fdeaContributivo)} euros cobrados por cada euro cotizado`,
    );
    expect(resumen).toContain(formatearPorcentaje(d.devesa.descuento, { maxDecimales: 2 }));
    expect(d.devesa.fdeaContributivo).toBeGreaterThan(1);
    expect(resumen).not.toMatch(/del conjunto de los jubilados|no se puede comparar/);
    // Todas las personas tipo cobran más de lo que cotizaron para la jubilación.
    expect(d.imputable.minimo).toBeGreaterThan(1);
    // La persona tipo se jubila en el año de los euros de M7 a los 65 años.
    expect(d.anio - d.cohorte).toBe(65);
    const enlace = t?.querySelector('.mito-resumen a');
    expect(enlace?.getAttribute('href')).toBe('/cobrado-frente-a-cotizado');
  });

  it('el saldo se presenta con sus tres medidas', () => {
    const d = datosMitos().saldo;
    expect(d.medidas).toHaveLength(3);
    expect(d.diferencias).toHaveLength(3);
  });

  it('las tres medidas de la relación afiliados/pensiones son series distintas', () => {
    const d = datosMitos().cotizantes;
    const ids = [d.porPensionistaDiciembre, d.porPensionMediaAnual, d.porPensionUltimoDia].map(
      (s) => s.serie.id,
    );
    expect(new Set(ids).size).toBe(3);
  });
});
