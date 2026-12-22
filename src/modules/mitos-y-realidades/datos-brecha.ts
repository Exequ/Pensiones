/**
 * Brecha contributiva del último ejercicio (fase RM2b) y cómo se cubre (fase RM): gasto contributivo
 * frente a las cotizaciones que dan derecho a prestaciones, transferencias del Estado frente al gasto no
 * contributivo y la identidad contable que cierra el resto. Lo usan la tarjeta del déficit de «Mitos y
 * realidades» y el bloque «Lo esencial» de la portada; está aparte de `datos-mitos.ts` para que la
 * portada no cargue todos los ficheros de «Mitos». Los cálculos están en
 * `src/engine/financiacion-calculos.ts`.
 */
import clasesPasivasJson from '../../../data/sistema/clases-pasivas-estado.json';
import trlgssFinanciacionJson from '../../../data/normativa/trlgss-financiacion.json';
import { Dato, type ArchivoDatos } from '../../engine/esquema-datos';
import {
  brechaContributiva,
  coberturaRestoBrecha,
  transferenciasFrenteABrecha,
} from '../../engine/financiacion-calculos';
import { datoDeArchivo, valorEn } from '../../engine/series-historicas';
import { memorizar, validarArchivo } from '../historico/cargar';
import {
  CONCEPTO,
  datosFinanciacion,
  ejecucionDelPresupuesto,
  ULTIMO_EJERCICIO,
} from '../historico/datos-financiacion';
import {
  CLASES_PASIVAS,
  CONCEPTOS_COTIZACION,
  CONCEPTOS_GASTO_BRECHA,
  CONCEPTOS_RESTO_BRECHA,
  TRLGSS_FINANCIACION,
} from './ids-datos';

/** Dato suelto (`data`) de un fichero, con su valor, unidad y `Dato` de fuente. */
export interface CifraSuelta {
  readonly id: string;
  readonly valor: number | string;
  readonly unidad: string;
  readonly periodo: string;
  readonly notas: string;
  readonly cita: string;
  /** Artículo o apartado de la norma (campo `location` del dato). */
  readonly ubicacion: string;
  readonly dato: Dato;
}

export function cifra(archivo: ArchivoDatos, id: string): CifraSuelta {
  const d = archivo.data?.find((x) => x.id === id);
  if (!d) throw new Error(`Falta el dato «${id}» en «${archivo.id}»`);
  return {
    id,
    valor: d.value,
    unidad: d.unit,
    periodo: d.period,
    notas: d.notes ?? '',
    cita: d.quote ?? '',
    ubicacion: d.location ?? '',
    dato: datoDeArchivo(archivo, id),
  };
}

