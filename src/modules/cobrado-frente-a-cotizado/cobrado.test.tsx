/**
 * Fase R13 «Cobrado frente a cotizado»: datos de M7 y de Devesa et al. (2025), ejemplos generados
 * desde los datos, selectores con estado en la dirección, confianza visible, variantes (complemento a
 * mínimos y viudedad del porcentaje alto).
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { definicionPorId } from '../../contenido/definiciones';
import resultadosJson from '../../../data/proyecciones/m7-resultados.json';
import {
  buscarFila,
  DESCUENTO_POR_DEFECTO,
  ejemplo,
  INDICES_DESCUENTO,
  resumenTema9,
} from '../../engine/cobrado-cotizado';
import { formatearNumero, formatearPorcentaje } from '../../engine/formato';
import { buscarFilaM7b } from '../../engine/cobrado-cotizado';
import { buscarFilaNoCotizado } from '../../engine/no-cotizado';
import { datosCobrado, varianteViudedad } from './datos-cobrado';
import { anios, etiquetaDescuento, euros } from './etiquetas';
import { ESTADO_POR_DEFECTO, escribirEstado, leerEstado } from './estado-url';
import { DEFINICIONES_COBRADO, fuentesDefinicionCobrado } from './fuentes-cobrado';
import Pagina from './Pagina';
import { APARTADOS } from './apartados';

function Ubicacion() {
  const { search } = useLocation();
  return <output data-testid="ubicacion">{search}</output>;
}

const pintar = (ruta = '/cobrado-frente-a-cotizado') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Pagina />
      <Ubicacion />
    </MemoryRouter>,
  );

const pct = (x: number) => formatearPorcentaje(x, { decimales: 2 });
const PRINCIPAL = {
  persona: 'B',
  sexo: 'hombres',
  viudedad: 'no',
  tipoCotizacion: 'imputable',
  mortalidad: 'ine_cohorte',
  complemento: 'sin',
} as const;

describe('datos', () => {
  const d = datosCobrado();

  it('hay una fila por persona, sexo, viudedad, tipo y mortalidad en la medida principal', () => {
    for (const persona of ['A', 'B', 'C'] as const)
      for (const sexo of ['hombres', 'mujeres'] as const)
        for (const viudedad of ['no', 'si'] as const)
          for (const tipoCotizacion of ['imputable', 'total'] as const)
            for (const mortalidad of ['ine_cohorte', 'pensionistas'] as const)
              expect(() =>
                buscarFila(d.filas, {
                  ...PRINCIPAL,
                  persona,
                  sexo,
                  viudedad,
                  tipoCotizacion,
                  mortalidad,
                }),
              ).not.toThrow();
  });

  it('la medida desde el inicio de la vida laboral es menor que la de a la jubilación', () => {
    for (const f of d.filas.filter((x) => x.mortalidad !== 'ine_periodo')) {
      expect(f.tirApriori).toBeLessThan(f.tirJub);
      f.mwrJub.forEach((m, i) => {
        expect(f.mwrApriori[i]).toBeLessThan(m);
      });
    }
  });

  it('el cociente baja al subir el tipo de descuento', () => {
    for (const f of d.filas) {
      expect(f.mwrJub[0]).toBeGreaterThan(f.mwrJub[1]);
      expect(f.mwrJub[1]).toBeGreaterThan(f.mwrJub[2]);
    }
  });

  it('el ejemplo usa el valor actual al 2 % real: vc_jub_2, vp_jub_2 y mwr_jub_2 de los datos', () => {
    expect(DESCUENTO_POR_DEFECTO).toBe(2);
    expect(d.tiposDescuento[DESCUENTO_POR_DEFECTO]).toBe(0.02);
    const ids = resultadosJson.columnas.map((c) => c.id);
    const celda = (fila: readonly (string | number)[], id: string) => fila[ids.indexOf(id)];
    for (const sexo of ['hombres', 'mujeres'] as const) {
      const f = buscarFila(d.filas, { ...PRINCIPAL, sexo });
      const crudo = resultadosJson.filas.find(
        (r) =>
          celda(r, 'persona') === 'B' &&
          celda(r, 'sexo') === sexo &&
          celda(r, 'viudedad') === 'no' &&
          celda(r, 'tipo_cotizacion') === 'imputable' &&
          celda(r, 'mortalidad') === 'ine_cohorte' &&
          celda(r, 'complemento_minimos') === 'sin',
      );
      expect(crudo).toBeDefined();
      const e = ejemplo(f);
      expect(e.cotizado).toBe(celda(crudo ?? [], 'vc_jub_2'));
      expect(e.cobrado).toBe(celda(crudo ?? [], 'vp_jub_2'));
      expect(e.porEuro).toBe(celda(crudo ?? [], 'mwr_jub_2'));
      // El cociente que se muestra es vp/vc (el de M7 lleva diez cifras significativas).
      expect(e.porEuro).toBeCloseTo(e.cobrado / e.cotizado, 8);
      // Con viudedad se suman las dos pensiones.
      const v = buscarFila(d.filas, { ...PRINCIPAL, sexo, viudedad: 'si' });
      expect(ejemplo(v).cobrado).toBe(v.cobradoJubilacion[2] + v.cobradoViudedad[2]);
    }
  });

  it('el selector ofrece 2 %, 1 % y 0 % rotulado como sin descontar, en ese orden', () => {
    expect([...INDICES_DESCUENTO]).toEqual([2, 1, 0]);
    expect(etiquetaDescuento(0)).toBe(
      `${formatearPorcentaje(0, { maxDecimales: 2 })} (sin descontar, solo actualizado con el IPC)`,
    );
  });

  it('la confianza de M7 es baja y el contraste con el tema 9 la explica', () => {
    expect(d.confianza).toBe('baja');
    const r = resumenTema9(d.tema9.filas);
    expect(r.dentro + r.fuera).toBe(r.comparaciones);
    expect(r.fuera).toBeGreaterThan(0);
    expect(r.mayorDiferencia).toBeGreaterThan(d.toleranciaTema9);
  });

  it('hay variante de la viudedad del porcentaje alto para cada persona, sexo y tipo', () => {
    for (const persona of ['A', 'B', 'C'] as const)
      for (const sexo of ['hombres', 'mujeres'] as const)
        for (const tipo of ['imputable', 'total'] as const)
          expect(varianteViudedad(d, persona, sexo, tipo)).toBeDefined();
  });

  it('Devesa et al. (2025): el FdEA con complementos supera al contributivo y al de un solo tipo', () => {
    const v = d.devesa;
    expect(v.fdea).toBeGreaterThan(v.fdeaContributivo);
    expect(v.fdea).toBeGreaterThan(v.fdeaMismoTipo);
    expect(v.fdeaContributivo).toBeGreaterThan(v.fdeaContributivoMismoTipo);
    for (const dato of v.datos) expect(dato.source.url).toMatch(/fedea\.net/);
  });

  it('cada definición de la página tiene la fuente de todas sus referencias', () => {
    const fuentes = fuentesDefinicionCobrado(d);
    for (const id of DEFINICIONES_COBRADO)
      for (const ref of definicionPorId(id).datos) expect(fuentes(ref), ref).toBeDefined();
  });
});

describe('estado en la dirección', () => {
  it('por defecto no escribe nada y vuelve al valor por defecto con valores no admitidos', () => {
    expect(escribirEstado(ESTADO_POR_DEFECTO).toString()).toBe('');
    expect(leerEstado(new URLSearchParams('persona=x&descuento=7'))).toEqual(ESTADO_POR_DEFECTO);
  });

  it('los enlaces antiguos con descuento=0, 1 o 2 siguen funcionando', () => {
    expect(leerEstado(new URLSearchParams('descuento=0')).descuento).toBe(0);
    expect(leerEstado(new URLSearchParams('descuento=1')).descuento).toBe(1);
    expect(leerEstado(new URLSearchParams('descuento=2')).descuento).toBe(2);
    expect(leerEstado(new URLSearchParams('')).descuento).toBe(2);
    expect(escribirEstado({ ...ESTADO_POR_DEFECTO, descuento: 2 }).has('descuento')).toBe(false);
  });

  it('ida y vuelta', () => {
    const e = {
      persona: 'A',
      sexo: 'mujeres',
      viudedad: 'si',
      tipo: 'total',
      mortalidad: 'pensionistas',
      descuento: 0,
    } as const;
    expect(leerEstado(escribirEstado(e))).toEqual(e);
    expect(escribirEstado(e).toString()).toBe(
      'persona=minima&sexo=mujer&viudedad=si&tipo=total&mortalidad=pensionistas&descuento=0',
    );
  });
});

describe('página', () => {
  const d = datosCobrado();

  it('los dos ejemplos salen de los datos, antes de los selectores', () => {
    pintar();
    const h = ejemplo(buscarFila(d.filas, PRINCIPAL));
    const m = ejemplo(buscarFila(d.filas, { ...PRINCIPAL, sexo: 'mujeres' }));
    const seccion = screen.getByRole('region', { name: 'Dos ejemplos' });
    const texto = seccion.textContent;
    expect(texto).toContain(`${formatearNumero(h.porEuro, { decimales: 2 })} euros`);
    expect(texto).toContain(`${formatearNumero(m.porEuro, { decimales: 2 })} euros`);
    expect(texto).toContain(pct(h.tir));
    expect(texto).toContain(pct(m.tir));
    expect(texto).toContain(euros(h.cotizado));
    expect(texto).toContain(euros(h.cobrado));
    expect(texto).toContain(euros(m.cobrado));
    expect(texto).toContain(`${anios(h.fila.esperanzaVida)} años`);
    expect(texto).toContain(
      `con un interés real del ${formatearPorcentaje(0.02, { maxDecimales: 2 })}`,
    );
    expect(texto).not.toContain('sin descontar');
    const calculo = screen.getByRole('region', { name: /Elige la persona/ });
    expect(
      seccion.compareDocumentPosition(calculo) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('la confianza no es un aviso de cabecera: se dice en palabras junto al contraste (fase RV)', () => {
    const { container } = pintar();
    expect(container.querySelector('.pagina-cabecera + .hist-aviso')).toBeNull();
    expect(container.querySelector('.hist-aviso')?.textContent ?? '').not.toMatch(/confianza/i);
    const confianza = screen.getByTestId('cc-confianza');
    expect(confianza.textContent).toMatch(/tienen confianza baja\.$/);
    expect(confianza.closest('section')?.getAttribute('aria-labelledby')).toBe(
      APARTADOS.lectura.destino,
    );
    expect(confianza.closest('details')).toBeNull();
  });

  it('los selectores cambian la cifra y la dirección', () => {
    pintar();
    const resultado = () => screen.getByTestId('cc-resultado').textContent;
    expect(resultado()).toContain(pct(buscarFila(d.filas, PRINCIPAL).tirJub));
    fireEvent.click(screen.getByRole('radio', { name: 'Base máxima' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Mujer' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Tipo total de contingencias comunes' }));
    const f = buscarFila(d.filas, {
      ...PRINCIPAL,
      persona: 'C',
      sexo: 'mujeres',
      tipoCotizacion: 'total',
    });
    expect(resultado()).toContain(pct(f.tirJub));
    expect(resultado()).toContain(pct(f.tirApriori));
    expect(screen.getByTestId('ubicacion').textContent).toBe(
      '?persona=maxima&sexo=mujer&tipo=total',
    );
  });

  it('el estado se lee de la dirección; la base mínima muestra el complemento con su aviso', () => {
    pintar('/cobrado-frente-a-cotizado?persona=minima&descuento=0');
    const con = buscarFila(d.filas, { ...PRINCIPAL, persona: 'A', complemento: 'con' });
    const sin = buscarFila(d.filas, { ...PRINCIPAL, persona: 'A' });
    const r = screen.getByTestId('cc-resultado').textContent;
    expect(r).toContain(formatearNumero(sin.mwrJub[0], { decimales: 2 }));
    const complemento = screen.getByTestId('cc-complemento').textContent;
    expect(complemento).toContain(pct(con.tirJub));
    expect(complemento).toContain('El complemento lo paga el Estado, no las cotizaciones.');
  });

  it('con viudedad y mortalidad del INE se da la variante del porcentaje alto', () => {
    pintar('/cobrado-frente-a-cotizado?viudedad=si');
    const v = varianteViudedad(d, 'B', 'hombres', 'imputable');
    expect(screen.getByTestId('cc-resultado').textContent).toContain(pct(v?.tirJub ?? 0));
  });

  it('Devesa et al. (2025) se atribuye y la medida desde el inicio no se llama FdEA', () => {
    pintar();
    const seccion = screen.getByRole('region', { name: /cálculo publicado con las altas/ });
    expect(seccion.textContent).toContain('Según Devesa et al. (2025)');
    expect(seccion.textContent).toContain(formatearNumero(d.devesa.fdea, { decimales: 2 }));
    const resultado = screen.getByTestId('cc-resultado').textContent;
    expect(resultado).not.toMatch(/FdEA/);
  });
});

describe('quien empieza a cotizar hoy (fase M7b)', () => {
  const d = datosCobrado();
  const j = d.joven;

  it('hay seis filas (tres personas, dos sexos) por cohorte y la nueva es posterior', () => {
    expect(j.filas.filter((f) => f.cohorte === j.cohorteNueva)).toHaveLength(6);
    expect(j.cohorteAnterior).toBeLessThan(j.cohorteNueva);
    expect(j.anioJubilacion).toBeGreaterThan(j.anioAlta);
  });

  it('la frase de apertura y el cociente salen de los datos', () => {
    pintar();
    const frase = screen.getByTestId('cc-joven-frase').textContent;
    const f = buscarFilaM7b(j.filas, j.cohorteNueva, 'B', 'hombres');
    expect(frase).toContain(String(j.anioAlta));
    expect(frase).toContain(String(f.edadJubilacion));
    const valores = j.filas
      .filter((x) => x.cohorte === j.cohorteNueva)
      .map((x) => x.sinMei.imputable.mwrJub[DESCUENTO_POR_DEFECTO]);
    expect(frase).toContain(formatearNumero(Math.min(...valores), { decimales: 2 }));
    expect(frase).toContain(formatearNumero(Math.max(...valores), { decimales: 2 }));
  });

  it('la sección va después del cálculo, con su gráfico y su tabla alternativa', () => {
    pintar();
    const seccion = screen.getByRole('region', { name: 'Quien empieza a cotizar hoy' });
    expect(seccion.querySelector('figure')).not.toBeNull();
    expect(seccion.querySelectorAll('table').length).toBeGreaterThan(0);
    const calculo = screen.getByRole('region', { name: /Elige la persona/ });
    expect(
      calculo.compareDocumentPosition(seccion) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByTestId('cc-joven-cambio').textContent).toMatch(/cohorte de 2001/);
  });
});

describe('quién recibe más dinero no cotizado (fase RN)', () => {
  const d = datosCobrado();
  const n = d.noCotizado;
  const fila = (
    persona: 'A' | 'B' | 'C',
    sexo: 'hombres' | 'mujeres',
    tipo: 'imputable' | 'total',
    descuento = 0.02,
  ) => buscarFilaNoCotizado(n.filas, { persona, sexo, tipoCotizacion: tipo, descuento });

  it('hay treinta y seis filas de una sola cohorte, la de M7, y el importe de la PNC es el de los datos', () => {
    expect(n.filas).toHaveLength(36);
    expect(n.cohorte).toBe(d.joven.cohorteAnterior);
    expect(n.pncImporteAnual).toBe(n.datoPnc.value);
    expect(n.tiposDescuento).toEqual(d.tiposDescuento);
  });

  it('la persona de base máxima es la que cobra la pensión máxima', () => {
    expect(fila('C', 'hombres', 'imputable').estadoMotor).toBe('maxima');
    expect(fila('C', 'mujeres', 'imputable').estadoMotor).toBe('maxima');
  });

  it('con el tipo imputable la pensión máxima recibe más no cotizado que la PNC y la base mínima, menos', () => {
    for (const s of ['hombres', 'mujeres'] as const) {
      for (const x of n.tiposDescuento) {
        expect(fila('C', s, 'imputable', x).noCotizado).toBeGreaterThan(
          fila('C', s, 'imputable', x).pncValorActual,
        );
        expect(fila('A', s, 'imputable', x).noCotizado).toBeLessThan(
          fila('A', s, 'imputable', x).pncValorActual,
        );
        expect(fila('C', s, 'imputable', x).cobradoPorEuroCotizado).toBeLessThan(
          fila('A', s, 'imputable', x).cobradoPorEuroCotizado,
        );
      }
    }
  });

  it('al descuento de la página, con todo el tipo de contingencias comunes, la pensión máxima no recibe no cotizado', () => {
    for (const s of ['hombres', 'mujeres'] as const) {
      const f = fila('C', s, 'total');
      expect(f.noCotizado).toBeLessThan(0);
      expect(f.cobradoPorEuroCotizado).toBeLessThan(1);
    }
  });

  it('la frase de apertura, los cocientes y la línea del tipo total salen de los datos', () => {
    pintar();
    const euros0 = (v: number) => formatearNumero(v, { decimales: 0 });
    const frase = screen.getByTestId('cc-nc-frase').textContent;
    expect(frase).toContain(euros0(fila('C', 'hombres', 'imputable').noCotizado));
    expect(frase).toContain(euros0(fila('C', 'mujeres', 'imputable').noCotizado));
    expect(frase).toContain(euros0(fila('C', 'hombres', 'imputable').pncValorActual));
    expect(frase).toContain(euros0(fila('C', 'mujeres', 'imputable').pncValorActual));
    expect(frase).not.toMatch(/en promedio/i);
    // La misma frase que da los importes dice de qué dependen (fase RA5b).
    expect(frase.split(/\.\s(?=[A-ZÉ])/)[0]).toMatch(
      /dinero no cotizado .*depende de la parte de la cotización que se atribuye a la jubilación/,
    );
    const porEuro = screen.getByTestId('cc-nc-por-euro').textContent;
    expect(porEuro).toContain(
      formatearNumero(fila('C', 'hombres', 'imputable').cobradoPorEuroCotizado, { decimales: 2 }),
    );
    expect(porEuro).toContain(
      formatearNumero(fila('A', 'mujeres', 'imputable').cobradoPorEuroCotizado, { decimales: 2 }),
    );
    const total = screen.getByTestId('cc-nc-total').textContent;
    expect(total).toContain('no recibe dinero no cotizado');
    expect(total).toContain(euros0(-fila('C', 'hombres', 'total').noCotizado));
  });

  it('la sección va entre el cálculo y la cohorte nueva, con gráfico y tabla alternativa', () => {
    pintar();
    const seccion = screen.getByRole('region', { name: APARTADOS.noCotizado.titulo });
    expect(seccion.querySelector('figure')).not.toBeNull();
    expect(seccion.querySelectorAll('table').length).toBeGreaterThan(0);
    const antes = screen.getByRole('region', { name: /Elige la persona/ });
    const despues = screen.getByRole('region', { name: APARTADOS.joven.titulo });
    expect(antes.compareDocumentPosition(seccion) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      seccion.compareDocumentPosition(despues) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
