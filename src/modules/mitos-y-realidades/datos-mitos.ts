/**
 * Datos de la página «Mitos y realidades». Único módulo de la página que importa ficheros de /data
 * (`FICHEROS_MITOS` los lista para el test de procedencia); además reutiliza los cargadores de las
 * páginas «Hucha», «Financiación y déficit», «Cotizantes y pensionistas» y «Otros sistemas».
 * Cada fichero se valida con el esquema de /data al cargarlo. Los cálculos derivados están en
 * `src/engine/mitos.ts` y en las utilidades de series ya existentes.
 */
import ageingJson from '../../../data/demografia/ageing-report-2024-espana.json';
import europopJson from '../../../data/demografia/europop2025-indicadores.json';
import fecundidadJson from '../../../data/demografia/fecundidad-indicadores.json';
import migracionesJson from '../../../data/demografia/migraciones-exterior-anual.json';
import hipotesisJson from '../../../data/demografia/proyecciones-hipotesis.json';
import eurostatJson from '../../../data/internacional/eurostat-espana.json';
import ocdeJson from '../../../data/internacional/ocde-espana.json';
import ocdeEstudioJson from '../../../data/internacional/ocde-estudio-espana-2025-pensiones.json';
import catalogoJson from '../../../data/mitos/afirmaciones-circulantes.json';
import carreraJson from '../../../data/parametros/carrera-jubilacion-65.json';
import edadOrdinariaJson from '../../../data/parametros/edad-ordinaria-jubilacion.json';
import ipcDiciembreJson from '../../../data/parametros/ipc-variacion-diciembre.json';
import ipcMediaJson from '../../../data/parametros/ipc-variacion-media-anual.json';
import meiReglasJson from '../../../data/parametros/mei-reglas.json';
import minimaJson from '../../../data/parametros/pension-minima-jubilacion.json';
import pncJson from '../../../data/parametros/pnc-importe-anual.json';
import revalorizacionJson from '../../../data/parametros/revalorizacion-general.json';
import regla2011Json from '../../../data/normativa/revalorizacion-2011-regla.json';
import reglaJson from '../../../data/parametros/revalorizacion-regla.json';
import clasesPasivasJson from '../../../data/sistema/clases-pasivas-estado.json';
import esadeJson from '../../../data/sistema/esadeecpol-brecha-contributiva.json';
import trlgssFinanciacionJson from '../../../data/normativa/trlgss-financiacion.json';
import { ArchivoMitos, Dato, type ArchivoDatos } from '../../engine/esquema-datos';
import {
  aniosSinDato,
  diferenciasEntreMedidas,
  filasRevalorizacion,
  mediaPeriodo,
  mesesAAnios,
  proporcion,
  razonAPorcentaje,
  tramosDeAnios,
  type DiferenciaEntreMedidas,
  type FilaRevalorizacion,
} from '../../engine/mitos';
import {
  datoDeArchivo,
  diferencia,
  extremos,
  maximo,
  puntosDeDatos,
  suma,
  valorEn,
  type PuntoAnual,
} from '../../engine/series-historicas';
import {
  aniosSinDisposiciones,
  brechaContributiva,
  cotizacionesFrenteAGasto,
  pesoMeiEnDotaciones,
  ratioNecesaria,
  transferenciasFrenteABrecha,
  ultimoAnioComun,
  ultimoAnioConDisposicion,
} from '../../engine/financiacion-calculos';
import { gastoAproximadoPensiones, mesesDeGasto } from '../../engine/sistema-historico';
import { partirPorTramos } from '../../engine/series-empalme';
import { mesesDeFlujo } from '../../engine/transferencias';
import { datosFilasHucha } from '../hucha/fuentes-hucha';
import { hechosPrestamos } from '../hucha/hechos-prestamos';
import { etiquetaTramo } from '../hucha/tramos';
import { cargarSerie, cargarSerieConCita, memorizar, validarArchivo } from '../historico/cargar';
import { datosCotizantes } from '../historico/datos-cotizantes';
import {
  CONCEPTO,
  datosFinanciacion,
  ejecucionDelPresupuesto,
  ULTIMO_EJERCICIO,
} from '../historico/datos-financiacion';
import { datosHucha } from '../historico/datos-hucha';
import { serieEurostat } from '../otros-sistemas/consultas';
import { cifraSuelta, datosSistemas } from '../otros-sistemas/datos-sistemas';
import { FICHEROS_MITOS } from './ficheros';
import {
  AGEING,
  CLASES_PASIVAS,
  CONCEPTOS_COTIZACION,
  CONCEPTOS_GASTO_BRECHA,
  ESADE,
  TRLGSS_FINANCIACION,
  CONTRASTE_MITOS,
  COCIENTES_ALTAS,
  COCIENTES_EN_VIGOR,
  DA2,
  DEMOGRAFIA,
  EUROSTAT,
  IMPROPIOS,
  OCDE,
  OCDE_ESTUDIO,
  PENSIONES_MINIMAS,
  PRESTAMOS,
  REGLA_REVALORIZACION,
  REPOSICION,
  SUPUESTOS_REPOSICION,
} from './ids-datos';

