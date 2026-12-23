/**
 * Lectura de los tokens de color y criterios de validación de la paleta.
 */
import { contraste, deltaE, hexALab, simularDaltonismo, type TipoDaltonismo } from './color.ts';

/** Extrae los tokens de color (resolviendo alias var()) de tokens.css. */
export function leerTokensColor(css: string): Map<string, string> {
  const crudos = new Map<string, string>();
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of sinComentarios.matchAll(/(--color-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    if (m[1] && m[2]) crudos.set(m[1], m[2].trim());
  }
  const resolver = (nombre: string, visitados: Set<string>): string => {
    const valor = crudos.get(nombre);
    if (valor === undefined) throw new Error(`Token no definido: ${nombre}`);
    const alias = /^var\((--[a-z0-9-]+)\)$/.exec(valor);
    if (alias?.[1]) {
      if (visitados.has(alias[1])) throw new Error(`Alias circular en ${nombre}`);
      return resolver(alias[1], new Set([...visitados, nombre]));
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(valor))
      throw new Error(`${nombre}: se espera #RRGGBB, hay ${valor}`);
    return valor.toUpperCase();
  };
  const tokens = new Map<string, string>();
  for (const nombre of crudos.keys()) tokens.set(nombre, resolver(nombre, new Set()));
  return tokens;
}

export type UsoPar = 'texto' | 'grafico';

export interface ParContraste {
  readonly primerPlano: string;
  readonly fondo: string;
  readonly uso: UsoPar;
  readonly donde: string;
}

/** Umbral WCAG 2.x AA: 4,5:1 para texto normal y 3:1 para objetos gráficos y controles. */
export const UMBRAL: Record<UsoPar, number> = { texto: 4.5, grafico: 3 };

/** Pares de color que usa la interfaz. Si añades un par nuevo en CSS, añádelo aquí. */
export const PARES: readonly ParContraste[] = [
  { primerPlano: '--color-tinta', fondo: '--color-papel', uso: 'texto', donde: 'Texto principal' },
  {
    primerPlano: '--color-principal',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Titulares, nombre de la web',
  },
  {
    primerPlano: '--color-tinta-2',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Texto secundario, notas',
  },
  {
    primerPlano: '--color-apagado',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Pies, fuentes, metadatos',
  },
  {
    primerPlano: '--color-acento',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Kicker, errores, texto resaltado',
  },
  { primerPlano: '--color-enlace', fondo: '--color-papel', uso: 'texto', donde: 'Enlaces' },
  {
    primerPlano: '--color-enlace-oscuro',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Enlaces al pasar el ratón',
  },
  {
    primerPlano: '--color-tinta',
    fondo: '--color-fondo-suave',
    uso: 'texto',
    donde: 'Texto de los bloques con fondo',
  },
  {
    primerPlano: '--color-principal',
    fondo: '--color-fondo-suave',
    uso: 'texto',
    donde: 'Título de la página, menú abierto',
  },
  {
    primerPlano: '--color-tinta-2',
    fondo: '--color-fondo-suave',
    uso: 'texto',
    donde: 'Entradilla, descripciones del menú',
  },
  {
    primerPlano: '--color-apagado',
    fondo: '--color-fondo-suave',
    uso: 'texto',
    donde: 'Etiqueta de nota en la cabecera de página',
  },
  {
    primerPlano: '--color-acento',
    fondo: '--color-fondo-suave',
    uso: 'texto',
    donde: 'Kicker de la cabecera de página',
  },
  {
    primerPlano: '--color-enlace',
    fondo: '--color-fondo-suave',
    uso: 'texto',
    donde: 'Enlaces en bloques con fondo',
  },
  {
    primerPlano: '--color-enlace-oscuro',
    fondo: '--color-fondo-suave',
    uso: 'texto',
    donde: 'Enlaces del menú al pasar el ratón',
  },
  {
    primerPlano: '--color-papel',
    fondo: '--color-principal',
    uso: 'texto',
    donde: 'Botones, píldora activa, pie',
  },
  {
    primerPlano: '--color-fondo-suave',
    fondo: '--color-principal',
    uso: 'texto',
    donde: 'Texto secundario del pie',
  },
  {
    primerPlano: '--color-papel',
    fondo: '--color-verde-azulado',
    uso: 'texto',
    donde: 'Cabecera de las páginas de «Cómo funciona»',
  },
  {
    primerPlano: '--color-cotizaciones',
    fondo: '--color-fondo-suave',
    uso: 'grafico',
    donde: 'Barras de los requisitos y línea de vida sobre su fondo',
  },
  {
    primerPlano: '--color-papel',
    fondo: '--color-vino',
    uso: 'texto',
    donde: 'Cabecera de las páginas de «Comparar y contrastar»',
  },
  {
    primerPlano: '--color-tinta',
    fondo: '--color-ocre',
    uso: 'texto',
    donde: 'Bloque ocre de «Lo esencial», botón del pie',
  },
  {
    primerPlano: '--color-principal',
    fondo: '--color-ocre',
    uso: 'texto',
    donde: 'Botones al pasar el ratón',
  },
  {
    primerPlano: '--color-principal',
    fondo: '--color-ocre-claro',
    uso: 'texto',
    donde: 'Título en las páginas de «El sistema por dentro» y su grupo del índice',
  },
  {
    primerPlano: '--color-tinta',
    fondo: '--color-ocre-claro',
    uso: 'texto',
    donde: 'Kicker y entradilla en las páginas de «El sistema por dentro»',
  },
  {
    primerPlano: '--color-acento',
    fondo: '--color-ocre-claro',
    uso: 'grafico',
    donde: 'Anillo de foco en la cabecera ocre claro',
  },
  {
    primerPlano: '--color-tinta',
    fondo: '--color-filete',
    uso: 'texto',
    donde: 'Píldora al pasar el ratón',
  },
  {
    primerPlano: '--color-tinta',
    fondo: '--color-cotizaciones-claro',
    uso: 'texto',
    donde: 'Escalones de cotización de «Cómo se calcula»',
  },
  {
    primerPlano: '--color-tinta',
    fondo: '--color-pensiones-claro',
    uso: 'texto',
    donde: 'Escalones de la pensión de «Cómo se calcula»',
  },
  {
    primerPlano: '--color-papel',
    fondo: '--color-pensiones',
    uso: 'texto',
    donde: 'Escalón del resultado de «Cómo se calcula»',
  },
  {
    primerPlano: '--color-cat-principal',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Etiqueta directa categoría 1',
  },
  {
    primerPlano: '--color-cat-ocre-texto',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Etiqueta directa categoría 2',
  },
  {
    primerPlano: '--color-cat-verde-azulado',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Etiqueta directa categoría 3',
  },
  {
    primerPlano: '--color-cat-vino',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Etiqueta directa categoría 4',
  },
  {
    primerPlano: '--color-cat-gris-texto',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Etiqueta directa categoría 5',
  },
  {
    primerPlano: '--color-cat-principal',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Marca categoría 1',
  },
  {
    primerPlano: '--color-cat-ocre',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Marca categoría 2',
  },
  {
    primerPlano: '--color-cat-verde-azulado',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Marca categoría 3',
  },
  {
    primerPlano: '--color-cat-vino',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Marca categoría 4',
  },
  {
    primerPlano: '--color-cat-gris',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Marca categoría 5',
  },
  { primerPlano: '--color-tinta', fondo: '--color-papel', uso: 'grafico', donde: 'Ejes' },
  {
    primerPlano: '--color-principal',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Bordes de controles, filetes',
  },
  {
    primerPlano: '--color-principal',
    fondo: '--color-ocre',
    uso: 'grafico',
    donde: 'Dibujos: trazo sobre ocre',
  },
  {
    primerPlano: '--color-acento',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Anillo de foco, marca resaltada',
  },
  {
    primerPlano: '--color-acento',
    fondo: '--color-fondo-suave',
    uso: 'grafico',
    donde: 'Anillo de foco en la cabecera de página y el menú',
  },
  {
    primerPlano: '--color-ocre',
    fondo: '--color-principal',
    uso: 'grafico',
    donde: 'Anillo de foco en el pie, símbolo sobre oscuro',
  },
  {
    primerPlano: '--color-pensiones',
    fondo: '--color-fondo-suave',
    uso: 'grafico',
    donde: 'Tipos de pensión: cuadrado de cada ficha',
  },
  {
    primerPlano: '--color-resaltado',
    fondo: '--color-resto',
    uso: 'grafico',
    donde: 'Resaltado frente al resto',
  },
  {
    primerPlano: '--color-cotizaciones-oscuro',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Gráficos: cotizaciones, tono oscuro',
  },
  {
    primerPlano: '--color-cotizaciones-medio',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Gráficos: cotizaciones, tono medio',
  },
  {
    primerPlano: '--color-pensiones-oscuro',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Gráficos: pensiones, tono oscuro',
  },
  {
    primerPlano: '--color-pensiones-medio',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Gráficos: pensiones, tono medio',
  },
  {
    primerPlano: '--color-estado-oscuro',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Gráficos: Estado, tono oscuro',
  },
  {
    primerPlano: '--color-neutro-medio',
    fondo: '--color-papel',
    uso: 'grafico',
    donde: 'Gráficos: series de apoyo',
  },
  {
    primerPlano: '--color-cotizaciones',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Rótulos de cotizaciones y afiliados',
  },
  {
    primerPlano: '--color-cotizaciones-oscuro',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Rótulos de cotizaciones, tono oscuro',
  },
  {
    primerPlano: '--color-pensiones',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Rótulos de pensiones y pensionistas',
  },
  {
    primerPlano: '--color-pensiones-oscuro',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Rótulos de pensiones, tono oscuro',
  },
  {
    primerPlano: '--color-fondo-reserva',
    fondo: '--color-papel',
    uso: 'texto',
    donde: 'Rótulos del Fondo de Reserva',
  },
];

/** Colores categóricos que deben distinguirse entre sí. */
export const CATEGORICOS = [
  '--color-cat-principal',
  '--color-cat-ocre',
  '--color-cat-verde-azulado',
  '--color-cat-vino',
  '--color-cat-gris',
] as const;

/** Diferencia mínima de luminosidad L* entre dos colores categóricos cualesquiera. */
export const DELTA_L_MINIMO = 7;
/** Diferencia mínima de color (CIE76) entre pares, para visión típica y simulada. */
export const DELTA_E_MINIMO = 12;

export const VISIONES: readonly ('normal' | TipoDaltonismo)[] = [
  'normal',
  'protanopia',
  'deuteranopia',
  'tritanopia',
];

export interface ResultadoPar extends ParContraste {
  readonly ratio: number;
  readonly cumple: boolean;
}

export function evaluarPares(tokens: ReadonlyMap<string, string>): ResultadoPar[] {
  return PARES.map((par) => {
    const a = tokens.get(par.primerPlano);
    const b = tokens.get(par.fondo);
    if (!a || !b) throw new Error(`Par con token inexistente: ${par.primerPlano} / ${par.fondo}`);
    const ratio = contraste(a, b);
    return { ...par, ratio, cumple: ratio >= UMBRAL[par.uso] };
  });
}

export interface ResultadoSeparacion {
  readonly vision: string;
  readonly a: string;
  readonly b: string;
  readonly valor: number;
  readonly minimo: number;
  readonly cumple: boolean;
}

/** Para cada visión, el par de categóricos más parecido; y la menor diferencia de L*. */
export function evaluarSeparacion(tokens: ReadonlyMap<string, string>): ResultadoSeparacion[] {
  const colores = CATEGORICOS.map((nombre) => {
    const hex = tokens.get(nombre);
    if (!hex) throw new Error(`Falta ${nombre}`);
    return { nombre, hex };
  });
  const resultados: ResultadoSeparacion[] = [];
  const peorPar = (
    medida: (a: string, b: string) => number,
  ): { a: string; b: string; valor: number } => {
    let peor = { a: '', b: '', valor: Number.POSITIVE_INFINITY };
    for (const [i, ci] of colores.entries()) {
      for (const cj of colores.slice(i + 1)) {
        const valor = medida(ci.hex, cj.hex);
        if (valor < peor.valor) peor = { a: ci.nombre, b: cj.nombre, valor };
      }
    }
    return peor;
  };
  const lum = peorPar((a, b) => Math.abs(hexALab(a)[0] - hexALab(b)[0]));
  resultados.push({
    vision: 'luminosidad (ΔL*)',
    ...lum,
    minimo: DELTA_L_MINIMO,
    cumple: lum.valor >= DELTA_L_MINIMO,
  });
  for (const vision of VISIONES) {
    const par = peorPar((a, b) =>
      vision === 'normal'
        ? deltaE(a, b)
        : deltaE(simularDaltonismo(a, vision), simularDaltonismo(b, vision)),
    );
    resultados.push({
      vision: `${vision} (ΔE)`,
      ...par,
      minimo: DELTA_E_MINIMO,
      cumple: par.valor >= DELTA_E_MINIMO,
    });
  }
  return resultados;
}

/** La secuencial debe oscurecerse de forma monótona de claro a oscuro. */
export function evaluarSecuencial(tokens: ReadonlyMap<string, string>): boolean {
  const luminosidades = [1, 2, 3, 4, 5].map((i) => {
    const hex = tokens.get(`--color-sec-${i}`);
    if (!hex) throw new Error(`Falta --color-sec-${i}`);
    return hexALab(hex)[0];
  });
  return luminosidades.every(
    (l, i) => i === 0 || l < (luminosidades[i - 1] ?? Number.POSITIVE_INFINITY),
  );
}
