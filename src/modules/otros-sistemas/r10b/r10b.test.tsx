/**
 * Fase R10b: glosario con definición citada, perímetro del gasto, fichas de cuatro países, cinco
 * preguntas de diseño, mecanismos de ajuste y fondos colchón. Comprueba que cada afirmación tiene
 * cita, ubicación y huella de documento; que el cuerpo no muestra citas ni ubicaciones (solo
 * «Fuentes»); que las tablas tienen la forma pedida y que ninguna respuesta lleva un veredicto.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { definicionPorId } from '../../../contenido/definiciones';
import { abrirFuente, cerrarFuente, leerFuentes } from '../../../test/fuentes';
import { fuentesDefinicionSistemas } from '../fuentes-sistemas';
import OtrosSistemas from '../Pagina';
import { datosAjuste } from './datos-ajuste';
import { datosFichas } from './datos-fichas';
import { datosFondos } from './datos-fondos';
import { datosPerimetro } from './datos-perimetro';
import { datosPrincipios } from './datos-principios';
import type { ArchivoItems } from './items';

const RAIZ = path.resolve(import.meta.dirname, '..', '..', '..', '..');
const plano = (t: string): string => t.replace(/\s+/g, ' ');

const pintar = () =>
  render(
    <MemoryRouter>
      <OtrosSistemas />
    </MemoryRouter>,
  );

const seccion = (c: HTMLElement, id: string): HTMLElement => {
  const s = c.querySelector(`section[aria-labelledby="${id}"]`);
  if (!(s instanceof HTMLElement)) throw new Error(`Sin sección ${id}`);
  return s;
};

const FICHEROS: readonly [string, () => ArchivoItems][] = [
  ['perimetro', datosPerimetro],
  ['fichas', datosFichas],
  ['principios', datosPrincipios],
  ['ajuste', datosAjuste],
  ['fondos', datosFondos],
];

/** Veredictos que la fase no permite en los datos ni en los textos de las tablas. */
const VEREDICTO = /\b(cumple|no cumple|mejor|peor|correcto|incorrecto|injusto|ejemplar|fracaso)\b/i;

