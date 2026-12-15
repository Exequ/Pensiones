/**
 * Fase R13: lectura de las salidas de M7 («Cobrado frente a cotizado») para la página del mismo
 * nombre. Lógica pura, sin React ni DOM. No calcula ninguna medida nueva: elige filas de las tablas
 * de M7 (validadas con `ArchivoSalidaM7`) y las nombra. Las únicas operaciones son la suma de lo
 * cobrado por jubilación y por viudedad (que M7 da por separado) y los recuentos del contraste con el
 * tema 9.
 */

export const PERSONAS = ['A', 'B', 'C'] as const;
export type Persona = (typeof PERSONAS)[number];

export const SEXOS = ['hombres', 'mujeres'] as const;
export type Sexo = (typeof SEXOS)[number];

export const VIUDEDADES = ['no', 'si'] as const;
export type Viudedad = (typeof VIUDEDADES)[number];

export const TIPOS_COTIZACION = ['imputable', 'total'] as const;
export type TipoCotizacion = (typeof TIPOS_COTIZACION)[number];

/** Mortalidades que ofrece la página (M7 tiene también la del INE de periodo, que no se muestra). */
export const MORTALIDADES = ['ine_cohorte', 'pensionistas'] as const;
export type Mortalidad = (typeof MORTALIDADES)[number];

/** Índice del tipo de descuento real en `tiposDescuento` (columnas `*_0`, `*_1`, `*_2`). */
export const INDICES_DESCUENTO = [2, 1, 0] as const;
export type IndiceDescuento = (typeof INDICES_DESCUENTO)[number];

export type Celda = string | number;

/** Una fila de `m7-resultados` con los campos que usa la página. */
export interface FilaM7 {
  readonly cohorte: number;
  readonly persona: Persona;
  readonly sexo: Sexo;
  readonly mortalidad: string;
  readonly viudedad: Viudedad;
  readonly tipoCotizacion: TipoCotizacion;
  readonly complemento: 'sin' | 'con';
  readonly edadAlta: number;
  readonly edadJubilacion: number;
  readonly aniosCotizados: number;
  readonly pensionMensual: number;
  readonly complementoMensual: number;
  readonly estadoMotor: string;
  readonly cotizadoTotal: number;
  readonly esperanzaVida: number;
  /** Valor actual de la pensión de jubilación a la edad de jubilación, por índice de descuento. */
  readonly cobradoJubilacion: readonly [number, number, number];
  /** Valor actual de la pensión de viudedad que deja la persona jubilada, por índice de descuento. */
  readonly cobradoViudedad: readonly [number, number, number];
  /** Cotizaciones llevadas a la edad de jubilación, por índice de descuento. */
  readonly cotizadoJubilacion: readonly [number, number, number];
  /** Cociente a la jubilación por índice de descuento. */
  readonly mwrJub: readonly [number, number, number];
  /** Cociente visto desde el inicio de la vida laboral por índice de descuento. */
  readonly mwrApriori: readonly [number, number, number];
  readonly tirJub: number;
  readonly tirApriori: number;
}

export function deTabla(
  columnas: readonly { readonly id: string }[],
  fila: readonly Celda[],
): (id: string) => Celda {
  const indice = new Map(columnas.map((c, i) => [c.id, i]));
  return (id: string) => {
    const i = indice.get(id);
    const v = i === undefined ? undefined : fila[i];
    if (v === undefined) throw new Error(`Falta la columna «${id}» en la salida de M7`);
    return v;
  };
}

export function num(v: Celda, id: string): number {
  if (typeof v !== 'number') throw new Error(`La columna «${id}» debe ser numérica`);
  return v;
}

export function uno<T extends string>(lista: readonly T[], v: Celda, id: string): T {
  const encontrado = lista.find((x) => x === v);
  if (encontrado === undefined) throw new Error(`Valor no admitido en «${id}»: ${String(v)}`);
  return encontrado;
}

