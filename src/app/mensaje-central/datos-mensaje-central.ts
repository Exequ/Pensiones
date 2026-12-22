/**
 * Datos del bloque «Lo esencial» de la portada (fase RM). Reutiliza los cálculos de otras páginas para
 * que cada cifra sea la misma que allí: la brecha contributiva de la tarjeta del déficit de «Mitos y
 * realidades» (fase RM2b), el cociente cobrado/cotizado de M7 de la tarjeta de los jubilados, la
 * cronología de «Reformas» y el aumento de la salida de M4 en el escenario base de «Proyecciones». Solo lee, valida
 * y elige; los recuentos están en `src/engine/mensaje-central.ts`. Se carga con el bloque, de forma
 * diferida, para no engordar la carga inicial de la portada.
 */
import constitucionJson from '../../../data/normativa/constitucion-pensiones.json';
import cronologiaJson from '../../../data/normativa/cronologia.json';
import m4Json from '../../../data/proyecciones/m4-escenarios.json';
import {
  ArchivoCronologia,
  ArchivoDatos,
  ArchivoProyeccion,
  Dato,
  type Dato as DatoTipo,
} from '../../engine/esquema-datos';
import { aumentoDeLaDiferencia, reformasDesde } from '../../engine/mensaje-central';
import { memorizar } from '../../modules/historico/cargar';
import { datosJubilados, type Rango } from '../../modules/mitos-y-realidades/datos-jubilados';
import { datosBrecha } from '../../modules/mitos-y-realidades/datos-brecha';
import { CITAS, COLUMNAS_M4, ESCENARIO_BASE_M4, NORMA_INICIO_RECUENTO } from './ids';

/** Una cita literal de la Constitución o del Tribunal Constitucional, con su `Dato` de fuente. */
export interface Cita {
  readonly texto: string;
  readonly lugar: string;
  readonly dato: DatoTipo;
}

export interface DatosMensajeCentral {
  readonly brecha: {
    readonly anio: number;
    /** Ingresos contributivos sobre gasto contributivo (fracción). */
    readonly cobertura: number;
    /** Gasto contributivo menos ingresos contributivos, millones de euros. */
    readonly importe: number;
    /** Brecha sobre el PIB (fracción). */
    readonly pib: number;
    readonly datos: readonly DatoTipo[];
  };
  readonly reformas: {
    readonly desde: number;
    /** Nombre corto de la norma que abre el recuento («Ley 27/2011»), del título de la cronología. */
    readonly nombreInicio: string;
    readonly numero: number;
    /** Títulos de las normas que cuentan, en orden de fecha. */
    readonly titulos: readonly string[];
    readonly datos: readonly DatoTipo[];
  };
  readonly cobrado: {
    readonly modelo: string;
    readonly cohorte: number;
    readonly anio: number;
    /** Tipo de descuento real (fracción). */
    readonly descuento: number;
    /** Cociente a la jubilación con la parte del tipo imputable a la jubilación. */
    readonly rango: Rango;
    readonly datos: readonly DatoTipo[];
  };
  readonly proyeccion: {
    readonly modelo: string;
    /** Último año observado y su saldo contributivo (fracción del PIB del INE). */
    readonly anioObservado: number;
    readonly saldoObservado: number;
    /** Último año de la proyección y su saldo (fracción del PIB aproximado del modelo). */
    readonly anioFinal: number;
    readonly saldoFinal: number;
    /**
     * Aumento de la diferencia entre las prestaciones contributivas de la Seguridad Social y las
     * cotizaciones que las pagan (saldo contributivo de M4) entre el año observado y el último de la
     * proyección, en puntos del PIB (fases RM3 y RA5b). Es la única cifra de M4 visible en el bloque.
     */
    readonly aumento: number;
    /** Crecimiento real de los salarios y de los precios del escenario base (fracciones). */
    readonly g: number;
    readonly ipc: number;
    readonly datos: readonly DatoTipo[];
  };
  readonly citas: {
    readonly art41: Cita;
    readonly art50: Cita;
    readonly capitulo: Cita;
    readonly art53: Cita;
    readonly stcCuantia: Cita;
    readonly stcCotizacion: Cita;
  };
}

/** «Ley 27/2011, de 1 de agosto, sobre…» → «Ley 27/2011»: lo que va antes de la primera coma. */
function nombreCorto(titulo: string): string {
  return (titulo.split(',')[0] ?? titulo).trim();
}

