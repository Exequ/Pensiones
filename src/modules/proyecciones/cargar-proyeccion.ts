/**
 * Lectura de una salida de los modelos (`data/proyecciones`), sin importar ninguna: la usan
 * «Proyecciones» y la página de la «hucha».
 */
import {
  ArchivoProyeccion,
  Dato,
  type ArchivoProyeccion as ArchivoProyeccionTipo,
  type Dato as DatoTipo,
} from '../../engine/esquema-datos';

export type FilaModelo = Readonly<Record<string, string | number>>;

/** Una salida de modelo ya validada: el fichero, sus filas por columna y el `Dato` para `SourceLine`. */
export interface TablaModelo {
  readonly archivo: ArchivoProyeccionTipo;
  readonly filas: readonly FilaModelo[];
  readonly dato: DatoTipo;
}

function periodoInicial(filas: readonly FilaModelo[]): string {
  const anios = filas.map((f) => f['anio']).filter((a): a is number => typeof a === 'number');
  return String(Math.min(...anios));
}

/** Convierte un fichero de /data/proyecciones en sus filas por columna y su `Dato`. */
export function cargarProyeccion(json: unknown): TablaModelo {
  const archivo = ArchivoProyeccion.parse(json);
  const filas = archivo.filas.map((fila) => {
    const registro: Record<string, string | number> = {};
    archivo.columnas.forEach((columna, j) => {
      registro[columna.id] = fila[j] as string | number;
    });
    return registro;
  });
  const dato = Dato.parse({
    value: filas.length,
    unit: 'filas de la tabla',
    period: periodoInicial(filas),
    source: archivo.source,
    fetchedAt: archivo.fetchedAt,
    confidence: archivo.confidence,
    naturaleza: archivo.naturaleza,
    notes: `Salida del modelo ${archivo.modelo.id.toUpperCase()}, ejecutada el ${archivo.origen.ejecutadoEl}; escenario: ${archivo.escenario.literal}.`,
  });
  return { archivo, filas, dato };
}
