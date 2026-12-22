/**
 * Cálculos de la fase RM2 para las tarjetas de «Mitos y realidades» sobre la hucha, los cotizantes y
 * el déficit: peso del MEI en las dotaciones al Fondo de Reserva, cotizaciones frente al gasto en
 * pensiones contributivas, afiliados necesarios por pensionista y préstamos devueltos.
 *
 * Lógica pura, sin React ni DOM. Cada función recibe series ya cargadas de /data y devuelve
 * magnitudes; la interfaz solo las formatea.
 */
import { valorEn, type PuntoAnual } from './series-historicas.ts';

/** Fila anual del Fondo de Reserva con las dotaciones del año (totales y con cargo al MEI). */
export interface FilaDotacion {
  readonly anio: number;
  readonly dotaciones: number | null;
  readonly dotacionesMei: number | null;
}

export interface PesoMeiAnio {
  readonly anio: number;
  readonly dotaciones: number;
  readonly mei: number;
  /** Parte de las dotaciones del año que procede del MEI (fracción, de 0 a 1). */
  readonly peso: number;
}

export interface PesoMei {
  readonly anios: readonly PesoMeiAnio[];
  readonly desde: number;
  readonly hasta: number;
  readonly dotaciones: number;
  readonly mei: number;
  /** Parte de las dotaciones acumuladas del periodo que procede del MEI (fracción). */
  readonly peso: number;
}

/**
 * Peso del MEI en las dotaciones al Fondo de Reserva desde el primer año con dotación del MEI
 * (o desde `desde`, si se indica). Solo cuenta años con las dos cifras y dotación positiva.
 */
export function pesoMeiEnDotaciones(filas: readonly FilaDotacion[], desde?: number): PesoMei {
  const inicio =
    desde ??
    Math.min(
      ...filas.filter((f) => (f.dotacionesMei ?? 0) > 0).map((f) => f.anio),
      Number.POSITIVE_INFINITY,
    );
  if (!Number.isFinite(inicio)) throw new Error('No hay dotaciones del MEI en la serie');
  const anios: PesoMeiAnio[] = filas
    .filter(
      (f): f is FilaDotacion & { dotaciones: number; dotacionesMei: number } =>
        f.anio >= inicio && f.dotaciones !== null && f.dotacionesMei !== null && f.dotaciones > 0,
    )
    .map((f) => ({
      anio: f.anio,
      dotaciones: f.dotaciones,
      mei: f.dotacionesMei,
      peso: f.dotacionesMei / f.dotaciones,
    }))
    .sort((a, b) => a.anio - b.anio);
  const primero = anios[0];
  const ultimo = anios.at(-1);
  if (primero === undefined || ultimo === undefined) {
    throw new Error('No hay años con dotaciones desde el primer año del MEI');
  }
  const dotaciones = anios.reduce((a, f) => a + f.dotaciones, 0);
  const mei = anios.reduce((a, f) => a + f.mei, 0);
  return {
    anios,
    desde: primero.anio,
    hasta: ultimo.anio,
    dotaciones,
    mei,
    peso: mei / dotaciones,
  };
}

/**
 * Años del intervalo [desde, hasta] sin disposiciones del Fondo (disposición del año nula). Un año sin
 * dato no cuenta como año sin disposiciones.
 */
export function aniosSinDisposiciones(
  filas: readonly { readonly anio: number; readonly disposiciones: number | null }[],
  desde: number,
  hasta: number,
): number[] {
  return filas
    .filter((f) => f.anio >= desde && f.anio <= hasta && f.disposiciones === 0)
    .map((f) => f.anio)
    .sort((a, b) => a - b);
}

/** Último año, desde el principio de la serie, con una disposición distinta de cero, o `null`. */
export function ultimoAnioConDisposicion(
  filas: readonly { readonly anio: number; readonly disposiciones: number | null }[],
): number | null {
  const conDisposicion = filas.filter((f) => f.disposiciones !== null && f.disposiciones !== 0);
  return conDisposicion.length === 0 ? null : Math.max(...conDisposicion.map((f) => f.anio));
}

