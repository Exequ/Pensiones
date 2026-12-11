/**
 * Hechos sobre los préstamos del Estado a la Seguridad Social (fase RM2): condiciones, lo devuelto,
 * los plazos ampliados, la consolidación en las Administraciones Públicas y con qué saldo tendría que
 * devolverlos la Seguridad Social. Lo usan el apartado de préstamos de «La hucha» y el resumen de la
 * tarjeta de «Mitos y realidades». Toda cifra sale de /data; aquí no se escribe ninguna.
 */
import type { Dato } from '../../engine/esquema-datos';
import { estadoDePlazos } from '../../engine/fondo-reserva';
import { prestamosDevueltos, saldoSinTransferencias } from '../../engine/financiacion-calculos';
import { extremos, type PuntoAnual } from '../../engine/series-historicas';
import { memorizar } from '../historico/cargar';
import { datosFinanciacion } from '../historico/datos-financiacion';
import { datosHucha, type DatoCargado } from '../historico/datos-hucha';
import { ID, ID23, ID_CONDICIONES, ID_CONSOLIDACION } from './ids-datos';
import { anioDeId, rangoDeId } from './rango';

/** Datos de un registro cuyo identificador acaba en un sufijo (plazo o interés de cada norma). */
function conSufijo(
  registro: Readonly<Record<string, DatoCargado>>,
  sufijo: string,
): readonly DatoCargado[] {
  return Object.entries(registro)
    .filter(([id]) => id.endsWith(sufijo))
    .map(([, d]) => d);
}

function numero(d: DatoCargado | undefined, id: string): number {
  if (typeof d?.valor !== 'number') throw new Error(`Falta el dato numérico «${id}»`);
  return d.valor;
}

export interface HechosPrestamos {
  /** Año de la última declaración del Tribunal de Cuentas con el anexo de préstamos. */
  readonly anioDeclaracion: number;
  readonly saldoDeclaracion: number;
  readonly antiguos: { readonly importe: number; readonly desde: number; readonly hasta: number };
  readonly recientes: { readonly importe: number; readonly desde: number; readonly hasta: number };
  /** Concedido menos saldo a fin del año de la declaración (millones de euros). */
  readonly devuelto: number;
  /** Préstamos del anexo con año de concesión: importe total y primer y último año. */
  readonly anexoRecientes: {
    readonly importe: number;
    readonly desde: number;
    readonly hasta: number;
  };
  /** Número de préstamos del anexo con año de concesión. */
  readonly numeroRecientes: number;
  /** Último año del plazo máximo del primero de los préstamos recientes. */
  readonly primerVencimiento: number | null;
  /** Todas las normas de los préstamos recientes los conceden sin intereses. */
  readonly sinIntereses: boolean;
  /** Plazo máximo de cancelación (años), igual en todas las normas, o `null` si no coincide. */
  readonly plazoAnios: number | null;
  /** Normas que dan un nuevo plazo a préstamos antiguos: años del nuevo plazo y año desde el que corre. */
  readonly plazoAmpliado: { readonly anios: number; readonly desde: number; readonly dato: Dato };
  /** Deuda PDE de la Seguridad Social a fin del último año publicado. */
  readonly deudaUltima: PuntoAnual;
  /** Saldo no financiero, transferencias del Estado y saldo sin ellas, año a año. */
  readonly saldo: {
    readonly noFinanciero: readonly PuntoAnual[];
    readonly transferencias: readonly PuntoAnual[];
    readonly sinTransferencias: readonly PuntoAnual[];
    /** Años con saldo no financiero negativo, del total de años de la serie. */
    readonly aniosNegativos: number;
    readonly anios: number;
    readonly desde: number;
    readonly hasta: number;
  };
  readonly datos: {
    readonly condiciones: readonly Dato[];
    readonly devuelto: readonly Dato[];
    readonly consolidacion: readonly Dato[];
    readonly saldo: readonly Dato[];
  };
}