/** Convierte las filas de `m7-resultados` (columnas y celdas) en `FilaM7`. */
export function leerFilasM7(
  columnas: readonly { readonly id: string }[],
  filas: readonly (readonly Celda[])[],
): FilaM7[] {
  return filas.map((celdas) => {
    const c = deTabla(columnas, celdas);
    const n = (id: string) => num(c(id), id);
    return {
      cohorte: n('cohorte'),
      persona: uno(PERSONAS, c('persona'), 'persona'),
      sexo: uno(SEXOS, c('sexo'), 'sexo'),
      mortalidad: String(c('mortalidad')),
      viudedad: uno(VIUDEDADES, c('viudedad'), 'viudedad'),
      tipoCotizacion: uno(TIPOS_COTIZACION, c('tipo_cotizacion'), 'tipo_cotizacion'),
      complemento: uno(['sin', 'con'] as const, c('complemento_minimos'), 'complemento_minimos'),
      edadAlta: n('edad_alta'),
      edadJubilacion: n('edad_jubilacion'),
      aniosCotizados: n('anios_cotizados'),
      pensionMensual: n('pension_mensual'),
      complementoMensual: n('complemento_mensual'),
      estadoMotor: String(c('estado_motor')),
      cotizadoTotal: n('cotizado_total'),
      esperanzaVida: n('e_r'),
      cobradoJubilacion: [n('vp_jub_0'), n('vp_jub_1'), n('vp_jub_2')],
      cobradoViudedad: [n('vp_viu_0'), n('vp_viu_1'), n('vp_viu_2')],
      cotizadoJubilacion: [n('vc_jub_0'), n('vc_jub_1'), n('vc_jub_2')],
      mwrJub: [n('mwr_jub_0'), n('mwr_jub_1'), n('mwr_jub_2')],
      mwrApriori: [n('mwr_apriori_0'), n('mwr_apriori_1'), n('mwr_apriori_2')],
      tirJub: n('tir_jub'),
      tirApriori: n('tir_apriori'),
    };
  });
}

/** Criterio que identifica una fila de `m7-resultados`. */
export interface Criterio {
  readonly persona: Persona;
  readonly sexo: Sexo;
  readonly viudedad: Viudedad;
  readonly tipoCotizacion: TipoCotizacion;
  readonly mortalidad: Mortalidad;
  readonly complemento: 'sin' | 'con';
}

/** La única fila que cumple el criterio; falla si no hay exactamente una. */
export function buscarFila(filas: readonly FilaM7[], criterio: Criterio): FilaM7 {
  const halladas = filas.filter(
    (f) =>
      f.persona === criterio.persona &&
      f.sexo === criterio.sexo &&
      f.viudedad === criterio.viudedad &&
      f.tipoCotizacion === criterio.tipoCotizacion &&
      f.mortalidad === criterio.mortalidad &&
      f.complemento === criterio.complemento,
  );
  const [fila] = halladas;
  if (fila === undefined || halladas.length !== 1) {
    throw new Error(
      `M7 debe tener una fila para ${JSON.stringify(criterio)} y tiene ${halladas.length}`,
    );
  }
  return fila;
}

/** Índice del tipo de descuento de los ejemplos y valor por defecto de la página (2 % real). */
export const DESCUENTO_POR_DEFECTO: IndiceDescuento = 2;

/**
 * Lo cotizado y lo que se espera cobrar, como valores actuales en la fecha de jubilación (euros de
 * 2026) a un tipo real. «Cobrado» suma la jubilación y, si la fila la cuenta, la viudedad; cada
 * pensión va descontada y ponderada por la probabilidad de seguir con vida ese año. «Cotizado» va
 * capitalizado hasta la jubilación y no se pondera, porque la persona ya ha llegado a jubilarse.
 */
export interface Ejemplo {
  readonly fila: FilaM7;
  readonly cotizado: number;
  readonly cobrado: number;
  /** Cociente a la jubilación con ese tipo (el de M7, sin recalcular). */
  readonly porEuro: number;
  readonly tir: number;
}

export function ejemplo(fila: FilaM7, i: IndiceDescuento = DESCUENTO_POR_DEFECTO): Ejemplo {
  return {
    fila,
    cotizado: fila.cotizadoJubilacion[i],
    cobrado: fila.cobradoJubilacion[i] + fila.cobradoViudedad[i],
    porEuro: fila.mwrJub[i],
    tir: fila.tirJub,
  };
}

/** Una fila del contraste con el tema 9 (TIR nominal). */
export interface FilaTema9 {
  readonly caso: string;
  readonly persona: string;
  readonly sexo: string;
  readonly medida: string;
  readonly tirTema: number;
  readonly tirM7: number;
  /** Diferencia M7 − tema, en puntos porcentuales. */
  readonly diferenciaPuntos: number;
  readonly dentro: 'si' | 'no' | 'no aplica';
}