export interface CotizacionesFrenteAGasto {
  readonly anio: number;
  /** Cotizaciones sociales del año, millones de euros. */
  readonly cotizaciones: number;
  /** Gasto en pensiones contributivas del año (con el complemento a mínimos), millones de euros. */
  readonly gasto: number;
  /** Cotizaciones menos gasto, millones de euros al año (negativo: las cotizaciones no alcanzan). */
  readonly diferencia: number;
  /** Diferencia sobre el PIB del año (fracción), o `null` si no hay PIB de ese año. */
  readonly diferenciaPib: number | null;
  /** Cotizaciones sobre el gasto (fracción). */
  readonly cobertura: number;
}

/** Cotizaciones menos gasto en pensiones contributivas de un año, y su peso sobre el PIB. */
export function cotizacionesFrenteAGasto(
  cotizaciones: readonly PuntoAnual[],
  gasto: readonly PuntoAnual[],
  pib: readonly PuntoAnual[],
  anio: number,
): CotizacionesFrenteAGasto {
  const c = valorEn(cotizaciones, anio);
  const g = valorEn(gasto, anio);
  if (c === undefined || g === undefined) {
    throw new Error(`Faltan cotizaciones o gasto de ${String(anio)}`);
  }
  const p = valorEn(pib, anio);
  const diferencia = c - g;
  return {
    anio,
    cotizaciones: c,
    gasto: g,
    diferencia,
    diferenciaPib: p === undefined ? null : diferencia / p,
    cobertura: c / g,
  };
}

/** Último año en que están todas las series (o `null`). */
export function ultimoAnioComun(...series: readonly (readonly PuntoAnual[])[]): number | null {
  const conjuntos = series.map((s) => new Set(s.map((p) => p.anio)));
  const candidatos = (series[0] ?? [])
    .map((p) => p.anio)
    .filter((a) => conjuntos.every((c) => c.has(a)));
  return candidatos.length === 0 ? null : Math.max(...candidatos);
}

export interface RatioNecesaria {
  readonly anio: number;
  /** Cotización anual media por afiliado: cotizaciones entre afiliados medios del año (euros). */
  readonly cotizacionPorAfiliado: number;
  /** Afiliados necesarios para que las cotizaciones igualen el gasto: gasto entre cotización media. */
  readonly afiliadosNecesarios: number;
  /** Afiliados necesarios por pensionista. */
  readonly necesaria: number;
  /** Afiliados por pensionista del año, con la misma media anual de afiliados. */
  readonly existente: number;
}

/**
 * Afiliados por pensionista que harían falta para que las cotizaciones cubrieran el gasto, con la
 * cotización anual media por afiliado del año: afiliados necesarios = gasto / (cotizaciones /
 * afiliados medios); ratio = afiliados necesarios / pensionistas. El gasto debe incluir las mismas
 * prestaciones que pagan esas cotizaciones: así, existente / necesaria = cotizaciones / gasto. Las
 * cotizaciones y el gasto, en millones de euros; afiliados y pensionistas, en personas (o altas).
 */
export function ratioNecesaria(entrada: {
  readonly anio: number;
  readonly cotizaciones: number;
  readonly gasto: number;
  readonly afiliadosMedios: number;
  readonly pensionistas: number;
}): RatioNecesaria {
  const { anio, cotizaciones, gasto, afiliadosMedios, pensionistas } = entrada;
  if (cotizaciones <= 0 || afiliadosMedios <= 0 || pensionistas <= 0) {
    throw new Error('Cotizaciones, afiliados y pensionistas deben ser positivos');
  }
  const cotizacionPorAfiliado = (cotizaciones * 1e6) / afiliadosMedios;
  const afiliadosNecesarios = (gasto * 1e6) / cotizacionPorAfiliado;
  return {
    anio,
    cotizacionPorAfiliado,
    afiliadosNecesarios,
    necesaria: afiliadosNecesarios / pensionistas,
    existente: afiliadosMedios / pensionistas,
  };
}

/**
 * Importe devuelto de unos préstamos a una fecha: suma de lo concedido menos el saldo pendiente
 * (millones de euros). Cero significa que el saldo es igual a todo lo concedido.
 */
export function prestamosDevueltos(concedidos: readonly number[], saldo: number): number {
  const total = concedidos.reduce((a, v) => a + v, 0);
  const devuelto = Math.round((total - saldo) * 10) / 10;
  return devuelto === 0 ? 0 : devuelto;
}

