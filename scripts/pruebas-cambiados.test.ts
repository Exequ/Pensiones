import { describe, expect, it } from 'vitest';
import { SECCIONES } from '../src/modules/secciones.ts';
import { efectoDe } from './lib/correspondencias-pruebas.ts';
import {
  GREP_HUMO,
  grepPorRuta,
  planificarE2e,
  planificarVitest,
  rutasDeEspecificacion,
} from './lib/pruebas-cambiados.ts';

const slugs = SECCIONES.map((s) => s.slug);
const rutasWeb = ['/', ...slugs.map((s) => `/${s}`), '/fuentes', '/cambios', '/diseno'];
const especificaciones = new Map<string, string>([
  ['e2e/hucha.spec.ts', "await page.goto(url('/hucha'));"],
  ['e2e/proyecciones-financiero.spec.ts', "const RUTA = '/proyecciones'; goto(url('/hucha'))"],
  ['e2e/mitos.spec.ts', "const RUTA = '/mitos-y-realidades';"],
  ['e2e/sitio.spec.ts', "'/hucha' '/mitos-y-realidades'"],
]);

describe('correspondencias de pruebas (fase RP)', () => {
  it('reconoce las rutas que nombra una especificación', () => {
    expect(rutasDeEspecificacion("goto(url('/hucha?x=1'))", rutasWeb)).toEqual(['/hucha']);
    expect(rutasDeEspecificacion("'/hucha-x'", rutasWeb)).toEqual([]);
  });

  it('un cambio en una página elige las especificaciones que la nombran, sin las transversales', () => {
    const plan = planificarE2e(['src/modules/hucha/Pagina.tsx'], slugs, rutasWeb, especificaciones);
    expect(plan.modo).toBe('especificas');
    expect(plan.rutas).toEqual(['/hucha']);
    expect(plan.especificaciones).toEqual([
      'e2e/hucha.spec.ts',
      'e2e/proyecciones-financiero.spec.ts',
    ]);
  });

  it('un cambio compartido pasa al conjunto de humo', () => {
    for (const f of [
      'src/components/Chart.tsx',
      'src/styles/tokens.css',
      'playwright.config.ts',
      'src/engine/formato.ts',
    ]) {
      expect(planificarE2e([f], slugs, rutasWeb, especificaciones).modo).toBe('humo');
    }
  });

  it('un fichero desconocido pasa al humo y la documentación no ejecuta nada', () => {
    expect(efectoDe('algo/raro.xyz', slugs).tipo).toBe('compartido');
    expect(
      planificarE2e(['docs/DECISIONES.md', 'src/x.test.ts'], slugs, rutasWeb, especificaciones)
        .modo,
    ).toBe('nada');
  });

  it('una especificación cambiada se ejecuta a sí misma', () => {
    const plan = planificarE2e(['e2e/mitos.spec.ts'], slugs, rutasWeb, especificaciones);
    expect(plan.especificaciones).toEqual(['e2e/mitos.spec.ts']);
  });

  it('las expresiones de --grep escapan y casan con los títulos de sitio.spec.ts', () => {
    expect(new RegExp(grepPorRuta(['/hucha'])).test('todas las rutas /hucha carga y recarga')).toBe(
      true,
    );
    expect(new RegExp(grepPorRuta(['/hucha'])).test('todas las rutas /hucha-x carga')).toBe(false);
    expect(new RegExp(GREP_HUMO).test('todas las rutas /diseno carga y recarga sin errores')).toBe(
      true,
    );
  });

  it('Vitest: motor y datos completo; código relacionado; documentos que una prueba cita', () => {
    const pruebas = new Map([['scripts/x.test.ts', "leer('docs/FUENTES.md')"]]);
    expect(planificarVitest(['src/engine/formato.ts'], pruebas).modo).toBe('completo');
    expect(planificarVitest(['data/sistema/a.json'], pruebas).modo).toBe('completo');
    expect(planificarVitest(['src/modules/hucha/Pagina.tsx'], pruebas)).toMatchObject({
      modo: 'relacionados',
      ficheros: ['src/modules/hucha/Pagina.tsx'],
    });
    expect(planificarVitest(['docs/FUENTES.md'], pruebas).ficheros).toEqual(['scripts/x.test.ts']);
    expect(planificarVitest(['docs/OTRO.md'], pruebas).modo).toBe('nada');
  });
});
