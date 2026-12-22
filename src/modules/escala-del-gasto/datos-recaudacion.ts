/**
 * Datos de la pestaña «Saldo sobre los ingresos por un impuesto» (fase RC): los ingresos por cuatro
 * categorías de impuestos de las Administraciones Públicas (SEC) y las definiciones de saldo que ya
 * tiene «Financiación y déficit», cada una con su criterio de registro. Único módulo de la pestaña que
 * importa /data (los saldos llegan por el cargador de «Financiación y déficit»);
 * `FICHEROS_ESCALA_RECAUDACION` lo lista para el test de procedencia.
 */
import recaudacionJson from '../../../data/internacional/eurostat-recaudacion-espana.json';
import type { DatoRotulado } from '../../components/fuentes';
import { Dato } from '../../engine/esquema-datos';
import type { CriterioRegistro } from '../../engine/escala-gasto';
import { datoDeArchivo, diferencia, type PuntoAnual } from '../../engine/series-historicas';
import { cargarSerie, memorizar, validarArchivo } from '../historico/cargar';
import { datosFinanciacion } from '../historico/datos-financiacion';
import { rotuloDeLaSerie } from './datos-escala';

import { NOMBRE_IMPUESTO } from './nombres';

export { FICHEROS_ESCALA_RECAUDACION } from './ficheros-escala';

export interface Impuesto {
  readonly codigo: string;
  /** Rótulo de la categoría tal como lo escribe la fuente (en inglés). */
  readonly rotulo: string;
  /** Nombre en español que se muestra. */
  readonly nombre: string;
  readonly puntos: readonly PuntoAnual[];
  readonly dato: DatoRotulado;
}

export interface DefinicionSaldo {
  readonly id: string;
  readonly etiqueta: string;
  readonly criterio: CriterioRegistro;
  /** Descripción del criterio para la tabla. */
  readonly textoCriterio: string;
  readonly puntos: readonly PuntoAnual[];
  readonly dato: DatoRotulado;
  /** Id de la definición del módulo que la explica. */
  readonly definicion: string;
}

export interface DatosRecaudacion {
  readonly impuestos: readonly Impuesto[];
  readonly saldos: readonly DefinicionSaldo[];
  /** Años con ingresos por todas las categorías (los del selector: hay un saldo SEC en cada uno). */
  readonly anios: readonly number[];
  readonly archivo: ReturnType<typeof validarArchivo>;
}

/** Categorías de impuestos en el orden en que se muestran (el de su código del SEC). */
const IMPUESTOS = [
  { codigo: 'D51A_C1', id: 'recaudacion-d51a-c1-es' },
  { codigo: 'D51B_C2', id: 'recaudacion-d51b-c2-es' },
  { codigo: 'D211', id: 'recaudacion-d211-es' },
  { codigo: 'D214A', id: 'recaudacion-d214a-es' },
] as const;

export const datosRecaudacion = memorizar((): DatosRecaudacion => {
  const archivo = validarArchivo(recaudacionJson);
  const impuestos = IMPUESTOS.map(({ codigo, id }): Impuesto => {
    const cargada = cargarSerie(archivo, id);
    const rotulo = rotuloDeLaSerie(cargada.serie.title, codigo);
    return {
      codigo,
      rotulo,
      nombre: NOMBRE_IMPUESTO[codigo],
      puntos: cargada.puntos,
      dato: {
        ...Dato.parse({
          ...cargada.dato,
          quote: rotulo,
          location: 'Dimensión «na_item» del conjunto de datos, categoría de ese código',
        }),
        rotulo: `Rótulo de la categoría ${codigo}`,
      },
    };
  });
  const f = datosFinanciacion();
  const p = f.presupuesto;
  const saldos: DefinicionSaldo[] = [
    {
      id: 'saldo-presupuestario-no-financiero',
      etiqueta: 'Saldo presupuestario no financiero',
      criterio: 'presupuestario',
      textoCriterio: 'Presupuestario (derechos y obligaciones reconocidos)',
      puntos: p.saldoNoFinanciero.puntos,
      dato: p.saldoNoFinanciero.dato,
      definicion: 'saldo-presupuestario-no-financiero',
    },
    {
      id: 'saldo-presupuestario-total',
      etiqueta: 'Saldo presupuestario total',
      criterio: 'presupuestario',
      textoCriterio: 'Presupuestario (derechos y obligaciones reconocidos)',
      puntos: p.saldoTotal.puntos,
      dato: p.saldoTotal.dato,
      definicion: 'saldo-presupuestario-total',
    },
    {
      id: 'saldo-no-financiero-menos-transferencias',
      etiqueta: 'Saldo no financiero menos transferencias corrientes del Estado (cálculo propio)',
      criterio: 'presupuestario',
      textoCriterio: 'Presupuestario (derechos y obligaciones reconocidos)',
      puntos: diferencia(p.saldoNoFinanciero.puntos, p.transferenciasEstado.puntos),
      dato: p.saldoNoFinanciero.dato,
      definicion: 'saldo-no-financiero-menos-transferencias',
    },
    {
      id: 'capacidad-necesidad-financiacion-sec',
      etiqueta: 'Capacidad o necesidad de financiación SEC de los fondos de la Seguridad Social',
      criterio: 'sec',
      textoCriterio: 'Sistema europeo de cuentas (SEC)',
      puntos: f.saldoSec.millones.puntos,
      dato: f.saldoSec.millones.dato,
      definicion: 'capacidad-necesidad-financiacion-sec',
    },
  ];
  const secPuntos = f.saldoSec.millones.puntos;
  const tieneTodos = (anio: number) =>
    impuestos.every((i) => i.puntos.some((x) => x.anio === anio));
  return {
    impuestos,
    saldos,
    anios: secPuntos.map((x) => x.anio).filter(tieneTodos),
    archivo,
  };
});

/** `Dato` de un dato suelto del fichero de recaudación (criterio y perímetro de la fuente). */
export function datoSueltoRecaudacion(id: string): Dato {
  return datoDeArchivo(datosRecaudacion().archivo, id);
}