/**
 * Saldo no financiero sin las transferencias del Estado: saldo menos transferencias, año a año (las
 * transferencias son un ingreso no financiero del saldo).
 */
export function saldoSinTransferencias(
  saldo: readonly PuntoAnual[],
  transferencias: readonly PuntoAnual[],
): PuntoAnual[] {
  return saldo.flatMap((p) => {
    const t = valorEn(transferencias, p.anio);
    return t === undefined ? [] : [{ anio: p.anio, valor: p.valor - t }];
  });
}

/** Componentes de la brecha contributiva de un año (fase RM2b), en millones de euros. */
export interface EntradaBrecha {
  readonly anio: number;
  /** Cotizaciones sociales del presupuesto de la Seguridad Social (capítulo 1 de ingresos). */
  readonly cotizacionesSeguridadSocial: number;
  /** Cotización del Mecanismo de Equidad Intergeneracional (va al Fondo de Reserva). */
  readonly mei: number;
  /** Cotización por cese de actividad de los autónomos (financia esa prestación). */
  readonly ceseActividadCotizaciones: number;
  /** Cuota de derechos pasivos de los funcionarios de Clases Pasivas. */
  readonly cuotaDerechosPasivos: number;
  /** Pensiones contributivas de la Seguridad Social sin el complemento a mínimos. */
  readonly pensionesSeguridadSocial: number;
  /** Pensiones de Clases Pasivas. */
  readonly pensionesClasesPasivas: number;
  /** Incapacidad temporal. */
  readonly incapacidadTemporal: number;
  /** Subsidios y otras prestaciones contributivas, incapacidad temporal incluida. */
  readonly subsidiosYOtras: number;
  /** Gasto en la prestación por cese de actividad (incluido en `subsidiosYOtras`). */
  readonly ceseActividadGasto: number;
  /** PIB del año a precios corrientes. */
  readonly pib: number;
}

export interface BrechaContributiva {
  readonly anio: number;
  /** Cotizaciones de la Seguridad Social que dan derecho a prestaciones (sin MEI ni cese). */
  readonly cotizacionesConDerecho: number;
  readonly cuotaDerechosPasivos: number;
  /** Ingresos contributivos: cotizaciones con derecho más la cuota de derechos pasivos. */
  readonly ingresos: number;
  readonly pensionesSeguridadSocial: number;
  readonly pensionesClasesPasivas: number;
  readonly incapacidadTemporal: number;
  /** Resto de prestaciones contributivas: subsidios y otras sin incapacidad temporal ni cese. */
  readonly restoPrestaciones: number;
  /** Gasto contributivo: las cuatro partidas anteriores. */
  readonly gasto: number;
  /** Gasto menos ingresos (positivo: los ingresos contributivos no alcanzan). */
  readonly brecha: number;
  /** Brecha sobre el PIB (fracción). */
  readonly brechaPib: number;
  /** Ingresos sobre gasto (fracción). */
  readonly cobertura: number;
  /** Parte de la brecha de la Seguridad Social (sin Clases Pasivas). */
  readonly brechaSeguridadSocial: number;
  /** Parte de la brecha de Clases Pasivas: pensiones menos cuota de derechos pasivos. */
  readonly brechaClasesPasivas: number;
}

/**
 * Brecha contributiva (cálculo de la web, perímetro de EsadeEcPol): gasto contributivo (pensiones
 * contributivas de la Seguridad Social sin el complemento a mínimos, pensiones de Clases Pasivas,
 * incapacidad temporal y resto de prestaciones contributivas) menos las cotizaciones que dan derecho
 * a prestaciones (las de la Seguridad Social sin MEI ni cese de actividad, más la cuota de derechos
 * pasivos). El cese de actividad sale de los dos lados: su cotización financia su prestación.
 */