export function leerFilasTema9(
  columnas: readonly { readonly id: string }[],
  filas: readonly (readonly Celda[])[],
): FilaTema9[] {
  return filas.map((celdas) => {
    const c = deTabla(columnas, celdas);
    return {
      caso: String(c('caso')),
      persona: String(c('persona')),
      sexo: String(c('sexo')),
      medida: String(c('medida')),
      tirTema: num(c('tir_nominal_tema'), 'tir_nominal_tema'),
      tirM7: num(c('tir_nominal_m7'), 'tir_nominal_m7'),
      diferenciaPuntos: num(c('dif_nominal_pp'), 'dif_nominal_pp'),
      dentro: uno(['si', 'no', 'no aplica'] as const, c('dentro_de_tolerancia'), 'dentro'),
    };
  });
}

export interface ResumenTema9 {
  /** Comparaciones que deciden la confianza (bases mínima y máxima). */
  readonly comparaciones: number;
  readonly dentro: number;
  readonly fuera: number;
  /** Mayor diferencia en valor absoluto entre las comparaciones que deciden, en puntos porcentuales. */
  readonly mayorDiferencia: number;
}

/** Recuento de la prueba de la TIR nominal: solo las filas con «si» o «no» (la base intermedia no decide). */
export function resumenTema9(filas: readonly FilaTema9[]): ResumenTema9 {
  const deciden = filas.filter((f) => f.dentro !== 'no aplica');
  return {
    comparaciones: deciden.length,
    dentro: deciden.filter((f) => f.dentro === 'si').length,
    fuera: deciden.filter((f) => f.dentro === 'no').length,
    mayorDiferencia: Math.max(...deciden.map((f) => Math.abs(f.diferenciaPuntos))),
  };
}

// ---------------------------------------------------------------------------------------------
// M7b: la cohorte de 2001 frente a la de 1961 (`m7b-resumen` y `m7b-sensibilidad-g`)
// ---------------------------------------------------------------------------------------------

/** Medidas de una persona de `m7b-resumen` para un tipo de cotización. */
export interface MedidasM7b {
  readonly cotizadoTotal: number;
  /** Cociente a la jubilación por índice de descuento (0 %, 1 % y 2 %). */
  readonly mwrJub: readonly [number, number, number];
  /** Cociente visto desde el inicio de la vida laboral por índice de descuento. */
  readonly mwrApriori: readonly [number, number, number];
  readonly tirJub: number;
  readonly tirApriori: number;
  readonly edadRecuperacion: number;
}

/** Variante con el MEI como cotización: solo las medidas que da M7b. */
export interface MedidasM7bMei {
  readonly cotizadoTotal: number;
  readonly mwrJub2: number;
  readonly mwrApriori2: number;
  readonly tirJub: number;
  readonly tirApriori: number;
}

/** Una fila de `m7b-resumen`: persona, sexo y cohorte, con la medida principal (sin MEI) y su variante con MEI. */
export interface FilaM7b {
  readonly cohorte: number;
  readonly persona: Persona;
  readonly sexo: Sexo;
  readonly edadAlta: number;
  readonly edadJubilacion: number;
  readonly aniosCotizados: number;
  readonly baseReguladora: number;
  readonly pensionMensual: number;
  readonly estadoMotor: string;
  readonly esperanzaVida: number;
  readonly sinMei: Readonly<Record<TipoCotizacion, MedidasM7b>>;
  readonly conMei: Readonly<Record<TipoCotizacion, MedidasM7bMei>>;
}

