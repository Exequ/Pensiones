/**
 * Bloque «Lo esencial» de la portada (fase RM, decisión del usuario del 14-12-2026). Prueba propia del
 * bloque: sin partidos ni términos electorales, sin valoraciones ni relativización vacía, sin cifras
 * escritas a mano, cada cifra con su enlace y su fuente y el desplegable «Por qué lo decimos» presente
 * y cerrado. Las cifras coinciden con las de las páginas de las que salen.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import constitucionJson from '../../../data/normativa/constitucion-pensiones.json';
import m4Json from '../../../data/proyecciones/m4-escenarios.json';
import { frasesMetaEn } from '../../../scripts/lib/frases-meta.ts';
import { politicaEn } from '../../../scripts/lib/politica.ts';
import { relativizacionEn } from '../../../scripts/lib/relativizacion.ts';
import { valoracionesEn, veredictosEn } from '../../../scripts/lib/valoraciones.ts';
import { App } from '../../App';
import { ArchivoDatos, ArchivoProyeccion } from '../../engine/esquema-datos';
import { formatearPorcentaje } from '../../engine/formato';
import { datosJubilados } from '../../modules/mitos-y-realidades/datos-jubilados';
import { datosMitos } from '../../modules/mitos-y-realidades/datos-mitos';
import { esperarDiferidos } from '../../test/diferidos';
import { aumentoDeLaDiferencia } from '../../engine/mensaje-central';
import { decimal2 } from '../../modules/historico/formatos';
import { datosMensajeCentral } from './datos-mensaje-central';

afterEach(() => {
  cleanup();
});

async function bloque(): Promise<HTMLElement> {
  window.location.hash = '#/';
  const { container } = render(createElement(App));
  await esperarDiferidos(container);
  const seccion = container.querySelector<HTMLElement>('section.esencial');
  if (seccion === null) throw new Error('La portada no tiene el bloque «Lo esencial»');
  return seccion;
}

describe('bloque «Lo esencial» de la portada (fase RM)', () => {
  it('está arriba, antes del índice, con su titular y cuatro cifras con enlace y fuente', async () => {
    const seccion = await bloque();
    const titular = within(seccion).getByRole('heading', { level: 2 });
    expect(titular.textContent).toBe('Tu pensión futura no está garantizada por lo que cotizas');
    const indice = screen.getByRole('heading', { name: 'Índice' });
    expect(seccion.compareDocumentPosition(indice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const cifras = seccion.querySelectorAll('.esencial-cifra');
    expect(cifras).toHaveLength(4);
    for (const c of cifras) {
      expect(c.querySelector('.esencial-numero')?.textContent).toMatch(/\d/);
      expect(c.querySelector('.esencial-enlace a'), c.textContent).not.toBeNull();
      expect(c.querySelector('.linea-fuente-boton'), c.textContent).not.toBeNull();
    }
    expect(seccion.querySelector('.esencial-conclusion')?.textContent).toMatch(/Criterio:/);
  }, 60000);

  it('lleva el desplegable «Por qué lo decimos», cerrado, con las citas y la definición de reparto', async () => {
    const seccion = await bloque();
    const desplegable = seccion.querySelector('details');
    expect(desplegable?.querySelector('summary')?.textContent).toBe('Por qué lo decimos');
    expect(desplegable?.open).toBe(false);
    const texto = desplegable?.textContent ?? '';
    const citas = ArchivoDatos.parse(constitucionJson).data ?? [];
    for (const c of citas) expect(texto, c.id).toContain(String(c.value));
    expect(texto).toContain('Reparto');
    expect(texto).toContain('Hipótesis de la proyección');
  }, 60000);

  it('no nombra partidos ni términos electorales, ni valora, ni relativiza', async () => {
    const texto = (await bloque()).textContent;
    expect(politicaEn(texto)).toEqual([]);
    expect(valoracionesEn(texto)).toEqual([]);
    expect(veredictosEn(texto)).toEqual([]);
    expect(relativizacionEn(texto).map((h) => h.contexto)).toEqual([]);
    expect(frasesMetaEn(texto).map((h) => h.contexto)).toEqual([]);
    expect(texto).not.toMatch(/\bGobierno\b/);
  }, 60000);

  it('la cuarta cifra y la conclusión muestran solo el aumento de la diferencia (fase RM3)', async () => {
    const seccion = await bloque();
    const { proyeccion: pr } = datosMensajeCentral();
    const x = decimal2(pr.aumento);
    const cuarta = seccion.querySelectorAll('.esencial-cifra')[3];
    expect(cuarta?.querySelector('.esencial-numero')?.textContent).toBe(x);
    expect(cuarta?.querySelector('.esencial-texto')?.textContent).toMatch(
      new RegExp(
        `^puntos del PIB más en ${String(pr.anioFinal)} que en ${String(pr.anioObservado)}: lo que la proyección de la web, con la ley actual, añade a la diferencia entre cotizaciones y pensiones de la Seguridad Social`,
      ),
    );
    expect(seccion.querySelector('.esencial-conclusion')?.textContent).toContain(
      `Según la proyección de la web, la diferencia entre cotizaciones y pensiones de la Seguridad Social aumenta ${x} puntos del PIB hasta ${String(pr.anioFinal)}.`,
    );
    // El nivel de M4 de ninguno de los dos años aparece fuera del desplegable.
    const visible = [
      ...seccion.querySelectorAll('.esencial-cifras, .esencial-conclusion, .esencial-entrada'),
    ]
      .map((e) => e.textContent)
      .join(' ');
    expect(visible).not.toContain(formatearPorcentaje(-pr.saldoObservado, { decimales: 2 }));
    expect(visible).not.toContain(formatearPorcentaje(-pr.saldoFinal, { decimales: 2 }));
    expect(seccion.querySelector('.esencial-aviso')).toBeNull();
  }, 60000);

  it('el aviso de perímetro está en «Hipótesis de la proyección», dentro del desplegable (fase RM3)', async () => {
    const seccion = await bloque();
    const texto = seccion.querySelector('details')?.textContent ?? '';
    const hipotesis = texto.slice(texto.indexOf('Hipótesis de la proyección'));
    expect(hipotesis).toContain('Se muestra el aumento de la diferencia y no su nivel');
    expect(hipotesis).toContain('Clases Pasivas');
    expect(hipotesis).toContain('PIB aproximado');
  }, 60000);

  it('las cifras son las de las páginas de las que salen', () => {
    const d = datosMensajeCentral();
    const br = datosMitos().saldo.brecha;
    expect(d.brecha.cobertura).toBe(br.cobertura);
    expect(d.brecha.importe).toBe(br.brecha);
    expect(d.brecha.pib).toBe(br.brechaPib);
    expect(d.reformas.desde).toBe(2011);
    expect(d.reformas.numero).toBe(7);
    expect(d.cobrado.rango).toEqual(datosJubilados().imputable);
    const m4 = ArchivoProyeccion.parse(m4Json);
    const cols = m4.columnas.map((c) => c.id);
    const base = m4.filas.filter((f) => f[cols.indexOf('escenario')] === 'base');
    const ultima = base.at(-1);
    expect(d.proyeccion.anioFinal).toBe(ultima?.[cols.indexOf('anio')]);
    expect(d.proyeccion.saldoFinal * 100).toBeCloseTo(
      Number(ultima?.[cols.indexOf('saldo_cot_pens_pct_pib')]),
      12,
    );
    expect(d.proyeccion.anioObservado).toBe(m4.filaObservada?.anio);
    expect(d.proyeccion.saldoObservado * 100).toBeCloseTo(
      m4.filaObservada?.valores['saldo_cot_pens_pct_pib'] ?? Number.NaN,
      12,
    );
    // Con la ley actual, las cotizaciones no alcanzan y la diferencia crece en la proyección.
    expect(d.brecha.cobertura).toBeLessThan(1);
    expect(-d.proyeccion.saldoFinal).toBeGreaterThan(-d.proyeccion.saldoObservado);
    // El aumento es la diferencia entre los dos saldos de la salida de M4, en puntos del PIB.
    expect(d.proyeccion.aumento).toBeCloseTo(
      -Number(ultima?.[cols.indexOf('saldo_cot_pens_pct_pib')]) -
        -(m4.filaObservada?.valores['saldo_cot_pens_pct_pib'] ?? Number.NaN),
      9,
    );
    expect(d.proyeccion.aumento).toBe(
      aumentoDeLaDiferencia(d.proyeccion.saldoObservado, d.proyeccion.saldoFinal),
    );
  });
});