export function brechaContributiva(e: EntradaBrecha): BrechaContributiva {
  if (e.pib <= 0) throw new Error('El PIB debe ser positivo');
  const cotizacionesConDerecho =
    e.cotizacionesSeguridadSocial - e.mei - e.ceseActividadCotizaciones;
  const ingresos = cotizacionesConDerecho + e.cuotaDerechosPasivos;
  const restoPrestaciones = e.subsidiosYOtras - e.incapacidadTemporal - e.ceseActividadGasto;
  const gastoSeguridadSocial =
    e.pensionesSeguridadSocial + e.incapacidadTemporal + restoPrestaciones;
  const gasto = gastoSeguridadSocial + e.pensionesClasesPasivas;
  const brecha = gasto - ingresos;
  return {
    anio: e.anio,
    cotizacionesConDerecho,
    cuotaDerechosPasivos: e.cuotaDerechosPasivos,
    ingresos,
    pensionesSeguridadSocial: e.pensionesSeguridadSocial,
    pensionesClasesPasivas: e.pensionesClasesPasivas,
    incapacidadTemporal: e.incapacidadTemporal,
    restoPrestaciones,
    gasto,
    brecha,
    brechaPib: brecha / e.pib,
    cobertura: ingresos / gasto,
    brechaSeguridadSocial: gastoSeguridadSocial - cotizacionesConDerecho,
    brechaClasesPasivas: e.pensionesClasesPasivas - e.cuotaDerechosPasivos,
  };
}

export interface TransferenciasFrenteABrecha {
  readonly transferencias: number;
  readonly gastoNoContributivo: number;
  /** Transferencias menos gasto no contributivo de la Seguridad Social. */
  readonly restantes: number;
  /** Brecha de la Seguridad Social (sin Clases Pasivas). */
  readonly brechaSeguridadSocial: number;
  /** Brecha de la Seguridad Social menos las transferencias restantes. */
  readonly brechaTrasTransferencias: number;
}

/**
 * Qué queda de las transferencias corrientes del Estado tras el gasto no contributivo de la Seguridad
 * Social, frente a la parte de la brecha de la Seguridad Social. No suma préstamos: son pasivos.
 */
export function transferenciasFrenteABrecha(
  transferencias: number,
  gastoNoContributivo: number,
  brechaSeguridadSocial: number,
): TransferenciasFrenteABrecha {
  const restantes = transferencias - gastoNoContributivo;
  return {
    transferencias,
    gastoNoContributivo,
    restantes,
    brechaSeguridadSocial,
    brechaTrasTransferencias: brechaSeguridadSocial - restantes,
  };
}

/** Partidas de la ejecución del presupuesto de la Seguridad Social del año (millones de euros). */
export interface EntradaRestoBrecha {
  /** Brecha de la Seguridad Social menos las transferencias que quedan tras el gasto no contributivo. */
  readonly restoSinCubrir: number;
  /** Pasivos financieros (ingresos): el préstamo del Estado del año. */
  readonly pasivosFinancieros: number;
  /** Tasas y otros ingresos, ingresos patrimoniales, operaciones de capital y activos financieros (ingresos). */
  readonly otrosIngresosPropios: number;
  /** Transferencias corrientes recibidas que no son del Estado (entre entidades del sistema y otras). */
  readonly otrasTransferenciasRecibidas: number;
  /** Otras transferencias corrientes pagadas del bloque contributivo (entre entidades del sistema y otras). */
  readonly otrasTransferenciasPagadas: number;
  readonly mei: number;
  /** Activos financieros (gastos): dotación al Fondo de Reserva y otras inversiones financieras. */
  readonly activosFinancierosGasto: number;
  readonly ceseActividadCotizaciones: number;
  readonly ceseActividadGasto: number;
  /** Gastos de personal, bienes y servicios, financieros y operaciones de capital. */
  readonly gastosGestion: number;
  /** Total de ingresos menos total de gastos (derechos y obligaciones reconocidos). */
  readonly saldoTotal: number;
}

export interface CoberturaRestoBrecha {
  readonly restoSinCubrir: number;
  readonly prestamoEstado: number;
  /**
   * Resto de ingresos, neto: otros ingresos propios, transferencias recibidas que no son del Estado
   * menos las pagadas, MEI menos activos financieros y cese de actividad (cotización menos prestación).
   */
  readonly otrosIngresosNetos: number;
  readonly gastosGestion: number;
  /** Lo que el año gasta de más sobre lo que reconoce como ingreso (el saldo total con signo cambiado). */
  readonly deficitTotal: number;
  /** Diferencia entre las partidas y el resto sin cubrir: cero si la cuenta cuadra. */
  readonly descuadre: number;
}

