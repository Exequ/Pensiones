/**
 * Titulares de los gráficos en todas las páginas (fase UX5, propuesta D2):
 * - cada cifra y cada año de un titular está en la tabla de datos de su gráfico, también al cambiar
 *   los selectores de la página: si cambian los datos y el titular no, la prueba falla;
 * - los gráficos sin titular son los de esta lista, con su motivo: si un titular deja de cumplirse
 *   (su función devuelve `undefined`), la prueba falla;
 * - cada gráfico dice qué son sus cifras con las etiquetas comunes (propuesta D4) y ningún titular
 *   pregunta, exclama ni acaba en punto.
 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import m7 from '../../data/proyecciones/m7-resumen.json';
import { App } from '../App';
import { ETIQUETA_TIPO } from '../components/tiposDato';
import { estaEnLaTabla, leerGraficos, numerosDe, type GraficoLeido } from '../test/titulares';

afterEach(() => {
  cleanup();
});

/** Rutas con gráficos y cuántos hay al entrar. */
const RUTAS: Readonly<Record<string, number>> = {
  '/': 1,
  '/reformas': 3,
  '/como-se-calcula': 4,
  '/cobrado-frente-a-cotizado': 5,
  '/financiacion-y-deficit': 7,
  '/hucha': 12,
  '/cotizantes-y-pensionistas': 17,
  '/proyecciones': 21,
  '/otros-sistemas': 10,
  '/mitos-y-realidades': 27,
  // «Calcula tu pensión», con un caso resuelto por el enlace: ordinaria y anticipada voluntaria.
  '/tu-pension?v=1&nac=1961-11&jub=2026-11&sex=h&car=s&ini=1986-11&base=2500': 1,
  '/tu-pension?v=1&nac=1963-03&sex=h&car=s&ini=1984-03&base=2500&mod=av&edad=64-6': 2,
};

/** Gráficos sin titular al entrar en la página, con el motivo. */
const SIN_TITULAR: Readonly<Record<string, string>> = {
  'Transferencias corrientes del Estado y organismos autónomos, por trimestre':
    'cambia con el trimestre del año',
  'Afiliados a último día de diciembre y pensiones en vigor en enero':
    'las series empiezan y acaban en años distintos',
  'Afiliados y cotizantes del Régimen General: observado y proyección':
    'la proyección varía menos de un dos por ciento',
  'Evolución del gasto en prestaciones de vejez y supervivencia sobre el PIB, según Eurostat':
    'España no está ni en el extremo ni cambia de puesto con claridad',
  'Edad de jubilación futura con carrera completa, según la OCDE, 2024':
    'España empata con otros países',
  'Gasto en pensiones sobre el PIB con cuatro definiciones':
    'cada definición da un resultado distinto',
};

type Fila = Readonly<Record<string, number>>;
const ultima = (filas: readonly Fila[]): Fila => filas.at(-1) ?? {};
/** Peso (%) de una columna en la suma de las de una fila, sin el año. */
const peso = (fila: Fila, columna: string): number => {
  const total = Object.entries(fila).reduce((s, [c, v]) => (c === 'Año' ? s : s + v), 0);
  return ((fila[columna] ?? NaN) / total) * 100;
};

/** Cuánto se aparta de cien cada índice de una fila. */
const cambios = (fila: Fila): number[] =>
  Object.entries(fila).flatMap(([c, v]) => (c === 'Año' ? [] : [Math.abs(v - 100)]));
const ANIO_EUROS_M7 = Number(m7.parametros.find((p) => p.id === 'anio-euros')?.valor);

/**
 * Titulares con una cifra que no está escrita en la tabla porque se calcula con varias suyas (un
 * peso, un aumento, un recuento): aquí se repite la cuenta con las cifras de la tabla.
 */
