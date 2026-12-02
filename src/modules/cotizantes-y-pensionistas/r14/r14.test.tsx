/**
 * Fase R14: serie larga de afiliados por pensión, afiliados por nacionalidad con la descomposición
 * «población × tasa» y pensión media de las altas frente a la de las bajas. Comprueba la procedencia
 * de los ficheros, los cálculos contra los datos y que los cuerpos se pintan con sus definiciones y
 * sin cifras ni nombres de fichero escritos a mano en el texto.
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { definicionPorId } from '../../../contenido/definiciones';
import { APARTADOS } from '../apartados';
import CuerpoNacionalidad from './CuerpoNacionalidad';
import CuerpoSerieLarga from './CuerpoSerieLarga';
import CuerpoSustitucion from './CuerpoSustitucion';
import { CLASES_BEL, datosR14 } from './datos-r14';
import { DEFINICIONES_R14, fuentesDefinicionR14 } from './fuentes-r14';

describe('fase R14: cálculos con los datos', () => {
  const d = datosR14();

  it('la serie larga empieza antes que las de la Seguridad Social y llega al mismo último año', () => {
    const primero = d.ratio.cociente[0]?.anio ?? Infinity;
    const ss = d.ratio.contrasteAfiliados.datoSeguridadSocial;
    expect(primero).toBeLessThan(Number(ss.period) - 10);
    expect(d.ratio.cociente.at(-1)?.anio).toBe(Number(ss.period));
  });

  it('el contraste con la Seguridad Social cubre todos los años comunes', () => {
    expect(d.ratio.contrasteAfiliados.comunes).toBeGreaterThan(10);
    expect(d.ratio.contrasteAfiliados.distintos.length).toBeLessThan(
      d.ratio.contrasteAfiliados.comunes / 2,
    );
    for (const x of d.ratio.contrastePensiones.distintos) {
      expect(Math.abs(x.diferencia)).toBeLessThan(1000);
    }
  });

  it('el cociente de sustitución es la pensión media de las altas entre la de las bajas', () => {
    for (const { clave } of CLASES_BEL) {
      const c = d.sustitucion.porClase[clave];
      expect(c.cociente.length).toBeGreaterThan(0);
      for (const p of c.cociente) {
        const a = c.mediaAltas.find((x) => x.anio === p.anio)?.valor ?? NaN;
        const b = c.mediaBajas.find((x) => x.anio === p.anio)?.valor ?? NaN;
        expect(p.valor).toBeCloseTo(a / b, 12);
      }
    }
  });

  it('las aportaciones por nacionalidad suman la variación del total', () => {
    for (const f of d.nacionalidad.filas.slice(1)) {
      expect((f.variacionEspanola ?? 0) + (f.variacionResto ?? 0)).toBeCloseTo(
        f.variacionTotal ?? NaN,
        6,
      );
    }
  });

  it('los dos efectos de «población × tasa» suman la variación de cada grupo', () => {
    for (const filas of [d.poblacion.descomposicionEspanola, d.poblacion.descomposicionResto]) {
      expect(filas.length).toBeGreaterThan(5);
      for (const f of filas.filter((x) => x.variacion !== null)) {
        expect((f.efectoPoblacion ?? 0) + (f.efectoTasa ?? 0)).toBeCloseTo(f.variacion ?? NaN, 4);
      }
    }
  });
});

describe('fase R14: definiciones y textos', () => {
  it('cada definición nueva existe y todas sus referencias tienen fuente', () => {
    for (const id of DEFINICIONES_R14) {
      const def = definicionPorId(id);
      for (const ref of def.datos) expect(fuentesDefinicionR14(ref), ref).toBeDefined();
    }
  });

  it('los títulos de los apartados nuevos no llevan cifras', () => {
    for (const a of [APARTADOS.serieLarga, APARTADOS.nacionalidad, APARTADOS.sustitucion]) {
      expect(a.titulo).not.toMatch(/\d/);
    }
  });

  it.each([
    ['serie larga', CuerpoSerieLarga, 'afiliados-por-pension-serie-larga'],
    ['nacionalidad', CuerpoNacionalidad, 'descomposicion-poblacion-por-tasa'],
    ['sustitución', CuerpoSustitucion, 'efecto-sustitucion-pensiones'],
  ] as const)('el cuerpo «%s» se pinta con su definición y sin nombres de fichero', (_n, C, id) => {
    const { container } = render(<C />);
    expect(container.querySelector(`#definicion-${id}`)).not.toBeNull();
    expect(
      container.querySelectorAll('figure').length + container.querySelectorAll('table').length,
    ).toBeGreaterThan(0);
    const texto = container.textContent;
    expect(texto).not.toMatch(/\.json|\.csv|PEN-\d|data-raw/);
    expect(texto).not.toMatch(/Interpretación/);
  });
});