/**
 * Fase RM: cómo se cubre, en la ejecución del presupuesto, la parte de la brecha de la Seguridad
 * Social que no cubren las transferencias del Estado tras el gasto no contributivo. Es una identidad
 * contable: préstamo del Estado + resto de ingresos netos + déficit total − gastos de gestión = resto
 * sin cubrir. Las partidas son fungibles: la cuenta dice qué cierra el hueco, no qué paga cada euro.
 */
export function coberturaRestoBrecha(e: EntradaRestoBrecha): CoberturaRestoBrecha {
  const otrosIngresosNetos =
    e.otrosIngresosPropios +
    e.otrasTransferenciasRecibidas -
    e.otrasTransferenciasPagadas +
    e.mei -
    e.activosFinancierosGasto +
    e.ceseActividadCotizaciones -
    e.ceseActividadGasto;
  const deficitTotal = -e.saldoTotal;
  const cubierto = e.pasivosFinancieros + otrosIngresosNetos + deficitTotal - e.gastosGestion;
  return {
    restoSinCubrir: e.restoSinCubrir,
    prestamoEstado: e.pasivosFinancieros,
    otrosIngresosNetos,
    gastosGestion: e.gastosGestion,
    deficitTotal,
    descuadre: cubierto - e.restoSinCubrir,
  };
}

/** Pensiones pagadas en un año por clase, en millones de euros (fase RN). */
export interface EntradaRepartoGastoPensiones {
  readonly anio: number;
  /** Pensiones contributivas de la Seguridad Social sin el complemento a mínimos. */
  readonly pensionesSeguridadSocial: number;
  /** Complemento a mínimos de las pensiones contributivas. */
  readonly complementoMinimos: number;
  /** Pensiones de Clases Pasivas. */
  readonly pensionesClasesPasivas: number;
  /** Pensiones no contributivas de jubilación e invalidez. */
  readonly pensionesNoContributivas: number;
}

export type PartidaGastoPensiones =
  'contributivas' | 'complemento-minimos' | 'clases-pasivas' | 'no-contributivas';

export interface RepartoGastoPensiones {
  readonly anio: number;
  readonly total: number;
  readonly partidas: readonly {
    readonly id: PartidaGastoPensiones;
    readonly importe: number;
    /** Fracción del gasto total en pensiones. */
    readonly fraccion: number;
  }[];
  /** Pensiones no contributivas y complemento a mínimos: las que exigen rentas por debajo de un límite. */
  readonly sujetasARentas: {
    readonly importe: number;
    readonly fraccion: number;
    /** `true` si son más de la mitad del gasto en pensiones. */
    readonly esMayoria: boolean;
  };
  /** Resto: pensiones cuya cuantía depende de la carrera y el salario previos. */
  readonly restoDelGasto: { readonly importe: number; readonly fraccion: number };
}

/**
 * Reparto del gasto en pensiones (fase RN, cálculo de la web): las cuatro clases de pensión que paga el
 * sistema, sin transferencias del Estado (que son financiación, no gasto) ni incapacidad temporal ni otras
 * prestaciones que no son pensiones. Separa lo que exige rentas bajas (pensiones no contributivas y complemento
 * a mínimos) del resto.
 */
export function repartoGastoPensiones(e: EntradaRepartoGastoPensiones): RepartoGastoPensiones {
  const partidas = [
    { id: 'contributivas', importe: e.pensionesSeguridadSocial },
    { id: 'complemento-minimos', importe: e.complementoMinimos },
    { id: 'clases-pasivas', importe: e.pensionesClasesPasivas },
    { id: 'no-contributivas', importe: e.pensionesNoContributivas },
  ] as const;
  if (partidas.some((p) => p.importe < 0)) throw new Error('Los importes no pueden ser negativos');
  const total = partidas.reduce((a, p) => a + p.importe, 0);
  if (total <= 0) throw new Error('El gasto total en pensiones debe ser positivo');
  const sujetas = e.complementoMinimos + e.pensionesNoContributivas;
  return {
    anio: e.anio,
    total,
    partidas: partidas.map((p) => ({ ...p, fraccion: p.importe / total })),
    sujetasARentas: {
      importe: sujetas,
      fraccion: sujetas / total,
      esMayoria: sujetas > total - sujetas,
    },
    restoDelGasto: { importe: total - sujetas, fraccion: (total - sujetas) / total },
  };
}
