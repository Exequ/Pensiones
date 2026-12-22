/**
 * Fase RBC: cotizaciones frente al gasto contributivo en España, Italia, Portugal, Alemania y Suecia.
 * Comprueba que las cifras de España coinciden con la brecha de «Mitos y realidades», que cada dato
 * de otro país tiene cita, ubicación y huella, que los cálculos salen de las partidas del fichero y
 * que el cuerpo del apartado da la conclusión con cifras de los datos y deja el detalle plegado.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import brechaJson from '../../../../data/internacional/brecha-contributiva-paises.json';
import { formatearPorcentaje } from '../../../engine/formato';
import { datosMitos } from '../../mitos-y-realidades/datos-mitos';
import CuerpoBrecha from './CuerpoBrecha';
import { datosBrechaComparada } from './datos-brecha';

const plano = (t: string): string => t.replace(/\s+/g, ' ');
const datos = brechaJson.data as readonly {
  id: string;
  value: number | string;
  quote?: string;
  location?: string;
  notes?: string;
  naturaleza?: string;
}[];
const valor = (id: string): number => {
  const v = datos.find((x) => x.id === id)?.value;
  if (typeof v !== 'number') throw new Error(`Falta ${id}`);
  return v;
};

describe('brecha contributiva comparada (fase RBC)', () => {
  it('España: mismas cotizaciones, gasto y brecha que la tarjeta del déficit de «Mitos»', () => {
    const b = datosMitos().saldo.brecha;
    const espana = datosBrechaComparada().filas.find((f) => f.pais === 'ESP');
    expect(espana).toBeDefined();
    expect(espana?.cotizaciones).toBeCloseTo(b.ingresos, 3);
    expect(espana?.gasto).toBeCloseTo(b.gasto, 3);
    expect(espana?.brecha).toBeCloseTo(b.brecha, 3);
    expect(espana?.brechaPib).toBeCloseTo(b.brechaPib, 12);
    expect(espana?.anio).toBe(b.anio);
  });

  it('cada dato de otro país tiene cita, ubicación con página y huella del documento', () => {
    const otros = datos.filter(
      (d) => !d.id.startsWith('es-') && !d.id.endsWith('-pib-2024') && !d.id.endsWith('-pib-2025'),
    );
    expect(otros.length).toBeGreaterThan(40);
    for (const d of otros) {
      expect(d.quote, d.id).toBeTruthy();
      expect(d.location, d.id).toBeTruthy();
      if (d.id !== 'mec-es-clausula') {
        expect(d.location, d.id).toMatch(/página \d+ del PDF/);
        expect(d.notes, d.id).toMatch(/SHA-256: [0-9a-f]{64}/);
      }
    }
  });

  it('cada cifra extraída aparece en su cita', () => {
    const literal = (n: number): string[] => {
      const entero = Math.abs(n);
      const miles = (sep: string) =>
        String(Math.round(entero)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
      return [miles('.'), miles(' '), String(entero), String(entero).replace('.', ',')];
    };
    for (const d of datos) {
      if (typeof d.value !== 'number' || d.quote === undefined || d.quote.startsWith('geo='))
        continue;
      const enMiles = [d.value / 1000].flatMap((x) => [String(x).replace('.', ','), String(x)]);
      const candidatos = [...literal(d.value), ...enMiles];
      expect(
        candidatos.some((c) => d.quote?.includes(c)),
        `${d.id}: ${String(d.value)} en «${d.quote}»`,
      ).toBe(true);
    }
  });

  it('las cuentas de cada país salen de sus partidas', () => {
    const f = datosBrechaComparada().filas;
    const de = (p: string) => {
      const x = f.find((y) => y.pais === p);
      if (x === undefined) throw new Error(p);
      return x;
    };
    expect(de('ITA').gasto).toBe(
      valor('it-gasto-publicado-2024') -
        valor('it-integraciones-minimo-2024') -
        valor('it-maggiorazioni-2024'),
    );
    expect(de('ITA').anio).toBe(2024);
    expect(de('PRT').cotizaciones).toBe(
      valor('pt-ss-cotizaciones-2025') + valor('pt-cga-cotizaciones-2025'),
    );
    expect(de('DEU').gasto).toBe(
      valor('de-gasto-total-2025') - valor('de-gasto-administracion-2025'),
    );
    expect(de('SWE').cobertura).toBeCloseTo(
      valor('se-cotizaciones-2025') / valor('se-gasto-2025'),
      12,
    );
    expect(de('SWE').brechaPib).toBeCloseTo(
      (valor('se-gasto-2025') - valor('se-cotizaciones-2025')) / valor('se-pib-2025'),
      12,
    );
    for (const x of f) expect(x.cobertura).toBeGreaterThan(0);
  });

  it('el cuerpo da la conclusión con cifras de los datos y pliega el detalle', () => {
    const { container } = render(<CuerpoBrecha />);
    const espana = datosBrechaComparada().filas.find((x) => x.pais === 'ESP');
    if (espana === undefined) throw new Error('España');
    const primero = container.querySelector('p');
    expect(plano(primero?.textContent ?? '')).toContain(
      plano(
        `En España, las cotizaciones pagan el ${formatearPorcentaje(espana.cobertura, { decimales: 1 })}`,
      ),
    );
    expect(
      screen.getByRole('table', { name: /Cotizaciones, gasto contributivo y diferencia/ }),
    ).toBeTruthy();
    // Mecanismo de ajuste: una línea por país.
    const lista = container.querySelector('ul');
    expect(lista?.querySelectorAll(':scope > li')).toHaveLength(5);
    // Las frases atribuidas y los perímetros están dentro del desplegable «Qué entra en cada país».
    const detalles = [...container.querySelectorAll('details')].find((x) =>
      x.querySelector('summary')?.textContent.includes('Qué entra en cada país'),
    );
    expect(detalles?.textContent).toContain('Según Itinerari Previdenziali');
    expect(detalles?.textContent).toContain('Según los Servicios Científicos del Bundestag');
    expect(detalles?.textContent).toContain('Qué entra en cada país');
    // Ninguna cita ni ubicación en el cuerpo: solo en «Fuentes».
    expect(container.textContent).not.toContain('página');
    expect(container.textContent).not.toContain('Pensionsavgifter');
  });
});