describe('procedencia de los datos de la fase R10b', () => {
  it.each(FICHEROS)(
    '%s: cada dato tiene fuente, fecha, huella y, si es texto, cita y ubicación',
    (_n, cargar) => {
      const { items } = cargar();
      expect(items.length).toBeGreaterThan(5);
      for (const i of items) {
        expect(i.dato.source.url, i.id).toMatch(/^https?:\/\//);
        expect(i.dato.fetchedAt, i.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(['alta', 'media', 'baja']).toContain(i.dato.confidence);
        expect(i.dato.location, i.id).toBeTruthy();
        if (i.dato.quote === undefined) {
          // Solo el dato que dice que un término no aparece en el documento no lleva cita.
          expect(i.id).toBe('perimetro-essp-funcionarios-2');
        }
        if (i.dato.source.docId !== undefined && !/^(ageing-esp|perimetro)/.test(i.id)) {
          // Los datos copiados de /data de España llevan su propia nota de procedencia.
          expect(i.dato.notes ?? '', i.id).toMatch(/SHA-256: [0-9a-f]{64}|Copiado de data\//);
        }
        if (typeof i.valor === 'string') expect(i.valor, i.id).not.toMatch(VEREDICTO);
      }
    },
  );

  it('la confianza «alta» del glosario solo está en entradas de un glosario institucional', () => {
    const d = fuentesDefinicionSistemas(
      'internacional/glosario-conceptos.json#glosario-reparto-orange',
      'reparto',
    );
    expect(d).toBeDefined();
    for (const id of ['reparto', 'capitalizacion', 'cuentas-nocionales']) {
      for (const ref of definicionPorId(id).datos) {
        const dato = fuentesDefinicionSistemas(ref, id);
        const lista = Array.isArray(dato) ? dato : [dato];
        for (const x of lista) {
          if (x?.confidence === 'alta')
            expect(x.quote ?? '', ref).toMatch(/fördelningssystem|pensionssystem/);
        }
      }
    }
  });

  it('solo los módulos datos-*.ts de la carpeta importan ficheros de /data', () => {
    const dir = path.join(RAIZ, 'src/modules/otros-sistemas/r10b');
    for (const f of readdirSync(dir).filter((x) => /\.tsx?$/.test(x) && !/\.test\./.test(x))) {
      const importa = /from\s+'[^']*\/data\//.test(readFileSync(path.join(dir, f), 'utf8'));
      expect(importa, f).toBe(/^datos-/.test(f));
    }
  });
});

describe('glosario con definición citada', () => {
  it('reparto, capitalización y cuentas nocionales se apoyan en el glosario y llevan su cita en «Fuentes»', async () => {
    const { container } = pintar();
    for (const id of ['reparto', 'capitalizacion', 'cuentas-nocionales']) {
      const def = container.querySelector(`#definicion-${id}`);
      expect(def, id).not.toBeNull();
      const leidas = leerFuentes(def);
      expect(leidas.lineas, id).toBeGreaterThan(0);
      expect(leidas.texto, id).toMatch(
        /Ordlista|Ageing Report|Pensions at a Glance|Holzmann|Palmer/,
      );
    }
    const reparto = container.querySelector('#definicion-reparto');
    expect(plano(leerFuentes(reparto).texto)).toContain('fördelningssystem');
    expect(plano(reparto?.textContent ?? '')).not.toMatch(/no hay en ellas una definición general/);
  });
});

describe('apartados de carga diferida', () => {
  it('el encabezado de cada apartado está desde el principio y el cuerpo llega después', async () => {
    const { container } = pintar();
    for (const id of ['perimetro', 'fichas', 'principios', 'ajuste', 'fondos']) {
      expect(container.querySelector(`#${id}`), id).not.toBeNull();
    }
    expect(
      await screen.findByText(/Cifras de la ficha de Suecia/, {}, { timeout: 8000 }),
    ).toBeTruthy();
  });

  it('el perímetro tiene una tabla de ocho filas con tres medidas y la Tabla 9 de la ficha de España', async () => {
    const { container } = pintar();
    await screen.findByText(
      /Qué incluye cada medida del gasto en pensiones, según el documento/,
      {},
      { timeout: 8000 },
    );
    const s = seccion(container, 'perimetro');
    const tablas = s.querySelectorAll('table');
    expect(tablas).toHaveLength(2);
    expect(tablas[0]?.querySelectorAll('tbody tr')).toHaveLength(8);
    expect([...(tablas[0]?.querySelectorAll('thead th') ?? [])].map((t) => t.textContent)).toEqual([
      'Qué se mira',
      'ESSPROS (Eurostat)',
      'Ageing Report (Comisión Europea)',
      'OCDE',
    ]);
    expect(plano(s.textContent)).toContain('no menciona las Clases Pasivas');
    expect(tablas[1]?.querySelectorAll('tbody tr')).toHaveLength(9);
    // Cada columna tiene su «Fuentes» con citas y ubicaciones que no están en el cuerpo.
    const lineas = s.querySelectorAll('.linea-fuente');
    expect(lineas.length).toBeGreaterThanOrEqual(4);
    expect(plano(s.textContent)).not.toMatch(/provide a replacement income/);
    const abierta = abrirFuente(lineas[0] ?? null);
    expect(plano(abierta.textContent)).toMatch(/provide a replacement income/);
    cerrarFuente(lineas[0] ?? null);
  });

  it('las fichas de los cuatro países tienen los seis campos y sus cifras salen de los datos', async () => {
    const { container } = pintar();
    await screen.findByText(/Cifras de la ficha de Canadá/, {}, { timeout: 8000 });
    const s = seccion(container, 'fichas');
    for (const pais of ['Suecia', 'Italia', 'Estados Unidos', 'Canadá']) {
      const a = within(s).getByRole('article', { name: pais });
      for (const campo of [
        'Tipo de sistema',
        'Financiación',
        'Cálculo de la pensión inicial',
        'Revalorización',
        'Fondo de reserva',
        'Mecanismo de ajuste',
      ]) {
        if (pais === 'Italia' && campo === 'Fondo de reserva') continue; // sin dato en las fuentes consultadas
        expect(within(a).getByText(campo), `${pais}: ${campo}`).toBeTruthy();
      }
    }
    expect(plano(s.textContent)).not.toMatch(/Köp|the CPP statute gives/i);
  });

  it('las cinco preguntas tienen cinco filas y tres países, y «no se indica» donde la fuente no responde', async () => {
    const { container } = pintar();
    await screen.findByText(
      /Cinco preguntas de diseño aplicadas a Suecia, Estados Unidos y España/,
    );
    const s = seccion(container, 'principios');
    const filas = [...s.querySelectorAll('tbody tr')];
    expect(filas).toHaveLength(5);
    expect(filas.map((f) => f.querySelector('th, td')?.textContent)).toEqual([
      '¿Cuenta todas las cotizaciones de la carrera?',
      '¿Tiene en cuenta la esperanza de vida al jubilarse?',
      '¿Revaloriza las bases con el rendimiento del sistema?',
      '¿El tipo de cotización especifica qué contingencias cubre?',
      '¿Cómo se revalorizan las pensiones ya causadas?',
    ]);
    expect(filas[1]?.textContent).toMatch(/No se indica/);
    expect(plano(s.querySelector('table')?.textContent ?? '')).not.toMatch(VEREDICTO);
    expect(plano(s.textContent)).toMatch(/no se atribuye a ninguna publicación/);
  });

  it('las respuestas de España se copian de data/parametros y data/normativa con su cita original', () => {
    const esp = datosPrincipios().items.filter(
      (i) => i.id.startsWith('principio-esp-') && !i.id.includes('q4-2'),
    );
    expect(esp.length).toBeGreaterThanOrEqual(6);
    for (const i of esp)
      expect(i.dato.notes ?? '', i.id).toMatch(/Copiado de data\/(parametros|normativa)\//);
  });

  it('la tabla de ajuste automático tiene cinco países, tres columnas de contenido y Canadá como mecanismo mixto', async () => {
    const { container } = pintar();
    await screen.findByText(
      /Mecanismos de ajuste automático: Suecia, Alemania, Finlandia, Japón y Canadá/,
    );
    const s = seccion(container, 'ajuste');
    const filas = [...s.querySelectorAll('tbody tr')];
    expect(filas.map((f) => f.querySelector('td, th')?.textContent)).toEqual([
      'Suecia',
      'Alemania',
      'Finlandia',
      'Japón',
      'Canadá',
    ]);
    expect(filas[4]?.textContent).toMatch(/Mecanismo mixto|mixto/);
    expect(plano(s.textContent)).not.toMatch(/eficaz|fracasa|falla/i);
  });

  it('los fondos tienen cifra, unidad y fecha, y EE. UU. muestra el agotamiento con su escenario', async () => {
    const { container } = pintar();
    await screen.findByText(
      /Fecha de agotamiento proyectada de los fondos fiduciarios/,
      {},
      { timeout: 8000 },
    );
    const s = seccion(container, 'fondos');
    const txt = plano(s.textContent);
    expect(txt).toMatch(/Tercer trimestre de 2034/);
    expect(txt).toMatch(/Hipótesis intermedias/);
    for (const i of datosFondos().items.filter((x) => typeof x.valor === 'number')) {
      expect(i.unidad, i.id).toMatch(/\(.*\d{4}\)/);
    }
    const lineas = leerFuentes(s);
    expect(lineas.texto).toMatch(/Congressional Research Service/);
  });
});