export const hechosPrestamos = memorizar((): HechosPrestamos => {
  const d = datosHucha();
  const f = datosFinanciacion();
  const tc = (id: string) => numero(d.tribunal2023[id], id);
  const anioDeclaracion = anioDeId(ID23.saldoDeuda);
  const saldoDeclaracion = tc(ID23.saldoDeuda);
  const [antDesde, antHasta] = rangoDeId(ID23.prestamosAntiguos);
  const [recDesde, recHasta] = rangoDeId(ID23.prestamosRecientes);
  const antiguos = { importe: tc(ID23.prestamosAntiguos), desde: antDesde, hasta: antHasta };
  const recientes = { importe: tc(ID23.prestamosRecientes), desde: recDesde, hasta: recHasta };

  const lineas = d.anexoPrestamos.filas.filter((l) => l.tipo === 'prestamo');
  const conAnio = lineas.filter((l) => l.anioConcesion !== null);
  const aniosConcesion = conAnio.map((l) => l.anioConcesion ?? 0);
  const plazos = estadoDePlazos(
    lineas.map((l) => ({ vencimiento: l.vencimiento, anioConcesion: l.anioConcesion })),
    anioDeclaracion,
  );

  const leyes2017 = d.prestamosLeyes2017;
  const leyes = d.prestamosLeyes;
  const registros = [leyes2017, leyes];
  const intereses = registros
    .flatMap((r) => conSufijo(r, ID_CONDICIONES.interes))
    .map((d) => numero(d, d.id));
  const plazosNormas = registros
    .flatMap((r) => conSufijo(r, ID_CONDICIONES.plazo))
    .map((d) => numero(d, d.id));
  const plazoUnico =
    plazosNormas.length > 0 && plazosNormas.every((p) => p === plazosNormas[0])
      ? (plazosNormas[0] ?? null)
      : null;

  const ampliado = d.prestamosPlazo[ID.plazoApartado1Anios];
  if (ampliado === undefined) throw new Error('Falta el nuevo plazo de los préstamos antiguos');

  const noFinanciero = f.presupuesto.saldoNoFinanciero.puntos;
  const transferencias = f.presupuesto.transferenciasEstado.puntos;
  const { primero, ultimo } = extremos(noFinanciero);

  const datoDe = (registro: Readonly<Record<string, DatoCargado>>, id: string): Dato[] =>
    registro[id] === undefined ? [] : [registro[id].dato];

  return {
    anioDeclaracion,
    saldoDeclaracion,
    antiguos,
    recientes,
    devuelto: prestamosDevueltos([antiguos.importe, recientes.importe], saldoDeclaracion),
    anexoRecientes: {
      importe: conAnio.reduce((a, l) => a + l.importe, 0),
      desde: Math.min(...aniosConcesion),
      hasta: Math.max(...aniosConcesion),
    },
    numeroRecientes: conAnio.length,
    primerVencimiento: plazos.primerVencimientoReciente,
    sinIntereses: intereses.every((v) => v === 0),
    plazoAnios: plazoUnico,
    plazoAmpliado: {
      anios: numero(ampliado, ID.plazoApartado1Anios),
      desde: Number(ampliado.periodo),
      dato: ampliado.dato,
    },
    deudaUltima: extremos(d.deuda.finAno.puntos).ultimo,
    saldo: {
      noFinanciero,
      transferencias,
      sinTransferencias: saldoSinTransferencias(noFinanciero, transferencias),
      aniosNegativos: noFinanciero.filter((p) => p.valor < 0).length,
      anios: noFinanciero.length,
      desde: primero.anio,
      hasta: ultimo.anio,
    },
    datos: {
      condiciones: [
        ...registros.flatMap((r) => conSufijo(r, ID_CONDICIONES.plazo)).map((x) => x.dato),
        ...datoDe(d.tribunal2023, ID23.condicionesPrestamos),
        d.anexoPrestamos.dato,
      ],
      devuelto: [
        ...datoDe(d.tribunal2023, ID23.saldoDeuda),
        ...datoDe(d.tribunal2023, ID23.prestamosAntiguos),
        ...datoDe(d.tribunal2023, ID23.prestamosRecientes),
        ...datoDe(d.tribunal, 'prestamos-sin-devolver-y-prorrogados'),
        ampliado.dato,
        d.deuda.finAno.dato,
      ],
      consolidacion: [
        ...datoDe(d.consolidacion, ID_CONSOLIDACION.sector),
        ...datoDe(d.consolidacion, ID_CONSOLIDACION.deuda),
      ],
      saldo: [f.presupuesto.saldoNoFinanciero.dato, f.presupuesto.transferenciasEstado.dato],
    },
  };
});
