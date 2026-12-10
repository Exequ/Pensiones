/**
 * Estado de la página «Cobrado frente a cotizado» en la dirección (enlaces compartibles con
 * `HashRouter`: los parámetros van tras la ruta, dentro del «#»). Lógica pura: lee y escribe
 * `URLSearchParams` y descarta lo que no sea un valor admitido, que vuelve al valor por defecto.
 */
import {
  DESCUENTO_POR_DEFECTO,
  type IndiceDescuento,
  type Mortalidad,
  type Persona,
  type Sexo,
  type TipoCotizacion,
  type Viudedad,
} from '../../engine/cobrado-cotizado';

export interface EstadoCobrado {
  readonly persona: Persona;
  readonly sexo: Sexo;
  readonly viudedad: Viudedad;
  readonly tipo: TipoCotizacion;
  readonly mortalidad: Mortalidad;
  /** Índice del tipo de descuento real en `tiposDescuento` de M7. */
  readonly descuento: IndiceDescuento;
}

/** Valores por defecto: la medida principal (base media, tipo imputable, INE, sin viudedad). */
export const ESTADO_POR_DEFECTO: EstadoCobrado = {
  persona: 'B',
  sexo: 'hombres',
  viudedad: 'no',
  tipo: 'imputable',
  mortalidad: 'ine_cohorte',
  descuento: DESCUENTO_POR_DEFECTO,
};

/** Valor de cada opción en la dirección (legible y estable). */
const EN_URL = {
  persona: { A: 'minima', B: 'media', C: 'maxima' },
  sexo: { hombres: 'hombre', mujeres: 'mujer' },
  viudedad: { no: 'no', si: 'si' },
  tipo: { imputable: 'imputable', total: 'total' },
  mortalidad: { ine_cohorte: 'ine', pensionistas: 'pensionistas' },
  descuento: { 0: '0', 1: '1', 2: '2' },
} as const;

type Clave = keyof typeof EN_URL;

function leer<K extends Clave>(parametros: URLSearchParams, clave: K): EstadoCobrado[K] {
  const crudo = parametros.get(clave);
  const pares = Object.entries(EN_URL[clave]) as [string, string][];
  const encontrado = pares.find(([, enUrl]) => enUrl === crudo);
  if (encontrado === undefined) return ESTADO_POR_DEFECTO[clave];
  const [valor] = encontrado;
  return (clave === 'descuento' ? Number(valor) : valor) as EstadoCobrado[K];
}

export function leerEstado(parametros: URLSearchParams): EstadoCobrado {
  return {
    persona: leer(parametros, 'persona'),
    sexo: leer(parametros, 'sexo'),
    viudedad: leer(parametros, 'viudedad'),
    tipo: leer(parametros, 'tipo'),
    mortalidad: leer(parametros, 'mortalidad'),
    descuento: leer(parametros, 'descuento'),
  };
}

/** Parámetros de la dirección para un estado: lo que es el valor por defecto no se escribe. */
export function escribirEstado(estado: EstadoCobrado): URLSearchParams {
  const p = new URLSearchParams();
  for (const clave of Object.keys(EN_URL) as Clave[]) {
    const valor = estado[clave];
    if (valor === ESTADO_POR_DEFECTO[clave]) continue;
    const tabla = EN_URL[clave] as Readonly<Record<string, string>>;
    const enUrl = tabla[String(valor)];
    if (enUrl !== undefined) p.set(clave, enUrl);
  }
  return p;
}