const CIFRAS_CALCULADAS: Readonly<Record<string, (filas: readonly Fila[]) => number[]>> = {
  'Pensiones contributivas en vigor por clase': (f) => [peso(ultima(f), 'Jubilación')],
  'Gasto en pensiones contributivas por clase': (f) => [peso(ultima(f), 'Jubilación')],
  'De dónde proceden los ingresos no financieros': (f) => [
    peso(ultima(f), 'Cotizaciones sociales'),
    peso(ultima(f), 'Transferencias corrientes del Estado y OO. AA.'),
  ],
  // El año de los euros constantes lo fija el modelo M7, no la tabla.
  'Hombre, base media, nacido en 1961': () => [ANIO_EUROS_M7],
  'Mujer, misma carrera': () => [ANIO_EUROS_M7],
  // Índices frente al Ageing Report: el titular dice cuánto cambia cada uno desde su base 100.
  'Pensiones del modelo y pensionistas': (f) => cambios(ultima(f)),
  'Afiliados por pensión del modelo y cotizantes': (f) => cambios(ultima(f)),
  'Gasto en pensiones sobre el PIB: M4 y Ageing Report': (f) => cambios(ultima(f)),
  'Base nominal y base actualizada de cada mes del periodo de cálculo': (f) => [f.length],
  'Crecimiento comparado': (f) => [
    (ultima(f)['Pensiones'] ?? NaN) - 100,
    (ultima(f)['Afiliados de diciembre'] ?? NaN) - 100,
  ],
  'Error del modelo frente a la población observada': (f) => [
    Math.max(...f.flatMap(({ Año: _, ...errores }) => Object.values(errores).map(Math.abs))),
  ],
  'Pensión media y salario medio, descontada la inflación': (f) => cambios(ultima(f)),
  'Revalorización acumulada y precios': (f) => cambios(ultima(f)),
  'Revalorización aplicada menos IPC, año a año': (f) => [
    f.length,
    f.filter((x) => (x['Menos IPC medio anual'] ?? 0) > 0).length,
  ],
};

async function pintarRuta(ruta: string): Promise<HTMLElement> {
  window.location.hash = `#${ruta}`;
  const { container } = render(createElement(App));
  await waitFor(
    () => {
      if (container.textContent.includes('Cargando')) throw new Error('pendiente');
      if (!container.querySelector('h1')) throw new Error('sin h1');
    },
    { timeout: 30000 },
  );
  await new Promise((r) => setTimeout(r, 150));
  return container;
}

function comprobar(graficos: readonly GraficoLeido[], donde: string): string[] {
  const etiquetas = new Set<string>(Object.values(ETIQUETA_TIPO));
  return graficos.flatMap((g) => {
    const mal: string[] = [];
    if (g.tipos.length === 0 || g.tipos.some((t) => !etiquetas.has(t)))
      mal.push(`${donde} · ${g.titulo}: etiquetas ${g.tipos.join(', ')}`);
    if (g.titular === undefined) return mal;
    if (/[¿?¡!]|\.$|undefined|NaN/.test(g.titular)) mal.push(`${donde} · «${g.titular}»`);
    const calcular = Object.entries(CIFRAS_CALCULADAS).find(([t]) => g.titulo.startsWith(t))?.[1];
    const cifras = [...g.celdas, ...(calcular?.(g.filas) ?? [])];
    for (const n of numerosDe(g.titular))
      if (!estaEnLaTabla(n, cifras))
        mal.push(`${donde} · «${g.titular}»: ${n.texto} no está en la tabla de «${g.titulo}»`);
    return mal;
  });
}

describe('titulares de los gráficos', () => {
  const sinTitular: string[] = [];
  for (const [ruta, cuantos] of Object.entries(RUTAS)) {
    it(`${ruta}: las cifras salen de la tabla de cada gráfico, con cualquier opción`, async () => {
      const pagina = await pintarRuta(ruta);
      await waitFor(
        () => {
          expect(pagina.querySelectorAll('figure.grafico')).toHaveLength(cuantos);
        },
        { timeout: 20000 },
      );
      const graficos = leerGraficos(pagina);
      sinTitular.push(...graficos.filter((g) => g.titular === undefined).map((g) => g.titulo));
      expect(comprobar(graficos, ruta).join('\n')).toBe('');

      const opciones = pagina.querySelectorAll('.pildoras input').length;
      for (let i = 0; i < opciones; i++) {
        const control = pagina.querySelectorAll('.pildoras input')[i];
        if (control === undefined) continue;
        fireEvent.click(control);
        const opcion = control.closest('label')?.textContent ?? '';
        expect(comprobar(leerGraficos(pagina), `${ruta}, ${opcion}`).join('\n')).toBe('');
      }
      // Los desplegables (año, clase…): la primera opción, una intermedia y la última.
      for (let i = 0; i < pagina.querySelectorAll('select').length; i++) {
        const valores = [...(pagina.querySelectorAll('select')[i]?.options ?? [])].map(
          (o) => o.value,
        );
        for (const valor of new Set([valores[0], valores[valores.length >> 1], valores.at(-1)])) {
          const lista = pagina.querySelectorAll('select')[i];
          if (valor === undefined || lista === undefined) continue;
          fireEvent.change(lista, { target: { value: valor } });
          expect(comprobar(leerGraficos(pagina), `${ruta}, ${valor}`).join('\n')).toBe('');
        }
      }
    }, 60000);
  }

  it('los gráficos sin titular son los previstos', () => {
    expect(sinTitular.sort()).toEqual(Object.keys(SIN_TITULAR).sort());
  });
});
