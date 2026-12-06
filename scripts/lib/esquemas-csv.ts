/**
 * Esquemas Zod de las filas de algunos CSV de /data que la web lee tal cual (fase R17b, piloto).
 *
 * Los JSON de /data ya se validan con Zod en `npm run validate:data`; los CSV solo se comprobaban
 * por su JSON hermano (procedencia) y, en las extracciones de PDF, por columnas y huellas. Este
 * módulo valida, fila a fila, la cabecera exacta, el tipo de cada celda y que no haya filas repetidas
 * para un conjunto pequeño de ficheros. Se ejecuta solo en los scripts (validación de datos y
 * pruebas): no entra en la compilación de la web, que no añade ni un byte.
 *
 * Para añadir un fichero: una entrada en `ESQUEMAS_CSV` con su ruta dentro de /data, las columnas en
 * orden, el esquema de una fila y las columnas que forman la clave.
 */
import { z } from 'zod';

/** Número decimal escrito con punto, sin separador de miles (como lo escriben los ETL). */
const numero = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/, { error: 'no es un número con punto decimal' })
  .transform(Number);

const entero = (minimo: number, maximo: number) =>
  z
    .string()
    .regex(/^-?\d+$/, { error: 'no es un número entero' })
    .transform(Number)
    .pipe(z.number().int().min(minimo).max(maximo));

const anio = entero(1900, 2100);
const codigo = (patron: RegExp) =>
  z.string().regex(patron, { error: `no sigue el patrón ${String(patron)}` });
const noVacio = z.string().min(1, { error: 'celda vacía' });
const sexo = z.enum(['hombres', 'mujeres', 'total', 'no-aplica', 'ambos']);

export interface EsquemaCsv {
  /** Columnas de la cabecera, en orden. */
  readonly columnas: readonly string[];
  /** Esquema de una fila (objeto con una cadena por columna). */
  readonly fila: z.ZodType;
  /** Columnas que identifican una fila: no puede haber dos filas con los mismos valores. */
  readonly clave: readonly string[];
}

/** Esquemas por ruta del fichero dentro de /data. */
export const ESQUEMAS_CSV: Readonly<Record<string, EsquemaCsv>> = {
  'internacional/eurostat-indicadores.csv': {
    columnas: ['indicador', 'pais', 'sexo', 'edad', 'unidad', 'anio', 'valor'],
    fila: z.strictObject({
      indicador: codigo(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      pais: codigo(/^[A-Z][A-Z0-9_]{1,9}$/),
      sexo,
      edad: noVacio,
      unidad: codigo(/^[A-Z][A-Z0-9_]*$/),
      anio,
      valor: numero,
    }),
    clave: ['indicador', 'pais', 'sexo', 'edad', 'unidad', 'anio'],
  },
  'internacional/ocde-pag.csv': {
    columnas: ['pais', 'medida', 'sexo', 'edad', 'opcionalidad', 'unidad', 'anio', 'valor'],
    fila: z.strictObject({
      pais: codigo(/^[A-Z][A-Z0-9_]{1,9}$/),
      medida: codigo(/^[A-Z][A-Z0-9_]*$/),
      sexo,
      edad: noVacio,
      opcionalidad: noVacio,
      unidad: codigo(/^[A-Z][A-Z0-9_]*$/),
      anio,
      valor: numero,
    }),
    clave: ['pais', 'medida', 'sexo', 'edad', 'opcionalidad', 'unidad', 'anio'],
  },
  'demografia/poblacion-edad-sexo.csv': {
    columnas: ['anio', 'sexo', 'edad', 'poblacion', 'tipo', 'tramo_abierto'],
    fila: z.strictObject({
      anio,
      sexo: z.enum(['ambos', 'hombres', 'mujeres']),
      edad: entero(0, 120),
      poblacion: entero(0, 100_000_000),
      tipo: z.enum(['definitivo', 'provisional']),
      tramo_abierto: z.enum(['0', '1']),
    }),
    clave: ['anio', 'sexo', 'edad'],
  },
};

export interface ErrorCsv {
  /** Línea del fichero (la cabecera es la 1). */
  readonly linea: number;
  readonly mensaje: string;
}

/** Máximo de errores que se informan por fichero (el resto se resume en uno). */
const MAXIMO_ERRORES = 20;

/**
 * Valida el texto de un CSV sin comillas ni comas dentro de las celdas (los de `ESQUEMAS_CSV` no las
 * tienen; una fila con más o menos celdas que la cabecera es un error).
 */
export function validarCsvConEsquema(texto: string, esquema: EsquemaCsv): ErrorCsv[] {
  const errores: ErrorCsv[] = [];
  const lineas = texto.split('\n');
  if (lineas.at(-1) === '') lineas.pop();
  const cabecera = lineas[0]?.split(',') ?? [];
  if (cabecera.join(',') !== esquema.columnas.join(',')) {
    return [{ linea: 1, mensaje: `cabecera «${cabecera.join(',')}» distinta de la esperada` }];
  }
  if (lineas.length < 2) return [{ linea: 1, mensaje: 'el fichero no tiene filas' }];
  const vistas = new Map<string, number>();
  let total = 0;
  for (const [i, linea] of lineas.entries()) {
    if (i === 0) continue;
    const n = i + 1;
    const celdas = linea.split(',');
    const anotar = (mensaje: string) => {
      total += 1;
      if (errores.length < MAXIMO_ERRORES) errores.push({ linea: n, mensaje });
    };
    if (celdas.length !== esquema.columnas.length) {
      anotar(`${String(celdas.length)} celdas; se esperaban ${String(esquema.columnas.length)}`);
      continue;
    }
    const fila = Object.fromEntries(esquema.columnas.map((c, j) => [c, celdas[j] ?? '']));
    const resultado = esquema.fila.safeParse(fila);
    if (!resultado.success) {
      for (const p of resultado.error.issues) anotar(`${p.path.join('.')}: ${p.message}`);
      continue;
    }
    const clave = esquema.clave.map((c) => fila[c]).join('|');
    const anterior = vistas.get(clave);
    if (anterior !== undefined)
      anotar(`fila repetida (la misma clave que la línea ${String(anterior)})`);
    else vistas.set(clave, n);
  }
  if (total > errores.length)
    errores.push({ linea: 0, mensaje: `y ${String(total - errores.length)} errores más` });
  return errores;
}
