/**
 * Lectura de los titulares de los gráficos (fase UX5) en las pruebas: qué números escriben y si cada
 * uno está en la tabla de datos del mismo gráfico, con la escala y los decimales del titular.
 */
export interface NumeroLeido {
  readonly texto: string;
  readonly valor: number;
  readonly decimales: number;
}

/** Números en formato es-ES de un texto: «66.815», «-0,19», «2011»… */
export function numerosDe(texto: string): NumeroLeido[] {
  // «M1», «M2»… son nombres de modelos, no cifras.
  const limpio = texto.replace(/\bM\d\b/g, '');
  return [...limpio.matchAll(/[-−]?\d{1,3}(?:\.\d{3})+(?:,\d+)?|[-−]?\d+(?:,\d+)?/g)].map(
    ([t]) => ({
      texto: t,
      valor: Number(t.replace('−', '-').replaceAll('.', '').replace(',', '.')),
      decimales: t.split(',')[1]?.length ?? 0,
    }),
  );
}

/** Escalas entre la cifra de la tabla y la del titular: unidades, miles, millones y años en meses. */
const ESCALAS = [1, 1e3, 1e6, 12];

const redondear = (v: number, decimales: number): number => {
  const f = 10 ** decimales;
  return Math.round((v + Number.EPSILON) * f) / f;
};

/** El número sale de alguna de las cifras de la tabla, redondeada a los decimales con que se escribe. */
export function estaEnLaTabla(n: NumeroLeido, celdas: readonly number[]): boolean {
  const holgura = 0.51 / 10 ** n.decimales;
  return celdas.some((c) =>
    ESCALAS.some(
      (e) =>
        redondear(c / e, n.decimales) === n.valor ||
        // La celda ya viene redondeada: se admite medio punto del último decimal.
        Math.abs(c / e - n.valor) <= holgura,
    ),
  );
}

export interface GraficoLeido {
  readonly titulo: string;
  readonly titular: string | undefined;
  readonly tipos: readonly string[];
  /** Cifras de la tabla (con sus cabeceras) y del título del gráfico, que puede llevar el año. */
  readonly celdas: readonly number[];
  /** Filas de la tabla: columna → cifra (sin las celdas que no son cifras). */
  readonly filas: readonly Readonly<Record<string, number>>[];
}

function filasDe(figura: Element): Record<string, number>[] {
  const columnas = [...figura.querySelectorAll('table thead th')].map((c) => c.textContent);
  return [...figura.querySelectorAll('table tbody tr')].map((fila) =>
    Object.fromEntries(
      [...fila.children].flatMap((celda, i) => {
        const n = numerosDe(celda.textContent)[0];
        return n === undefined ? [] : [[columnas[i] ?? '', n.valor]];
      }),
    ),
  );
}

/** Titular, título, etiquetas y cifras de la tabla de cada gráfico de una página. */
export function leerGraficos(contenedor: Element): GraficoLeido[] {
  return [...contenedor.querySelectorAll('figure.grafico')].map((f) => ({
    titulo: f.querySelector('.grafico-titulo')?.textContent ?? '',
    titular: f.querySelector('.grafico-titular')?.textContent,
    tipos: [...f.querySelectorAll('.etiqueta-tipo')].map((e) =>
      e.textContent.replace(', ', '').trim(),
    ),
    filas: filasDe(f),
    celdas: [...f.querySelectorAll('.grafico-titulo, table th, table td')].flatMap((c) =>
      numerosDe(c.textContent).map((n) => n.valor),
    ),
  }));
}
