/**
 * Datos de la tarjeta «Los jubilados de ahora cobran más de lo que cotizaron» (fase RV): el cociente
 * cobrado/cotizado de M7 para las seis personas tipo de la cohorte que se jubila en el año de los euros
 * (`m7-resumen`: mortalidad INE de la generación, sin complemento a mínimos) y el factor de equidad
 * actuarial que publican Devesa et al. (2025) con las altas de jubilación de 2023. Solo lee y valida:
 * ninguna cifra se calcula en el navegador.
 */
import resumenJson from '../../../data/proyecciones/m7-resumen.json';
import devesaJson from '../../../data/sistema/fdea-devesa-2025.json';
import type { Persona, Sexo } from '../../engine/cobrado-cotizado';
import {
  ArchivoDatos,
  ArchivoSalidaM7,
  Dato,
  type Dato as DatoTipo,
} from '../../engine/esquema-datos';
import { memorizar } from '../historico/cargar';

/** Índice del tipo de descuento real de las columnas `*_2` de M7 (el valor por defecto de la página). */
const INDICE_DESCUENTO = 2;

export interface FilaJubilados {
  readonly persona: Persona;
  readonly sexo: Sexo;
  /** Cociente a la jubilación, con la parte del tipo imputable a la jubilación. */
  readonly imputable: number;
  /** Cociente a la jubilación, con todo el tipo de contingencias comunes. */
  readonly total: number;
}

export interface Rango {
  readonly minimo: number;
  readonly maximo: number;
}

export interface DatosJubilados {
  /** Nombre corto del modelo («M7»), del identificador de la salida. */
  readonly modelo: string;
  readonly cohorte: number;
  /** Año de la jubilación (el de los euros constantes de M7). */
  readonly anio: number;
  /** Tipo de descuento real de los cocientes, como fracción. */
  readonly descuento: number;
  readonly filas: readonly FilaJubilados[];
  readonly imputable: Rango;
  readonly total: Rango;
  readonly devesa: {
    /** Cita corta de la publicación («Devesa et al. (2025)»), del título del fichero. */
    readonly cita: string;
    /** FdEA contributivo de las altas de 2023 (sin complementos a mínimos), con un solo descuento. */
    readonly fdeaContributivo: number;
    /** FdEA de las altas de 2023 con complementos a mínimos, con un solo descuento. */
    readonly fdea: number;
    /** Descuento real de las cotizaciones y de las pensiones en los dos cocientes (fracción). */
    readonly descuento: number;
    /** El mismo FdEA contributivo con un descuento de las pensiones menor que el de las cotizaciones. */
    readonly dosDescuentos: { readonly fdeaContributivo: number; readonly pensiones: number };
    /** Altas de jubilación de la muestra. */
    readonly altas: number;
    readonly anio: number;
    readonly datos: readonly DatoTipo[];
  };
  readonly datoM7: DatoTipo;
}

const numero = (v: string | number | undefined): number => {
  if (typeof v !== 'number') throw new Error('Celda numérica esperada en m7-resumen');
  return v;
};

const rango = (valores: readonly number[]): Rango => ({
  minimo: Math.min(...valores),
  maximo: Math.max(...valores),
});

export const datosJubilados = memorizar((): DatosJubilados => {
  const resumen = ArchivoSalidaM7.parse(resumenJson);
  const devesa = ArchivoDatos.parse(devesaJson);
  const col = new Map(resumen.columnas.map((c, j) => [c.id, j]));
  const celda = (fila: readonly (string | number)[], id: string): string | number => {
    const j = col.get(id);
    const v = j === undefined ? undefined : fila[j];
    if (v === undefined) throw new Error(`m7-resumen no tiene la columna «${id}»`);
    return v;
  };
  const elegidas = resumen.filas.filter(
    (f) =>
      celda(f, 'viudedad') === 'no' &&
      celda(f, 'mortalidad') === 'ine_cohorte' &&
      celda(f, 'complemento_minimos') === 'sin',
  );
  if (elegidas.length === 0) throw new Error('m7-resumen no tiene las filas de la tarjeta');
  const filas: FilaJubilados[] = elegidas.map((f) => ({
    persona: celda(f, 'persona') as Persona,
    sexo: celda(f, 'sexo') as Sexo,
    imputable: numero(celda(f, `mwr_jub_${String(INDICE_DESCUENTO)}_imputable`)),
    total: numero(celda(f, `mwr_jub_${String(INDICE_DESCUENTO)}_total`)),
  }));
  const cohortes = new Set(elegidas.map((f) => numero(celda(f, 'cohorte'))));
  const [cohorte] = [...cohortes];
  if (cohortes.size !== 1 || cohorte === undefined)
    throw new Error('m7-resumen debe tener una sola cohorte');
  const anio = resumen.parametros.find((p) => p.id === 'anio-euros')?.valor;
  if (anio === undefined) throw new Error('M7 no tiene el parámetro «anio-euros»');
  const descuento = resumen.tiposDescuento[INDICE_DESCUENTO];
  if (descuento === undefined) throw new Error('M7 no tiene el tipo de descuento de la tarjeta');

  const porId = new Map((devesa.data ?? []).map((d) => [d.id, d]));
  const datoDevesa = (id: string): DatoTipo => {
    const d = porId.get(id);
    if (d === undefined) throw new Error(`Devesa et al. (2025): falta el dato «${id}»`);
    const { id: _id, ...resto } = d;
    return resto;
  };
  const citaTitulo = /\(([^()]+ et al\.), (\d{4})\)/.exec(devesa.title);
  if (!citaTitulo?.[1] || !citaTitulo[2])
    throw new Error('El título de Devesa et al. no lleva la cita «(Autor et al., año)»');
  const contributivo = datoDevesa('fdea-contributivo-altas-2023-mismo-tipo');
  const conMinimos = datoDevesa('fdea-altas-2023-mismo-tipo');
  const descuentoDevesa = datoDevesa('tipo-descuento-cotizaciones');
  const contributivoDosTipos = datoDevesa('fdea-contributivo-altas-2023');
  const descuentoPensiones = datoDevesa('tipo-descuento-pensiones-tabla-4');
  const altasDevesa = datoDevesa('altas-jubilacion-2023-muestra');

  return {
    modelo: resumen.modelo.id.toUpperCase(),
    cohorte,
    anio,
    descuento,
    filas,
    imputable: rango(filas.map((f) => f.imputable)),
    total: rango(filas.map((f) => f.total)),
    devesa: {
      cita: `${citaTitulo[1]} (${citaTitulo[2]})`,
      fdeaContributivo: numero(contributivo.value),
      fdea: numero(conMinimos.value),
      anio: Number(contributivo.period),
      descuento: numero(descuentoDevesa.value) / 100,
      dosDescuentos: {
        fdeaContributivo: numero(contributivoDosTipos.value),
        pensiones: numero(descuentoPensiones.value) / 100,
      },
      altas: numero(altasDevesa.value),
      datos: [
        contributivo,
        conMinimos,
        descuentoDevesa,
        altasDevesa,
        contributivoDosTipos,
        descuentoPensiones,
      ],
    },
    datoM7: Dato.parse({
      value: resumen.filas.length,
      unit: 'filas de la tabla',
      period: String(anio),
      source: resumen.source,
      fetchedAt: resumen.fetchedAt,
      confidence: resumen.confidence,
      naturaleza: resumen.naturaleza,
      notes: `Salida del modelo M7, ejecutada el ${resumen.origen.ejecutadoEl}; ${resumen.escenario.literal}`,
    }),
  };
});
