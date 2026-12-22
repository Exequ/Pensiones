import { describe, expect, it } from 'vitest';
import {
  GRUPOS_NAVEGACION,
  PAGINAS_SOBRE_LA_WEB,
  RUTAS_NAVEGACION,
  grupoDeRuta,
  ENLACE_DIRECTO,
  GRUPOS_DESPLEGABLES,
} from './navegacion';
import { SECCIONES } from './secciones';

describe('grupos del menú (única fuente de verdad)', () => {
  it('cada sección de SECCIONES pertenece a un único grupo', () => {
    for (const s of SECCIONES) {
      const grupos = GRUPOS_NAVEGACION.filter((g) => g.enlaces.some((e) => e.slug === s.slug));
      expect(grupos, s.slug).toHaveLength(1);
    }
  });

  it('las páginas generales están en «Sobre la web» y ninguna ruta se repite', () => {
    for (const p of PAGINAS_SOBRE_LA_WEB)
      expect(grupoDeRuta(`/${p.slug}`)?.id).toBe('sobre-la-web');
    const rutas = RUTAS_NAVEGACION.map((e) => e.ruta);
    expect(new Set(rutas).size).toBe(rutas.length);
    expect(rutas).toHaveLength(SECCIONES.length + PAGINAS_SOBRE_LA_WEB.length);
  });

  it('los grupos y su contenido son los acordados', () => {
    expect(GRUPOS_NAVEGACION.map((g) => [g.titulo, g.enlaces.map((e) => e.slug)])).toEqual([
      ['Calcula tu pensión', ['tu-pension']],
      [
        'Cómo funciona',
        ['tipos-de-pension', 'como-se-calcula', 'reformas', 'cobrado-frente-a-cotizado'],
      ],
      [
        'El sistema por dentro',
        ['financiacion-y-deficit', 'hucha', 'cotizantes-y-pensionistas', 'proyecciones'],
      ],
      ['Comparar y contrastar', ['otros-sistemas', 'mitos-y-realidades', 'escala-del-gasto']],
      ['Sobre la web', ['metodologia', 'fuentes']],
    ]);
  });

  it('solo un grupo es directo y tiene una única ruta', () => {
    const directos = GRUPOS_NAVEGACION.filter((g) => g.directo);
    expect(directos.map((g) => g.enlaces.length)).toEqual([1]);
  });

  it('los títulos de grupos y enlaces salen de SECCIONES y no contienen cifras', () => {
    for (const e of RUTAS_NAVEGACION) {
      const s = SECCIONES.find((x) => x.slug === e.slug);
      if (s) expect(e.titulo).toBe(s.tituloNav);
    }
    const textos = [
      ...GRUPOS_NAVEGACION.map((g) => g.titulo),
      ...RUTAS_NAVEGACION.map((e) => e.titulo),
    ];
    for (const t of textos) expect(t).not.toMatch(/\d/);
  });

  it('el enlace directo y los grupos con desplegable reúnen todas las rutas', () => {
    expect(ENLACE_DIRECTO.ruta).toBe('/tu-pension');
    expect([ENLACE_DIRECTO, ...GRUPOS_DESPLEGABLES.flatMap((g) => g.enlaces)]).toEqual(
      RUTAS_NAVEGACION,
    );
  });

  it('la descripción del menú es un fragmento literal del resumen de la página', () => {
    for (const s of SECCIONES) {
      const fragmento = s.resumenMenu.replace(/\.$/, '');
      expect(s.resumen.toLowerCase(), s.slug).toContain(fragmento.toLowerCase());
      expect(s.resumenMenu, s.slug).toMatch(/^[^\d]{20,110}\.$/);
    }
  });

  it('la frase del índice de la portada tiene diez palabras como máximo y ninguna cifra (fase UX4)', () => {
    for (const s of SECCIONES) {
      expect(s.fraseIndice.split(/\s+/).length, s.slug).toBeLessThanOrEqual(10);
      expect(s.fraseIndice, s.slug).toMatch(/^[^\d]{20,}\.$/);
    }
  });
});