/** Convierte las filas de `m7b-resumen` en `FilaM7b`. */
export function leerFilasM7b(
  columnas: readonly { readonly id: string }[],
  filas: readonly (readonly Celda[])[],
): FilaM7b[] {
  return filas.map((celdas) => {
    const c = deTabla(columnas, celdas);
    const n = (id: string) => num(c(id), id);
    const medidas = (t: TipoCotizacion): MedidasM7b => ({
      cotizadoTotal: n(`cotizado_total_${t}`),
      mwrJub: [n(`mwr_jub_0_${t}`), n(`mwr_jub_1_${t}`), n(`mwr_jub_2_${t}`)],
      mwrApriori: [n(`mwr_apriori_0_${t}`), n(`mwr_apriori_1_${t}`), n(`mwr_apriori_2_${t}`)],
      tirJub: n(`tir_jub_${t}`),
      tirApriori: n(`tir_apriori_${t}`),
      edadRecuperacion: n(`edad_recuperacion_${t}`),
    });
    const conMei = (t: TipoCotizacion): MedidasM7bMei => ({
      cotizadoTotal: n(`cotizado_total_${t}_mei`),
      mwrJub2: n(`mwr_jub_2_${t}_mei`),
      mwrApriori2: n(`mwr_apriori_2_${t}_mei`),
      tirJub: n(`tir_jub_${t}_mei`),
      tirApriori: n(`tir_apriori_${t}_mei`),
    });
    return {
      cohorte: n('cohorte'),
      persona: uno(PERSONAS, c('persona'), 'persona'),
      sexo: uno(SEXOS, c('sexo'), 'sexo'),
      edadAlta: n('edad_alta'),
      edadJubilacion: n('edad_jubilacion'),
      aniosCotizados: n('anios_cotizados'),
      baseReguladora: n('base_reguladora_mensual'),
      pensionMensual: n('pension_mensual'),
      estadoMotor: String(c('estado_motor')),
      esperanzaVida: n('e_r'),
      sinMei: { imputable: medidas('imputable'), total: medidas('total') },
      conMei: { imputable: conMei('imputable'), total: conMei('total') },
    };
  });
}

/** La única fila de `m7b-resumen` de una cohorte, persona y sexo; falla si no hay exactamente una. */
export function buscarFilaM7b(
  filas: readonly FilaM7b[],
  cohorte: number,
  persona: Persona,
  sexo: Sexo,
): FilaM7b {
  const halladas = filas.filter(
    (f) => f.cohorte === cohorte && f.persona === persona && f.sexo === sexo,
  );
  const [fila] = halladas;
  if (fila === undefined || halladas.length !== 1) {
    throw new Error(
      `M7b debe tener una fila para ${String(cohorte)}, ${persona}, ${sexo} y tiene ${String(halladas.length)}`,
    );
  }
  return fila;
}

/** Una fila de `m7b-sensibilidad-g`: la cohorte de 2001 con un crecimiento real de los salarios. */
export interface FilaSensibilidadG {
  readonly g: number;
  readonly persona: Persona;
  readonly sexo: Sexo;
  readonly tipoCotizacion: TipoCotizacion;
  readonly pensionMensual: number;
  readonly mwrJub: readonly [number, number, number];
  readonly tirJub: number;
}

export function leerFilasSensibilidadG(
  columnas: readonly { readonly id: string }[],
  filas: readonly (readonly Celda[])[],
): FilaSensibilidadG[] {
  return filas.map((celdas) => {
    const c = deTabla(columnas, celdas);
    const n = (id: string) => num(c(id), id);
    return {
      g: n('g'),
      persona: uno(PERSONAS, c('persona'), 'persona'),
      sexo: uno(SEXOS, c('sexo'), 'sexo'),
      tipoCotizacion: uno(TIPOS_COTIZACION, c('tipo_cotizacion'), 'tipo_cotizacion'),
      pensionMensual: n('pension_mensual'),
      mwrJub: [n('mwr_jub_0'), n('mwr_jub_1'), n('mwr_jub_2')],
      tirJub: n('tir_jub'),
    };
  });
}

/**
 * Comparación de una persona entre las dos cohortes: `mayor` si el cociente a la jubilación (al tipo de
 * descuento indicado y con el tipo de cotización indicado) de 2001 supera al de 1961 en los dos sexos,
 * `menor` si queda por debajo en los dos y `mixto` si no es el mismo sentido.
 */
export function sentidoCambio(
  filas: readonly FilaM7b[],
  persona: Persona,
  tipo: TipoCotizacion,
  i: IndiceDescuento,
  anterior: number,
  posterior: number,
): 'mayor' | 'menor' | 'mixto' {
  const signos = SEXOS.map((sexo) => {
    const a = buscarFilaM7b(filas, anterior, persona, sexo).sinMei[tipo].mwrJub[i];
    const b = buscarFilaM7b(filas, posterior, persona, sexo).sinMei[tipo].mwrJub[i];
    return Math.sign(b - a);
  });
  if (signos.every((s) => s > 0)) return 'mayor';
  if (signos.every((s) => s < 0)) return 'menor';
  return 'mixto';
}
