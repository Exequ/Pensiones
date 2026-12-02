/**
 * Registro de cambios de la web (fase R15): esquema del fichero editable
 * `src/contenido/registro-cambios/registro-cambios.json` y agrupación por mes. Lógica pura, sin React
 * ni DOM.
 */
import { z } from 'zod';

export const TIPOS_DE_CAMBIO = ['contenido', 'datos', 'funcion', 'correccion'] as const;
export type TipoDeCambio = (typeof TIPOS_DE_CAMBIO)[number];

/** Rótulo visible de cada tipo. */
export const ROTULO_TIPO: Record<TipoDeCambio, string> = {
  contenido: 'Contenido',
  datos: 'Datos',
  funcion: 'Función',
  correccion: 'Corrección',
};

export const EntradaRegistro = z.strictObject({
  fecha: z.iso.date({ error: 'fecha debe ser AAAA-MM-DD' }),
  tipo: z.enum(TIPOS_DE_CAMBIO),
  /** Rutas de las páginas afectadas («/hucha»); vacío si el cambio afecta a toda la web. */
  paginas: z.array(z.string().regex(/^\/[a-z-]*$/)),
  texto: z.string().trim().min(1),
  /** Interno, no visible: solicitudes de cambio fusionadas de las que procede la entrada. */
  prs: z.array(z.number().int().positive()).optional(),
});
export type EntradaRegistro = z.infer<typeof EntradaRegistro>;

export const RegistroCambios = z.strictObject({
  descripcion: z.string(),
  entradas: z.array(EntradaRegistro).min(1),
});
export type RegistroCambios = z.infer<typeof RegistroCambios>;

export interface MesRegistro {
  /** «AAAA-MM». */
  readonly mes: string;
  readonly entradas: readonly EntradaRegistro[];
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** «2026-12» → «Diciembre de 2026». */
export function nombreDeMes(mes: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(mes);
  const nombre = m ? MESES[Number(m[2]) - 1] : undefined;
  if (!m || nombre === undefined) throw new RangeError(`Mes no válido: ${mes}`);
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} de ${m[1] ?? ''}`;
}

/**
 * Entradas agrupadas por mes, de más reciente a más antiguo. Dentro de un mes, por fecha
 * descendente; a igual fecha, en el orden del fichero.
 */
export function agruparPorMes(entradas: readonly EntradaRegistro[]): MesRegistro[] {
  const ordenadas = entradas
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.fecha.localeCompare(a.e.fecha) || a.i - b.i)
    .map(({ e }) => e);
  const meses: { mes: string; entradas: EntradaRegistro[] }[] = [];
  for (const e of ordenadas) {
    const mes = e.fecha.slice(0, 7);
    const ultimo = meses.at(-1);
    if (ultimo?.mes === mes) ultimo.entradas.push(e);
    else meses.push({ mes, entradas: [e] });
  }
  return meses;
}