export { FICHEROS_MITOS };

/** Catálogo de afirmaciones validado con el esquema de /data. */
/** Dato (con su cita) de una serie del Ageing Report 2024, para las definiciones del módulo. */
export const datoAgeing = (id: string) => cargarSerie(validarArchivo(ageingJson), id).dato;

export const catalogo = memorizar(() => ArchivoMitos.parse(catalogoJson));

/** Serie con su `Dato` de fuente, o varias fuentes cuando cada año procede de una norma distinta. */
export interface SerieConFuentes {
  readonly puntos: readonly PuntoAnual[];
  readonly datos: readonly Dato[];
}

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

function cifra(archivo: ArchivoDatos, id: string): CifraSuelta {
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

/** Serie anual construida con los datos sueltos de un fichero (un dato por año). */
function serieDeDatos(archivo: ArchivoDatos, filtro?: (id: string) => boolean): SerieConFuentes {
  const elegidos = (archivo.data ?? []).filter((d) => filtro === undefined || filtro(d.id));
  const puntos = puntosDeDatos({ ...archivo, data: elegidos });
  return { puntos, datos: elegidos.map((d) => datoDeArchivo(archivo, d.id)) };
}

/** Años de una cita de la norma («periodo 2022-2050»): se leen del dato, no se escriben a mano. */
function periodoDeLaCita(cita: string): { desde: number; hasta: number } {
  const m = /periodo (\d{4})-(\d{4})/.exec(cita);
  if (!m?.[1] || !m[2]) throw new Error('La cita de la DA 2.ª no indica el periodo de comparación');
  return { desde: Number(m[1]), hasta: Number(m[2]) };
}

/** Último dato suelto de un fichero por año (el de mayor periodo). */
function ultimaCifra(archivo: ArchivoDatos): CifraSuelta {
  const ultimo = [...(archivo.data ?? [])].sort((a, b) => a.period.localeCompare(b.period)).at(-1);
  if (!ultimo) throw new Error(`«${archivo.id}» no tiene datos`);
  return cifra(archivo, ultimo.id);
}

export const datosMitos = memorizar(() => {
  const hucha = datosHucha();
  const financiacion = datosFinanciacion();
  const cotizantes = datosCotizantes();
  const sistemas = datosSistemas();

  const ageing = validarArchivo(ageingJson);
  const europop = validarArchivo(europopJson);
  const fecundidad = validarArchivo(fecundidadJson);
  const migraciones = validarArchivo(migracionesJson);
  const hipotesis = validarArchivo(hipotesisJson);
  const eurostat = validarArchivo(eurostatJson);
  const ocde = validarArchivo(ocdeJson);
  const ocdeEstudio = validarArchivo(ocdeEstudioJson);
  const carrera = validarArchivo(carreraJson);
  const edadOrdinaria = validarArchivo(edadOrdinariaJson);
  const meiReglas = validarArchivo(meiReglasJson);

  // 1. Hucha: valor, disposiciones y meses de gasto (las mismas referencias que la página «Hucha»).
  const valorFondo = hucha.valor;
  const disposiciones: PuntoAnual[] = hucha.flujos.filas.flatMap((f) =>
    f.disposiciones === null ? [] : [{ anio: f.anio, valor: f.disposiciones }],
  );
  const claves = ['jubilacion', 'viudedad', 'incapacidad', 'orfandad', 'favor-familiares'] as const;
  const puntosPorClase = (r: typeof hucha.numeroPorClase) =>
    Object.fromEntries(claves.map((c) => [c, r[c].puntos])) as Record<
      (typeof claves)[number],
      readonly PuntoAnual[]
    >;
  const gastoConComplemento = suma(hucha.gastoEjecucion.puntos, hucha.complementoMinimos.puntos);
  const gastoCatorcePagas = gastoAproximadoPensiones(
    puntosPorClase(hucha.numeroPorClase),
    puntosPorClase(hucha.pensionMediaPorClase),
  );
  const mesesLiquidacion = mesesDeGasto(valorFondo.puntos, hucha.liquidacion.gastoPensiones.puntos);
  const mesesEjecucion = mesesDeGasto(valorFondo.puntos, gastoConComplemento);
  const mesesCatorcePagas = mesesDeGasto(valorFondo.puntos, gastoCatorcePagas);

  // 1 (bis). Fondo en meses de las transferencias del Estado: la medida principal de «La hucha»
  // (R8), con las mismas series y el mismo empalme; no se recalcula ninguna serie.
  const empalmeTransferencias = hucha.transferenciasAnuales;
  const mesesTransferenciasAnio = mesesDeFlujo(valorFondo.puntos, empalmeTransferencias.puntos, 12);
  const tramosMeses = partirPorTramos(mesesTransferenciasAnio, empalmeTransferencias);
  const tramoLiquidacion = tramosMeses.get('liquidacion') ?? [];
  const tramoEjecucion = tramosMeses.get('ejecucion') ?? [];
  const filasFuenteHucha = datosFilasHucha();

  // 1 (ter). Fase RM2: peso del MEI en las dotaciones, años sin disposiciones del Fondo y
  // transferencias del Estado del último año (anuales y por trimestre).
  const filasFondo = hucha.flujos.filas;
  const pesoMei = pesoMeiEnDotaciones(filasFondo);
  const ultimaDisposicion = ultimoAnioConDisposicion(filasFondo);
  const ultimoAnioFondo = Math.max(...filasFondo.map((f) => f.anio));
  const transferenciasAnuales = financiacion.presupuesto.transferenciasEstado;
  const ultimaTransferencia = extremos(transferenciasAnuales.puntos).ultimo;
  const trimestresUltimo = hucha.transferencias.flujosTrimestrales.filter(
    (p) => p.anio === ultimaTransferencia.anio,
  );

  // 5 (bis). Fase RM2: cotizaciones sociales frente al gasto en pensiones contributivas (con el
  // complemento a mínimos), año a año, y su diferencia sobre el PIB.
  const cotizacionesSociales = financiacion.ejecucion.cotizaciones.puntos;
  const pib = hucha.pib.puntos;
  const aniosCotGasto = cotizacionesSociales
    .map((p) => p.anio)
    .filter((a) => valorEn(gastoConComplemento, a) !== undefined);
  const cotGastoSerie = aniosCotGasto.map((a) =>
    cotizacionesFrenteAGasto(cotizacionesSociales, gastoConComplemento, pib, a),
  );
  const cotGasto = cotGastoSerie.at(-1);
  if (cotGasto === undefined) throw new Error('Faltan cotizaciones o gasto en pensiones');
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
  const esade = validarArchivo(esadeJson);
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
  const pibBrecha = valorEn(pib, ULTIMO_EJERCICIO);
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
  const transferenciasBrecha = valorEn(transferenciasAnuales.puntos, ULTIMO_EJERCICIO);
  if (transferenciasBrecha === undefined) throw new Error('Faltan las transferencias del Estado');
  const reparto = transferenciasFrenteABrecha(
    transferenciasBrecha,
    noContributivo,
    brecha.brechaSeguridadSocial,
  );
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
    hucha.pib.dato,
  ];
  const datosReparto: readonly Dato[] = [
    transferenciasAnuales.dato,
    datoFila(CONCEPTOS_GASTO_BRECHA.totalNoContributivo, LUGAR_NO_CONTRIBUTIVO),
    datoFila(CONCEPTOS_GASTO_BRECHA.pensionesNoContributivasYMinimos, LUGAR_NO_CONTRIBUTIVO),
    datoFila(CONCEPTO.complementoMinimos, LUGAR_NO_CONTRIBUTIVO),
    cifra(trlgssFinanciacion, TRLGSS_FINANCIACION.noContributiva).dato,
    cifra(trlgssFinanciacion, TRLGSS_FINANCIACION.minimos).dato,
  ];
  const esadeCifras = {
    brechaMillones: cifra(esade, ESADE.brechaMillones),
    brechaPib: cifra(esade, ESADE.brechaPib),
    iss: cifra(esade, ESADE.iss),
    complementosGenero: cifra(esade, ESADE.complementosGenero),
    cotizacionesClasesPasivasPib: cifra(esade, ESADE.cotizacionesClasesPasivasPib),
    itOtrasGestionPib: cifra(esade, ESADE.itOtrasGestionPib),
    otrosIngresosPib: cifra(esade, ESADE.otrosIngresosPib),
  };
  const datosEsade: readonly Dato[] = Object.values(esadeCifras).map((c) => c.dato);

  // 3 (bis). Fase RM2 y RM2b: afiliados por pensionista necesarios para que las cotizaciones cubran
  // el gasto en pensiones contributivas. Principal (RM2b): cotizaciones que dan derecho a prestaciones
  // (sin MEI ni cese de actividad) frente a las pensiones contributivas sin complemento a mínimos.
  const afiliadosMedios = cotizantes.afiliados.mediaAnualTotal.puntos;
  const pensionistas = cotizantes.pensionistas.puntos;
  const anioRatio = ultimoAnioComun(
    cotizacionesSociales,
    gastoConComplemento,
    afiliadosMedios,
    pensionistas,
    cotizantes.relacion.porPensionistaDiciembre.puntos,
  );
  if (anioRatio !== ULTIMO_EJERCICIO) {
    throw new Error('La ratio necesaria exige los datos del último ejercicio de la ejecución');
  }
  const entradaRatio = (cotizacionesAnio: number, gastoAnio: readonly PuntoAnual[]) =>
    ratioNecesaria({
      anio: anioRatio,
      cotizaciones: cotizacionesAnio,
      gasto: valorEn(gastoAnio, anioRatio) ?? Number.NaN,
      afiliadosMedios: valorEn(afiliadosMedios, anioRatio) ?? Number.NaN,
      pensionistas: valorEn(pensionistas, anioRatio) ?? Number.NaN,
    });
  const cotizacionesRatio = valorEn(cotizacionesSociales, anioRatio) ?? Number.NaN;
  const necesaria = entradaRatio(brecha.cotizacionesConDerecho, hucha.gastoEjecucion.puntos);
  const necesariaTodas = entradaRatio(cotizacionesRatio, gastoConComplemento);
  const necesariaRegimenes = entradaRatio(
    cotizacionesRatio - atepUltimo - ceseUltimo - meiUltimo,
    gastoConComplemento,
  );

  // 2. Financiación: cotizaciones y transferencias sobre los ingresos no financieros.
  const derechos = financiacion.presupuesto.derechosNoFinancieros.puntos;
  const cotizaciones = financiacion.ejecucion.cotizaciones.puntos;
  const transferencias = financiacion.presupuesto.transferenciasEstado.puntos;
  const prevision = (id: string) => {
    const p = financiacion.previsiones.find((x) => x.id === id);
    if (!p) throw new Error(`Falta la previsión «${id}»`);
    return p;
  };

  // 5. Saldo: tres medidas y diferencias.
  const desdeSaldo = financiacion.presupuesto.saldoNoFinanciero.puntos[0]?.anio ?? 0;
  const recortarDesde = (puntos: readonly PuntoAnual[]) =>
    puntos.filter((p) => p.anio >= desdeSaldo);
  const medidasSaldo = [
    {
      etiqueta: 'presupuestario no financiero',
      puntos: financiacion.presupuesto.saldoNoFinanciero.puntos,
    },
    { etiqueta: 'presupuestario total', puntos: financiacion.presupuesto.saldoTotal.puntos },
    { etiqueta: 'SEC', puntos: recortarDesde(financiacion.saldoSec.millones.puntos) },
  ];
  const diferenciasSaldo: DiferenciaEntreMedidas[] = diferenciasEntreMedidas(medidasSaldo);

  // 6. Edad: legal (meses → años), altas, salida efectiva de la OCDE.
  const edadLegalMeses = serieDeDatos(edadOrdinaria);
  const ocdeSalidaHombres = cargarSerieConCita(ocde, OCDE.edadSalidaHombres);
  const ocdeSalidaMujeres = cargarSerieConCita(ocde, OCDE.edadSalidaMujeres);

  // 7. Sostenibilidad: gasto del Ageing Report, balance, OCDE y criterio de la DA 2.ª.
  const gastoAgeing = cargarSerie(ageing, AGEING.gastoPensiones);
  const tope = cifra(meiReglas, DA2.tope);
  const periodoCriterio = periodoDeLaCita(tope.cita);

  // 11. Revalorización: huecos calculados, no escritos.
  const revalorizacion = serieDeDatos(validarArchivo(revalorizacionJson));
  const ipcMedia = serieDeDatos(validarArchivo(ipcMediaJson));
  const ipcDiciembre = serieDeDatos(validarArchivo(ipcDiciembreJson));
  const primerAnioRevalorizacion = revalorizacion.puntos[0]?.anio ?? 0;
  const ultimoAnioIpc = Math.max(
    ipcMedia.puntos.at(-1)?.anio ?? 0,
    ipcDiciembre.puntos.at(-1)?.anio ?? 0,
  );
  const ultimoAnioRevalorizacion = revalorizacion.puntos.at(-1)?.anio ?? 0;
  const filasIpc: FilaRevalorizacion[] = filasRevalorizacion(
    revalorizacion.puntos,
    ipcMedia.puntos,
    ipcDiciembre.puntos,
    primerAnioRevalorizacion,
    Math.max(ultimoAnioIpc, ultimoAnioRevalorizacion),
  );
  const regla = validarArchivo(reglaJson);
  const regla2011Archivo = validarArchivo(regla2011Json);
  const excluidas2011 = cifra(regla2011Archivo, 'porcentaje-excluidas-2011');
  const regla2011 = {
    anio: Number(excluidas2011.periodo),
    suspension: cifra(regla2011Archivo, 'suspension-contributivas-2011'),
    actualizacion: cifra(regla2011Archivo, 'suspension-actualizacion-ipc-2011'),
    excluidas: excluidas2011,
    aCuenta: cifra(regla2011Archivo, 'a-cuenta-del-ipc-2011'),
    resto: cifra(regla2011Archivo, 'resto-mantienen-cuantia-2011'),
    pagoUnico: cifra(regla2011Archivo, 'pago-unico-referencia-2010'),
  };

  // 8. Pensión mínima y PNC (euros al año).
  const minimaJubilacion = serieDeDatos(validarArchivo(minimaJson), (id) =>
    id.endsWith(PENSIONES_MINIMAS.sufijoJubilacion),
  );
  const pnc = serieDeDatos(validarArchivo(pncJson));

  // 10. Gasto: Eurostat (España y Unión Europea), OCDE y propio.
  const filtroGasto = { indicador: EUROSTAT.gastoVejezSupervivencia, unidad: EUROSTAT.unidadPib };
  const eurostatPais = (pais: string): readonly PuntoAnual[] =>
    serieEurostat(sistemas.eurostat.observaciones, filtroGasto, pais).map((p) => ({
      anio: p.anio,
      valor: p.valor,
    }));

  /** Serie de la tabla de Eurostat con el `Dato` del último año que publica. */
  const conDato = (puntos: readonly PuntoAnual[]) => ({
    puntos,
    dato: sistemas.eurostat.dato(String(extremos(puntos).ultimo.anio)),
  });
  const contrasteSerie = (id: string) => sistemas.contraste.serie(id);

  return {
    hucha: {
      valor: valorFondo,
      maximo: maximo(valorFondo.puntos),
      ultimo: extremos(valorFondo.puntos).ultimo,
      disposiciones: { puntos: disposiciones, dato: hucha.flujos.dato },
      mesesLiquidacion,
      mesesEjecucion,
      mesesCatorcePagas,
      mesesTransferencias: {
        liquidacion: tramoLiquidacion,
        ejecucion: tramoEjecucion,
        etiquetaLiquidacion:
          tramoLiquidacion.length === 0 ? '' : etiquetaTramo('Liquidación', tramoLiquidacion),
        etiquetaEjecucion:
          tramoEjecucion.length === 0 ? '' : etiquetaTramo('Ejecución', tramoEjecucion),
        ultimo: mesesTransferenciasAnio.at(-1),
        datos: [
          valorFondo.dato,
          filasFuenteHucha.transferenciasLiquidacion,
          filasFuenteHucha.transferenciasEjecucion,
        ] as readonly Dato[],
      },
      pesoMei,
      datoDotaciones: hucha.flujos.dato,
      destinoMei: hucha.destinoMei,
      ultimaDisposicion,
      aniosSinDisposiciones:
        ultimaDisposicion === null
          ? []
          : aniosSinDisposiciones(filasFondo, ultimaDisposicion + 1, ultimoAnioFondo),
      transferencias: {
        ultimo: ultimaTransferencia,
        trimestres: trimestresUltimo,
        datos: [transferenciasAnuales.dato, hucha.transferencias.datoTrimestral] as readonly Dato[],
      },
      prestamos: hechosPrestamos(),
      datosMeses: [
        valorFondo.dato,
        hucha.liquidacion.gastoPensiones.dato,
        hucha.gastoEjecucion.dato,
        hucha.complementoMinimos.dato,
        hucha.numeroPorClase.jubilacion.dato,
        hucha.pensionMediaPorClase.jubilacion.dato,
      ] as readonly Dato[],
    },
    ocdeEstudio: {
      brecha: cifra(ocdeEstudio, OCDE_ESTUDIO.brecha),
      cobertura: cifra(ocdeEstudio, OCDE_ESTUDIO.cobertura),
      transferenciasAntes: cifra(ocdeEstudio, OCDE_ESTUDIO.transferenciasAntes),
      transferenciasDespues: cifra(ocdeEstudio, OCDE_ESTUDIO.transferenciasDespues),
      figura: cifra(ocdeEstudio, OCDE_ESTUDIO.figura),
      advertencia: cifra(ocdeEstudio, OCDE_ESTUDIO.advertencia),
    },
    impuestos: {
      deuda: hucha.deuda.finAno,
      cotizaciones: { puntos: cotizaciones, dato: financiacion.ejecucion.cotizaciones.dato },
      transferencias: financiacion.presupuesto.transferenciasEstado,
      derechos: financiacion.presupuesto.derechosNoFinancieros,
      proporcionCotizaciones: proporcion(cotizaciones, derechos),
      proporcionTransferencias: proporcion(transferencias, derechos),
      transferenciaPrevistaPge: prevision(IMPROPIOS.transferenciaPrevista),
      prestamoMaximo: hucha.prestamosLeyes[PRESTAMOS.importeMaximo2021],
    },
    cotizantes: {
      porPensionistaDiciembre: cotizantes.relacion.porPensionistaDiciembre,
      porPensionMediaAnual: cotizantes.relacion.porPensionMediaAnual,
      porPensionUltimoDia: cotizantes.relacion.porPensionUltimoDia,
      afiliadosMediaAnual: cotizantes.afiliados.mediaAnualTotal,
      apoyoAgeing: cargarSerie(ageing, AGEING.apoyo),
      necesaria,
      necesariaTodas,
      necesariaRegimenes,
      actual: valorEn(cotizantes.relacion.porPensionistaDiciembre.puntos, anioRatio) ?? Number.NaN,
      cotizacionesTotales: cotizacionesRatio,
      cotizacionesConDerecho: brecha.cotizacionesConDerecho,
      cotizacionesExcluidas: { accidentes: atepUltimo, ceseActividad: ceseUltimo, mei: meiUltimo },
      datosNecesaria: [
        financiacion.ejecucion.cotizaciones.dato,
        datoFila(CONCEPTOS_COTIZACION.mei, LUGAR_COTIZACIONES),
        datoFila(CONCEPTOS_COTIZACION.ceseActividad, LUGAR_COTIZACIONES),
        datoFila(CONCEPTOS_COTIZACION.accidentes, LUGAR_COTIZACIONES),
        hucha.gastoEjecucion.dato,
        hucha.complementoMinimos.dato,
        cifra(trlgssFinanciacion, TRLGSS_FINANCIACION.minimos).dato,
        cotizantes.afiliados.mediaAnualTotal.dato,
        cotizantes.pensionistas.dato,
        cotizantes.relacion.porPensionistaDiciembre.dato,
      ] as readonly Dato[],
      dependenciaAgeing: cargarSerie(ageing, AGEING.dependenciaMayores),
    },
    saldo: {
      noFinanciero: financiacion.presupuesto.saldoNoFinanciero,
      total: financiacion.presupuesto.saldoTotal,
      sec: financiacion.saldoSec.millones,
      secPib: financiacion.saldoSec.porcentajePib,
      medidas: medidasSaldo,
      diferencias: diferenciasSaldo,
      definiciones: financiacion.definiciones,
      deficitEstimado2023: prevision(IMPROPIOS.deficitEstimado),
      cotGasto,
      cotGastoSerie,
      meiUltimo: { anio: ULTIMO_EJERCICIO, valor: meiUltimo },
      transferencias: transferenciasAnuales,
      brecha,
      datosBrecha,
      ceseGasto,
      ceseCotizaciones: ceseUltimo,
      reparto,
      noContributivo: {
        total: noContributivo,
        complementoMinimos: complementoUltimo,
        pensionesNoContributivas,
        resto: noContributivo - complementoUltimo - pensionesNoContributivas,
      },
      datosReparto,
      esade: { ...esadeCifras, fuentes: datosEsade },
      datosCotGasto: [
        financiacion.ejecucion.cotizaciones.dato,
        hucha.gastoEjecucion.dato,
        hucha.complementoMinimos.dato,
        hucha.pib.dato,
        transferenciasAnuales.dato,
      ] as readonly Dato[],
    },
    edad: {
      legal: {
        puntos: mesesAAnios(edadLegalMeses.puntos),
        datos: edadLegalMeses.datos,
        mesesUltimo: edadLegalMeses.puntos.at(-1),
      },
      altas: cotizantes.edadMediaAltas,
      salidaHombres: ocdeSalidaHombres,
      salidaMujeres: ocdeSalidaMujeres,
      edadActualOcde: cifra(ocde, OCDE.edadActualHombres),
      carrera65: ultimaCifra(carrera),
      carreraCompleta: cifraSuelta(CONTRASTE_MITOS.mesesCarreraCompleta),
    },
    sostenibilidad: {
      gastoAgeing,
      balanceAgeing: cargarSerie(ageing, AGEING.balance),
      gastoOcde: cargarSerie(ocde, OCDE.gastoProyectado),
      tope,
      impacto: cifra(meiReglas, DA2.impacto),
      fraccion: cifra(meiReglas, DA2.fraccion),
      periodoCriterio,
      mediaAgeing: mediaPeriodo(gastoAgeing.puntos, periodoCriterio.desde, periodoCriterio.hasta),
    },
    pobreza: {
      arope: cargarSerie(eurostat, EUROSTAT.pobrezaMayores),
      oaip: cargarSerieConCita(ocde, OCDE.pobrezaMayores),
      oaipHombres: cargarSerieConCita(ocde, OCDE.pobrezaMayoresHombres),
      oaipMujeres: cargarSerieConCita(ocde, OCDE.pobrezaMayoresMujeres),
      minimaJubilacion,
      pnc,
    },
    reposicion: {
      bruta: REPOSICION.bruta.map((r) => ({ nivel: r.nivel, ...cifra(ocde, r.id) })),
      neta: REPOSICION.neta.map((r) => ({ nivel: r.nivel, ...cifra(ocde, r.id) })),
      supuestos: SUPUESTOS_REPOSICION.map((id) => sistemas.supuesto(id)),
      enVigor: COCIENTES_EN_VIGOR.map((id) => {
        const s = contrasteSerie(id);
        return { id, titulo: s.serie.title, puntos: razonAPorcentaje(s.puntos), dato: s.dato };
      }),
      altas: COCIENTES_ALTAS.map((id) => {
        const s = contrasteSerie(id);
        return { id, titulo: s.serie.title, puntos: razonAPorcentaje(s.puntos), dato: s.dato };
      }),
    },
    gasto: {
      espana: conDato(eurostatPais(EUROSTAT.paisEspana)),
      union: conDato(eurostatPais(EUROSTAT.paisUnion)),
      ocde: cargarSerie(ocde, OCDE.gastoPublico),
      contributivas: contrasteSerie(CONTRASTE_MITOS.gastoContributivas),
      eurostatEspana: cargarSerie(eurostat, 'gasto-old-srv-no-aplica-no-aplica-pc-gdp'),
    },
    ipc: {
      revalorizacion,
      ipcMedia,
      ipcDiciembre,
      filas: filasIpc,
      aniosSinRevalorizacion: tramosDeAnios(
        aniosSinDato(revalorizacion.puntos, primerAnioRevalorizacion, ultimoAnioRevalorizacion),
      ),
      diferenciaMedia: diferencia(revalorizacion.puntos, ipcMedia.puntos),
      diferenciaDiciembre: diferencia(revalorizacion.puntos, ipcDiciembre.puntos),
      regla2011,
      ultimoMes: cifra(regla, REGLA_REVALORIZACION.ultimoMes),
      meses: cifra(regla, REGLA_REVALORIZACION.meses),
      suelo: cifra(regla, REGLA_REVALORIZACION.suelo),
    },
    natalidad: {
      icfObservado: cargarSerie(fecundidad, DEMOGRAFIA.icfObservado),
      icfProyectado: cargarSerie(hipotesis, DEMOGRAFIA.icfProyectado),
      dependenciaIne: cargarSerie(hipotesis, DEMOGRAFIA.dependenciaIne),
      dependenciaEuropop: cargarSerie(europop, DEMOGRAFIA.dependenciaEuropop),
      dependenciaAgeing: cargarSerie(ageing, AGEING.dependenciaMayores),
      dependenciaEconomicaAgeing: cargarSerie(ageing, AGEING.dependenciaEconomicaMayores),
      saldoMigratorio: cargarSerie(migraciones, DEMOGRAFIA.saldoMigratorio),
    },
  };
});

export type DatosMitos = ReturnType<typeof datosMitos>;
