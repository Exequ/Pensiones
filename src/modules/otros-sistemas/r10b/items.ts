/**
 * Elementos de los ficheros de /data de la fase R10b («Otros sistemas» ampliado): cada elemento es
 * una frase con su cita y su ubicación (o una cifra con su unidad). Se validan con el esquema de
 * /data al cargarlos. Solo los módulos `datos-*.ts` de esta carpeta importan ficheros de /data.
 */
import type { DatoRotulado } from '../../../components/fuentes';
import { ArchivoDatos, Dato } from '../../../engine/esquema-datos';

export interface Item {
  readonly id: string;
  readonly valor: string | number;
  readonly unidad: string;
  readonly periodo: string;
  /** El mismo dato con su frase como rótulo («Se refiere a») para el desplegable «Fuentes». */
  readonly dato: DatoRotulado;
}

export interface ArchivoItems {
  readonly archivo: ArchivoDatos;
  readonly items: readonly Item[];
  /** Elementos cuyo identificador empieza por el prefijo, en el orden del fichero. */
  readonly con: (prefijo: string) => readonly Item[];
}

/** Valida el fichero y lo expone como lista de elementos. */
export function cargarItems(json: unknown): ArchivoItems {
  const archivo = ArchivoDatos.parse(json);
  const items = (archivo.data ?? []).map(({ id, ...resto }): Item => {
    const dato = Dato.parse(resto);
    return {
      id,
      valor: dato.value,
      unidad: dato.unit,
      periodo: dato.period,
      dato: typeof dato.value === 'string' ? { ...dato, rotulo: dato.value } : dato,
    };
  });
  return { archivo, items, con: (prefijo) => items.filter((i) => i.id.startsWith(prefijo)) };
}

/** El elemento con ese identificador exacto; falla con un mensaje claro si no existe. */
export function elemento(fichero: ArchivoItems, id: string): Item {
  const i = fichero.items.find((x) => x.id === id);
  if (i === undefined)
    throw new Error(`Falta el dato «${id}» en el fichero «${fichero.archivo.id}»`);
  return i;
}

/** El dato de una cifra con una etiqueta como rótulo del desplegable «Fuentes». */
export function rotulado(item: Item, etiqueta: string): DatoRotulado {
  return { ...item.dato, rotulo: etiqueta };
}