export const datosBrecha = memorizar(() => {
  const financiacion = datosFinanciacion();
  const { filas: filasEjecucion, dato: datoEjecucion } = ejecucionDelPresupuesto();
  /** Importe a fin de año de una fila (o la suma de varias) de la ejecución del último ejercicio. */
  const importe = (tabla: string, concepto: string | readonly string[]): number => {
    const rotulos = typeof concepto === 'string' ? [concepto] : concepto;
    const filas = filasEjecucion.filter(
      (f) =>
        f.periodo === `${String(ULTIMO_EJERCICIO)}-T4` &&
        f.tabla === tabla &&
        f.columna === 'principal' &&
        rotulos.includes(f.concepto),
    );
    if (filas.length === 0) throw new Error(`Falta «${rotulos.join('», «')}» en la ejecución`);
    return filas.reduce((a, f) => a + (f.reconocido ?? 0), 0);
  };
  /** `Dato` de una fila de la ejecución: la fuente de la tabla con el rótulo como cita. */
  const datoFila = (concepto: string, location: string): Dato =>
    Dato.parse({ ...datoEjecucion, quote: concepto, location });
  const conceptoUltimo = (concepto: string): number => importe('ingresos-cap1-cap4', concepto);
  const meiUltimo = conceptoUltimo(CONCEPTOS_COTIZACION.mei);
  const atepUltimo = conceptoUltimo(CONCEPTOS_COTIZACION.accidentes);
  const ceseUltimo = conceptoUltimo(CONCEPTOS_COTIZACION.ceseActividad);

  // 5 (ter). Fase RM2b: brecha contributiva con el perímetro de EsadeEcPol (cálculo de la web).
  const clasesPasivas = validarArchivo(clasesPasivasJson);
  const trlgssFinanciacion = validarArchivo(trlgssFinanciacionJson);
  const cpPensiones = cifra(clasesPasivas, CLASES_PASIVAS.pensiones);
  const cpCuota = cifra(clasesPasivas, CLASES_PASIVAS.cuota);
  if (
    Number(cpPensiones.periodo) !== ULTIMO_EJERCICIO ||
    Number(cpCuota.periodo) !== ULTIMO_EJERCICIO
  ) {
    throw new Error('Los datos de Clases Pasivas no son del último ejercicio de la ejecución');
  }
  const numero = (c: CifraSuelta): number => {
    if (typeof c.valor !== 'number') throw new Error(`«${c.id}» no es numérico`);
    return c.valor;
  };
  const pibBrecha = valorEn(financiacion.pib.puntos, ULTIMO_EJERCICIO);
  if (pibBrecha === undefined) throw new Error('Falta el PIB del último ejercicio');
  const ceseGasto = importe('gastos-cap4', CONCEPTOS_GASTO_BRECHA.ceseActividad);
  const brecha = brechaContributiva({
    anio: ULTIMO_EJERCICIO,
    cotizacionesSeguridadSocial: importe('ingresos', CONCEPTO.cotizaciones),
    mei: meiUltimo,
    ceseActividadCotizaciones: ceseUltimo,
    cuotaDerechosPasivos: numero(cpCuota),
    pensionesSeguridadSocial: importe('gastos-cap4', CONCEPTO.sumaPensiones),
    pensionesClasesPasivas: numero(cpPensiones),
    incapacidadTemporal: importe('gastos-cap4', CONCEPTOS_GASTO_BRECHA.incapacidadTemporal),
    subsidiosYOtras: importe('gastos-cap4', CONCEPTOS_GASTO_BRECHA.subsidiosYOtras),
    ceseActividadGasto: ceseGasto,
    pib: pibBrecha,
  });
  const complementoUltimo = importe('gastos-cap4-no-contributivas', CONCEPTO.complementoMinimos);
  const noContributivo = importe(
    'gastos-cap4-no-contributivas',
    CONCEPTOS_GASTO_BRECHA.totalNoContributivo,
  );
  const pensionesNoContributivas =
    importe(
      'gastos-cap4-no-contributivas',
      CONCEPTOS_GASTO_BRECHA.pensionesNoContributivasYMinimos,
    ) - complementoUltimo;
  const transferenciasBrecha = valorEn(
    financiacion.presupuesto.transferenciasEstado.puntos,
    ULTIMO_EJERCICIO,
  );
  if (transferenciasBrecha === undefined) throw new Error('Faltan las transferencias del Estado');
  const reparto = transferenciasFrenteABrecha(
    transferenciasBrecha,
    noContributivo,
    brecha.brechaSeguridadSocial,
  );
  // 5 (quater). Fase RM: cómo se cubre la parte de la brecha de la Seguridad Social que no cubren las
  // transferencias del Estado tras el gasto no contributivo (identidad contable de la ejecución).
  const R = CONCEPTOS_RESTO_BRECHA;
  const restoBrecha = coberturaRestoBrecha({
    restoSinCubrir: reparto.brechaTrasTransferencias,
    pasivosFinancieros: importe('ingresos', R.pasivosFinancieros),
    otrosIngresosPropios: importe('ingresos', R.otrosIngresosPropios),
    otrasTransferenciasRecibidas:
      importe('ingresos', R.transferenciasCorrientes) -
      importe('ingresos-cap1-cap4', R.transferenciasEstado),
    otrasTransferenciasPagadas: importe('gastos-cap4', R.otrasTransferenciasPagadas),
    mei: meiUltimo,
    activosFinancierosGasto: importe('gastos', R.activosFinancieros),
    ceseActividadCotizaciones: ceseUltimo,
    ceseActividadGasto: ceseGasto,
    gastosGestion: importe('gastos', R.gastosGestion),
    saldoTotal: importe('ingresos', R.totalIngresos) - importe('gastos', R.totalGastos),
  });
  const LUGAR_INGRESOS = 'Ejecución de ingresos, clasificación económica';
  const LUGAR_GASTOS_ECONOMICA = 'Ejecución de gastos, clasificación económica';
  const datosRestoBrecha: readonly Dato[] = [
    datoFila(R.pasivosFinancieros, LUGAR_INGRESOS),
    ...R.otrosIngresosPropios.map((c) => datoFila(c, LUGAR_INGRESOS)),
    datoFila(R.transferenciasCorrientes, LUGAR_INGRESOS),
    datoFila(
      R.otrasTransferenciasPagadas,
      'Ejecución de gastos, detalle del capítulo de transferencias corrientes',
    ),
    datoFila(R.activosFinancieros, LUGAR_GASTOS_ECONOMICA),
    ...R.gastosGestion.map((c) => datoFila(c, LUGAR_GASTOS_ECONOMICA)),
    datoFila(R.totalIngresos, LUGAR_INGRESOS),
    datoFila(R.totalGastos, LUGAR_GASTOS_ECONOMICA),
  ];
  const LUGAR_GASTOS = 'Ejecución de gastos, detalle del capítulo de transferencias corrientes';
  const LUGAR_NO_CONTRIBUTIVO = `${LUGAR_GASTOS}, bloque de prestaciones no contributivas`;
  const LUGAR_COTIZACIONES = 'Ejecución de ingresos, detalle de las cotizaciones sociales';
  const datosBrecha: readonly Dato[] = [
    datoFila(CONCEPTO.cotizaciones, 'Ejecución de ingresos, capítulo 1'),
    datoFila(CONCEPTOS_COTIZACION.mei, LUGAR_COTIZACIONES),
    datoFila(CONCEPTOS_COTIZACION.ceseActividad, LUGAR_COTIZACIONES),
    cpCuota.dato,
    datoFila(CONCEPTO.sumaPensiones, LUGAR_GASTOS),
    cpPensiones.dato,
    datoFila(CONCEPTOS_GASTO_BRECHA.incapacidadTemporal, LUGAR_GASTOS),
    datoFila(CONCEPTOS_GASTO_BRECHA.subsidiosYOtras, LUGAR_GASTOS),
    ...CONCEPTOS_GASTO_BRECHA.ceseActividad.map((c) => datoFila(c, LUGAR_GASTOS)),
    financiacion.pib.dato,
  ];
  const datosReparto: readonly Dato[] = [
    financiacion.presupuesto.transferenciasEstado.dato,
    datoFila(CONCEPTOS_GASTO_BRECHA.totalNoContributivo, LUGAR_NO_CONTRIBUTIVO),
    datoFila(CONCEPTOS_GASTO_BRECHA.pensionesNoContributivasYMinimos, LUGAR_NO_CONTRIBUTIVO),
    datoFila(CONCEPTO.complementoMinimos, LUGAR_NO_CONTRIBUTIVO),
    cifra(trlgssFinanciacion, TRLGSS_FINANCIACION.noContributiva).dato,
    cifra(trlgssFinanciacion, TRLGSS_FINANCIACION.minimos).dato,
  ];
  /** `Dato` de cada clase de pensión que paga el sistema (reparto del gasto en pensiones, fase RN). */
  const datosPensiones = {
    seguridadSocial: datoFila(CONCEPTO.sumaPensiones, LUGAR_GASTOS),
    complementoMinimos: datoFila(CONCEPTO.complementoMinimos, LUGAR_NO_CONTRIBUTIVO),
    noContributivasYMinimos: datoFila(
      CONCEPTOS_GASTO_BRECHA.pensionesNoContributivasYMinimos,
      LUGAR_NO_CONTRIBUTIVO,
    ),
    clasesPasivas: cpPensiones.dato,
  };
  return {
    datosPensiones,
    meiUltimo,
    atepUltimo,
    ceseUltimo,
    ceseGasto,
    brecha,
    complementoUltimo,
    noContributivo,
    pensionesNoContributivas,
    reparto,
    restoBrecha,
    datosBrecha,
    datosReparto,
    datosRestoBrecha,
    datoFila,
    LUGAR_COTIZACIONES,
    LUGAR_GASTOS,
  };
});
