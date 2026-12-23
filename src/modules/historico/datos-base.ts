/** Citas que sostienen la definición de «base de cotización» y «Dónde ver tu base» (fase AU1). */
import baseJson from '../../../data/normativa/base-de-cotizacion.json';
import { ArchivoDatos, type Dato } from '../../engine/esquema-datos';
import { memorizar } from './cargar';

const datos = memorizar(() => ArchivoDatos.parse(baseJson).data ?? []);

export function datoBase(id: string): Dato {
  const d = datos().find((x) => x.id === id);
  if (d === undefined) throw new Error(`Falta el dato «${id}» en base-de-cotizacion`);
  return d;
}