export const datosMensajeCentral = memorizar((): DatosMensajeCentral => {
  // Brecha contributiva: la de la tarjeta del déficit de «Mitos y realidades».
  const { brecha: br, datosBrecha: fuentesBrecha } = datosBrecha();

  // Reformas: normas con rango de ley que cambian la fórmula o la revalorización desde 2011.
  const cronologia = ArchivoCronologia.parse(cronologiaJson);
  const recuento = reformasDesde(cronologia.normas, NORMA_INICIO_RECUENTO);
  const inicioRecuento = cronologia.normas.find((n) => n.id === NORMA_INICIO_RECUENTO);
  if (inicioRecuento === undefined) throw new Error('Falta la norma que abre el recuento');
  const datosReformas = recuento.normas.map((n) =>
    Dato.parse({
      value: n.titulo,
      unit: 'norma',
      period: n.fecha.slice(0, 4),
      source: n.source,
      fetchedAt: n.fetchedAt,
      confidence: n.confidence,
    }),
  );

  // Cobrado frente a cotizado: el rango de la tarjeta de los jubilados (M7, cohorte del resumen).
  const j = datosJubilados();

  // Proyección: M4, escenario base, legislación congelada.
  const m4 = ArchivoProyeccion.parse(m4Json);
  const base = m4.escenarios?.find((e) => e.id === ESCENARIO_BASE_M4);
  const observada = m4.filaObservada;
  if (base === undefined || observada === undefined) {
    throw new Error('La salida de M4 no tiene escenario base o fila observada');
  }
  const indice = (id: string): number => {
    const i = m4.columnas.findIndex((c) => c.id === id);
    if (i < 0) throw new Error(`M4 no tiene la columna «${id}»`);
    return i;
  };
  const iEscenario = indice(COLUMNAS_M4.escenario);
  const iAnio = indice(COLUMNAS_M4.anio);
  const iSaldo = indice(COLUMNAS_M4.saldoContributivoPctPib);
  const filasBase = m4.filas.filter((f) => f[iEscenario] === ESCENARIO_BASE_M4);
  const ultima = filasBase.reduce<(string | number)[] | undefined>(
    (acc, f) => (acc === undefined || Number(f[iAnio]) > Number(acc[iAnio]) ? f : acc),
    undefined,
  );
  const saldoObservado = observada.valores[COLUMNAS_M4.saldoContributivoPctPib];
  if (ultima === undefined || saldoObservado === undefined) {
    throw new Error('Faltan filas del escenario base de M4 o el saldo observado');
  }
  const datoM4 = Dato.parse({
    value: filasBase.length,
    unit: 'filas de la tabla',
    period: String(observada.anio),
    source: m4.source,
    fetchedAt: m4.fetchedAt,
    confidence: m4.confidence,
    naturaleza: m4.naturaleza,
    notes: `Salida del modelo ${m4.modelo.id.toUpperCase()}, ejecutada el ${m4.origen.ejecutadoEl}; escenario: ${m4.escenario.literal}. Columna «${COLUMNAS_M4.saldoContributivoPctPib}»; el año observado es la fila «filaObservada» del mismo fichero.`,
  });

  // Citas de la Constitución y de la STC 134/1987.
  const constitucion = ArchivoDatos.parse(constitucionJson);
  const cita = (id: string): Cita => {
    const d = (constitucion.data ?? []).find((x) => x.id === id);
    if (d === undefined || typeof d.value !== 'string') {
      throw new Error(`Falta la cita «${id}» en constitucion-pensiones`);
    }
    const { id: _id, ...dato } = d;
    return { texto: d.value, lugar: d.location ?? '', dato: Dato.parse(dato) };
  };

  return {
    brecha: {
      anio: br.anio,
      cobertura: br.cobertura,
      importe: br.brecha,
      pib: br.brechaPib,
      datos: fuentesBrecha,
    },
    reformas: {
      desde: recuento.desde,
      nombreInicio: nombreCorto(inicioRecuento.titulo),
      numero: recuento.normas.length,
      titulos: recuento.normas.map((n) => n.titulo),
      datos: datosReformas,
    },
    cobrado: {
      modelo: j.modelo,
      cohorte: j.cohorte,
      anio: j.anio,
      descuento: j.descuento,
      rango: j.imputable,
      datos: [j.datoM7],
    },
    proyeccion: {
      modelo: m4.modelo.id.toUpperCase(),
      anioObservado: observada.anio,
      saldoObservado: saldoObservado / 100,
      anioFinal: Number(ultima[iAnio]),
      saldoFinal: Number(ultima[iSaldo]) / 100,
      aumento: aumentoDeLaDiferencia(saldoObservado / 100, Number(ultima[iSaldo]) / 100),
      g: base.g,
      ipc: base.ipc,
      datos: [datoM4],
    },
    citas: {
      art41: cita(CITAS.art41),
      art50: cita(CITAS.art50),
      capitulo: cita(CITAS.capitulo),
      art53: cita(CITAS.art53),
      stcCuantia: cita(CITAS.stcCuantia),
      stcCotizacion: cita(CITAS.stcCotizacion),
    },
  };
});
