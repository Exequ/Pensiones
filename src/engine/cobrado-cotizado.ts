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
export const INDICES_DESCUENTO = [0, 1, 2] as const;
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
  readonly cobradoJubilacion0: number;
  readonly cobradoViudedad0: number;
  readonly cotizadoJubilacion0: number;
  /** Cociente a la jubilación por índice de descuento. */
  readonly mwrJub: readonly [number, number, number];
  /** Cociente visto desde el inicio de la vida laboral por índice de descuento. */
  readonly mwrApriori: readonly [number, number, number];
  readonly tirJub: number;
  readonly tirApriori: number;
}

function deTabla(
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

function num(v: Celda, id: string): number {
  if (typeof v !== 'number') throw new Error(`La columna «${id}» debe ser numérica`);
  return v;
}

function uno<T extends string>(lista: readonly T[], v: Celda, id: string): T {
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
      cobradoJubilacion0: n('vp_jub_0'),
      cobradoViudedad0: n('vp_viu_0'),
      cotizadoJubilacion0: n('vc_jub_0'),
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

/**
 * Lo cotizado y lo que se espera cobrar a la jubilación, sin descontar (euros de 2026): las dos
 * barras de los ejemplos. «Cobrado» suma la jubilación y, si la fila la cuenta, la viudedad.
 */
export interface Ejemplo {
  readonly fila: FilaM7;
  readonly cotizado: number;
  readonly cobrado: number;
  /** Euros que se esperan cobrar por cada euro cotizado, sin descontar (cociente a la jubilación al 0 %). */
  readonly porEuro: number;
  readonly tir: number;
}

export function ejemplo(fila: FilaM7): Ejemplo {
  return {
    fila,
    cotizado: fila.cotizadoJubilacion0,
    cobrado: fila.cobradoJubilacion0 + fila.cobradoViudedad0,
    porEuro: fila.mwrJub[0],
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
