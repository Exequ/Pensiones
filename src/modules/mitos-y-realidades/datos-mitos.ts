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
import ipcIndiceJson from '../../../data/parametros/ipc-indice-medio-anual.json';
import ipcDiciembreJson from '../../../data/parametros/ipc-variacion-diciembre.json';
import ipcMediaJson from '../../../data/parametros/ipc-variacion-media-anual.json';
import meiReglasJson from '../../../data/parametros/mei-reglas.json';
import minimaJson from '../../../data/parametros/pension-minima-jubilacion.json';
import pncJson from '../../../data/parametros/pnc-importe-anual.json';
import revalorizacionJson from '../../../data/parametros/revalorizacion-general.json';
import regla2011Json from '../../../data/normativa/revalorizacion-2011-regla.json';
import tramos2013Json from '../../../data/normativa/revalorizacion-2013-tramos.json';
import desviacion2018Json from '../../../data/normativa/revalorizacion-2018-compensacion.json';
import consolidadaJson from '../../../data/parametros/revalorizacion-consolidada.json';
import desviacion2021Json from '../../../data/normativa/revalorizacion-2021-compensacion.json';
import reglaJson from '../../../data/parametros/revalorizacion-regla.json';
import esadeJson from '../../../data/sistema/esadeecpol-brecha-contributiva.json';
import trlgssFinanciacionJson from '../../../data/normativa/trlgss-financiacion.json';
import { ArchivoMitos, Dato, type ArchivoDatos } from '../../engine/esquema-datos';
import {
  balanceRevalorizacion,
  conValorEn,
  variantesDePartida,
  diferenciasEntreMedidas,
  filasRevalorizacion,
  mediaPeriodo,
  mesesAAnios,
  proporcion,
  razonAPorcentaje,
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
  cotizacionesFrenteAGasto,
  pesoMeiEnDotaciones,
  ratioNecesaria,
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
import { datosFinanciacion, ULTIMO_EJERCICIO } from '../historico/datos-financiacion';
import { datosHucha } from '../historico/datos-hucha';
import { serieEurostat } from '../otros-sistemas/consultas';
import { cifraSuelta, datosSistemas } from '../otros-sistemas/datos-sistemas';
import { cifra, datosBrecha, type CifraSuelta } from './datos-brecha';
import { FICHEROS_MITOS } from './ficheros';

export type { CifraSuelta };
import {
  AGEING,
  CONCEPTOS_COTIZACION,
  CONCEPTOS_GASTO_BRECHA,
  ESADE,
  TRLGSS_FINANCIACION,
  CONTRASTE_MITOS,
  DESVIACION_2018,
  DESVIACION_2021,
  PARTIDAS_REVALORIZACION,
  TRAMOS_2013,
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
  const b = datosBrecha();
  const {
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
    datosBrecha: datosDeLaBrecha,
    datosReparto,
    datoFila,
    LUGAR_COTIZACIONES,
    LUGAR_GASTOS,
  } = b;
  const fondoUltimo = filasFondo.find((f) => f.anio === ULTIMO_EJERCICIO);
  const datosRestoBrecha: readonly Dato[] = [...b.datosRestoBrecha, hucha.flujos.dato];
  const esade = validarArchivo(esadeJson);
  const trlgssFinanciacion = validarArchivo(trlgssFinanciacionJson);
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

  // 3 (bis). Fases RM2, RM2b y RA5b: afiliados por pensionista necesarios para que las cotizaciones
  // cubran las prestaciones que pagan. Principal: cotizaciones que dan derecho a prestaciones (sin MEI ni
  // cese de actividad) frente a todas las prestaciones contributivas de la Seguridad Social (pensiones,
  // incapacidad temporal y otras, sin cese ni Clases Pasivas). La ratio existente y la necesaria usan la
  // misma media anual de afiliados, así que su cociente es la parte del gasto que cubren las cotizaciones.
  const afiliadosMedios = cotizantes.afiliados.mediaAnualTotal.puntos;
  const pensionistas = cotizantes.pensionistas.puntos;
  const anioRatio = ultimoAnioComun(
    cotizacionesSociales,
    gastoConComplemento,
    afiliadosMedios,
    pensionistas,
  );
  if (anioRatio !== ULTIMO_EJERCICIO) {
    throw new Error('La ratio necesaria exige los datos del último ejercicio de la ejecución');
  }
  const entradaRatio = (cotizacionesAnio: number, gasto: number) =>
    ratioNecesaria({
      anio: anioRatio,
      cotizaciones: cotizacionesAnio,
      gasto,
      afiliadosMedios: valorEn(afiliadosMedios, anioRatio) ?? Number.NaN,
      pensionistas: valorEn(pensionistas, anioRatio) ?? Number.NaN,
    });
  const cotizacionesRatio = valorEn(cotizacionesSociales, anioRatio) ?? Number.NaN;
  const gastoPrestaciones =
    brecha.pensionesSeguridadSocial + brecha.incapacidadTemporal + brecha.restoPrestaciones;
  const necesaria = entradaRatio(brecha.cotizacionesConDerecho, gastoPrestaciones);
  // Variantes: con el complemento a mínimos en el gasto; y, además, con el MEI y el cese de actividad en
  // las cotizaciones y la prestación por cese en el gasto.
  const necesariaConMinimos = entradaRatio(
    brecha.cotizacionesConDerecho,
    gastoPrestaciones + complementoUltimo,
  );
  const necesariaTodas = entradaRatio(
    cotizacionesRatio,
    gastoPrestaciones + complementoUltimo + ceseGasto,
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

  // 11. Revalorización frente al IPC desde la suspensión de 2011 (antes regía la paga por desviación).
  // Se encadena la serie consolidada: el porcentaje que queda en la pensión, con la desviación de 2018 y
  // de 2021 ya incorporada (fase MT2).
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
  const publicada = serieDeDatos(validarArchivo(revalorizacionJson));
  const inicialDe = (anio: string) => {
    const dato = publicada.datos.find((x) => x.period === anio);
    if (dato === undefined) throw new Error(`Falta la revalorización inicial de ${anio}`);
    return dato;
  };
  const archivo2018 = validarArchivo(desviacion2018Json);
  const compensado2018 = cifra(archivo2018, DESVIACION_2018.compensado);
  const archivo2021 = validarArchivo(desviacion2021Json);
  const compensado2021 = cifra(archivo2021, DESVIACION_2021.compensado);
  /** Los dos años en que la subida inicial quedó por debajo del IPC medio y se corrigió después. */
  const desviaciones = {
    primera: {
      anio: Number(compensado2018.periodo),
      inicial: inicialDe(compensado2018.periodo),
      adicional: cifra(archivo2018, DESVIACION_2018.adicional),
      pagoUnico: cifra(archivo2018, DESVIACION_2018.pagoUnico),
      compensado: compensado2018,
    },
    segunda: {
      anio: Number(compensado2021.periodo),
      inicial: inicialDe(compensado2021.periodo),
      ley: cifra(archivo2021, DESVIACION_2021.ley),
      diferencia: cifra(archivo2021, DESVIACION_2021.diferencia),
      compensado: compensado2021,
      consolidacion: cifra(archivo2021, DESVIACION_2021.consolidacion),
    },
  };
  const archivo2013 = validarArchivo(tramos2013Json);
  const incremento2013 = cifra(archivo2013, TRAMOS_2013.incremento);
  const umbral2013 = cifra(archivo2013, TRAMOS_2013.umbral);
  const desde = regla2011.anio;
  const desdeRegla = (s: SerieConFuentes): SerieConFuentes => ({
    puntos: s.puntos.filter((x) => x.anio >= desde),
    datos: s.datos.filter((x) => Number(x.period) >= desde),
  });
  const revalorizacion = desdeRegla(serieDeDatos(validarArchivo(consolidadaJson)));
  const ipcMedia = desdeRegla(serieDeDatos(validarArchivo(ipcMediaJson)));
  const ipcDiciembre = desdeRegla(serieDeDatos(validarArchivo(ipcDiciembreJson)));
  const ipcIndice = serieDeDatos(validarArchivo(ipcIndiceJson));
  const filasIpc: FilaRevalorizacion[] = filasRevalorizacion(
    revalorizacion.puntos,
    ipcMedia.puntos,
    ipcDiciembre.puntos,
    desde,
    extremos(ipcMedia.puntos).ultimo.anio,
  );
  const balance = balanceRevalorizacion(
    revalorizacion.puntos,
    ipcMedia.puntos,
    ipcIndice.puntos,
    desde,
    extremos(ipcMedia.puntos).ultimo.anio,
  );
  /** La diferencia con los precios según el año de partida, para una serie de subidas. */
  const variantes = (puntos: SerieConFuentes['puntos']) =>
    variantesDePartida(
      puntos,
      ipcMedia.puntos,
      ipcIndice.puntos,
      PARTIDAS_REVALORIZACION,
      balance.hasta,
    );
  const revalorizacionBajas = conValorEn(
    revalorizacion.puntos,
    Number(incremento2013.periodo),
    Number(incremento2013.valor),
  );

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
      necesariaConMinimos,
      /** Afiliados por pensionista del mismo año, con la media anual de afiliados. */
      actual: necesaria.existente,
      gastoPrestaciones: {
        total: gastoPrestaciones,
        pensiones: brecha.pensionesSeguridadSocial,
        incapacidadTemporal: brecha.incapacidadTemporal,
        resto: brecha.restoPrestaciones,
        complementoMinimos: complementoUltimo,
        ceseActividad: ceseGasto,
      },
      cotizacionesTotales: cotizacionesRatio,
      cotizacionesConDerecho: brecha.cotizacionesConDerecho,
      cotizacionesExcluidas: { accidentes: atepUltimo, ceseActividad: ceseUltimo, mei: meiUltimo },
      datosNecesaria: [
        financiacion.ejecucion.cotizaciones.dato,
        datoFila(CONCEPTOS_COTIZACION.mei, LUGAR_COTIZACIONES),
        datoFila(CONCEPTOS_COTIZACION.ceseActividad, LUGAR_COTIZACIONES),
        datoFila(CONCEPTOS_COTIZACION.accidentes, LUGAR_COTIZACIONES),
        hucha.gastoEjecucion.dato,
        datoFila(CONCEPTOS_GASTO_BRECHA.incapacidadTemporal, LUGAR_GASTOS),
        datoFila(CONCEPTOS_GASTO_BRECHA.subsidiosYOtras, LUGAR_GASTOS),
        ...CONCEPTOS_GASTO_BRECHA.ceseActividad.map((c) => datoFila(c, LUGAR_GASTOS)),
        hucha.complementoMinimos.dato,
        cifra(trlgssFinanciacion, TRLGSS_FINANCIACION.minimos).dato,
        cotizantes.afiliados.mediaAnualTotal.dato,
        cotizantes.pensionistas.dato,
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
      datosBrecha: datosDeLaBrecha,
      ceseGasto,
      ceseCotizaciones: ceseUltimo,
      reparto,
      restoBrecha,
      datosRestoBrecha,
      disposicionFondoUltimo:
        fondoUltimo === undefined
          ? null
          : { anio: fondoUltimo.anio, valor: fondoUltimo.disposiciones },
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
      balance,
      desviaciones,
      partidas: {
        general: variantes(revalorizacion.puntos),
        /** Pensiones que en 2013 no pasaban del umbral y subieron más. */
        bajas: variantes(revalorizacionBajas),
        incremento: incremento2013,
        umbral: umbral2013,
      },
      indicePrecios: ipcIndice.datos.at(-1),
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
