/**
 * Datos de la pestaña «Gasto anual en tiempo de pensiones» (fase RC): las diez divisiones de la
 * clasificación funcional COFOG del gasto de las Administraciones Públicas (numerador) y el gasto en
 * pensiones contributivas con complemento a mínimos de la ejecución del presupuesto de la Seguridad
 * Social (denominador, la misma serie que usan «Financiación y déficit» y «La hucha»).
 *
 * Único módulo de la pestaña que importa /data (el denominador llega por el cargador de «Financiación
 * y déficit»); `FICHEROS_ESCALA_TIEMPO` lo lista para el test de procedencia.
 */
import cofogJson from '../../../data/internacional/eurostat-cofog-espana.json';
import type { DatoRotulado } from '../../components/fuentes';
import { Dato } from '../../engine/esquema-datos';
import { datoDeArchivo, suma, type PuntoAnual } from '../../engine/series-historicas';
import { cargarSerie, memorizar, validarArchivo, type SerieCargada } from '../historico/cargar';
import { datosFilasEjecucion, datosFinanciacion } from '../historico/datos-financiacion';

import { NOMBRE_DIVISION } from './nombres';

export { FICHEROS_ESCALA_TIEMPO } from './ficheros-escala';

/** Códigos de las diez divisiones de primer nivel, en el orden de su código. */
export const CODIGOS_DIVISION = [
  'GF01',
  'GF02',
  'GF03',
  'GF04',
  'GF05',
  'GF06',
  'GF07',
  'GF08',
  'GF09',
  'GF10',
] as const;
export type CodigoDivision = (typeof CODIGOS_DIVISION)[number];

/** División que contiene los grupos de vejez y supervivientes, es decir, las pensiones. */
export const DIVISION_PROTECCION_SOCIAL: CodigoDivision = 'GF10';

export interface DivisionCofog {
  readonly codigo: CodigoDivision;
  /** Rótulo de la división tal como lo escribe la fuente (en inglés). */
  readonly rotulo: string;
  /** Nombre en español que se muestra. */
  readonly nombre: string;
  readonly puntos: readonly PuntoAnual[];
  /** `Dato` de la serie con el rótulo de la fuente como cita. */
  readonly dato: DatoRotulado;
}

export interface DatosEscala {
  readonly divisiones: readonly DivisionCofog[];
  /** Gasto anual en pensiones contributivas con complemento a mínimos, en millones de euros. */
  readonly gastoPensiones: readonly PuntoAnual[];
  /** Datos de las dos filas de la ejecución que suman el denominador. */
  readonly datosPensiones: readonly DatoRotulado[];
  /** Años con las diez divisiones y el gasto en pensiones: los que admite el selector de año. */
  readonly aniosConvertibles: readonly number[];
  /** Años con gasto en pensiones: los que admite el importe propio. */
  readonly aniosImporte: readonly number[];
  readonly archivo: ReturnType<typeof validarArchivo>;
}

/** Rótulo de la fuente: el título de la serie hasta el código entre paréntesis. */
export function rotuloDeLaSerie(titulo: string, codigo: string): string {
  const i = titulo.indexOf(` (${codigo})`);
  if (i <= 0) throw new Error(`El título «${titulo}» no lleva el código ${codigo}`);
  return titulo.slice(0, i);
}

const tieneAnio = (puntos: readonly PuntoAnual[], anio: number): boolean =>
  puntos.some((p) => p.anio === anio);

export const datosEscala = memorizar((): DatosEscala => {
  const archivo = validarArchivo(cofogJson);
  const divisiones = CODIGOS_DIVISION.map((codigo): DivisionCofog => {
    const cargada: SerieCargada = cargarSerie(archivo, `gasto-${codigo.toLowerCase()}-es`);
    const rotulo = rotuloDeLaSerie(cargada.serie.title, codigo);
    return {
      codigo,
      rotulo,
      nombre: NOMBRE_DIVISION[codigo],
      puntos: cargada.puntos,
      dato: {
        ...Dato.parse({
          ...cargada.dato,
          quote: rotulo,
          location: 'Dimensión «cofog99» del conjunto de datos, categoría de ese código',
        }),
        rotulo: `Rótulo de la división ${codigo}`,
      },
    };
  });
  const financiacion = datosFinanciacion();
  const gastoPensiones = suma(
    financiacion.ejecucion.sumaPensiones.puntos,
    financiacion.ejecucion.complementoMinimos.puntos,
  );
  const filas = datosFilasEjecucion();
  const aniosImporte = gastoPensiones.map((p) => p.anio);
  return {
    divisiones,
    gastoPensiones,
    datosPensiones: [filas.sumaPensiones, filas.complementoMinimos],
    aniosConvertibles: aniosImporte.filter((a) => divisiones.every((d) => tieneAnio(d.puntos, a))),
    aniosImporte,
    archivo,
  };
});

/** `Dato` de un dato suelto del fichero de COFOG (definiciones y metadatos de la fuente). */
export function datoSueltoCofog(id: string): Dato {
  return datoDeArchivo(datosEscala().archivo, id);
}
