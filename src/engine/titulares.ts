/**
 * Titulares de los gráficos (fase UX5, propuesta D2): dicen en una frase el resultado que se ve. Cada
 * función recibe los mismos datos que pinta el gráfico, escribe sus cifras y años a partir de ellos y
 * devuelve `undefined` si la frase deja de cumplirse o no hay una conclusión clara; entonces el
 * gráfico se queda con su título técnico. Lógica pura, sin React ni DOM.
 */
import { formatearDuracion, formatearNumero, formatearPorcentaje } from './formato';
import { extremos, maximo, minimo, valorEn, type PuntoAnual } from './series-historicas';

export type Titular = string | undefined;
type Puntos = readonly PuntoAnual[];

/** Cambio relativo mínimo para decir que algo sube o baja. */
const CAMBIO_MINIMO = 0.02;
/** Cambio relativo mínimo de cada tramo para contar un máximo o un mínimo intermedio. */
const CAMBIO_TRAMO = 0.05;

const signo = (n: number): number => (n > 0 ? 1 : n < 0 ? -1 : 0);

function cambioRelativo(desde: number, hasta: number): number {
  const base = Math.max(Math.abs(desde), Math.abs(hasta));
  return base === 0 ? 0 : (hasta - desde) / base;
}

export interface OpcionesRecorrido {
  /** Sujeto de la frase, con mayúscula: «El gasto en pensiones». */
  readonly sujeto: string;
  readonly plural?: boolean;
  readonly puntos: Puntos;
  /** Escribe un valor sin su unidad: «21,8». */
  readonly valor: (v: number) => string;
  /** Unidad que acompaña al primer valor: «millones», «euros al mes». */
  readonly unidad?: string;
  /** Los valores son porcentajes: «del 7,7 % al 12,3 %». */
  readonly porcentaje?: boolean;
  /** Cierre de la frase: «, según el modelo M3», «del PIB»… (con su espacio o su coma). */
  readonly cola?: string;
  /** `false` compara solo los extremos, sin contar un máximo o un mínimo intermedio. */
  readonly conIntermedio?: boolean;
}

/**
 * «X sube de A en 2006 a B en 2025» o, si hay un máximo o un mínimo intermedio claro, «X baja de A en
 * 2006 a B en 2013 y sube a C en 2025». El verbo sale de los datos.
 */
export function recorrido({
  sujeto,
  plural = false,
  puntos,
  valor,
  unidad,
  porcentaje = false,
  cola = '',
  conIntermedio = true,
}: OpcionesRecorrido): Titular {
  if (puntos.length < 2) return undefined;
  const { primero, ultimo } = extremos(puntos);
  const verbo = (s: number) => (s > 0 ? 'sube' : 'baja') + (plural ? 'n' : '');
  const [de, a] = porcentaje ? ['del', 'al'] : ['de', 'a'];
  const conUnidad = unidad === undefined ? '' : ` ${unidad}`;
  const inicio = `${de} ${valor(primero.valor)}${conUnidad} en ${String(primero.anio)}`;
  const alto = maximo(puntos);
  const bajo = minimo(puntos);
  const candidatos = [bajo, alto]
    .filter((p) => p.anio !== primero.anio && p.anio !== ultimo.anio)
    .map((p) => ({
      p,
      ida: cambioRelativo(primero.valor, p.valor),
      vuelta: cambioRelativo(p.valor, ultimo.valor),
    }))
    .filter(
      (c) =>
        signo(c.ida) !== signo(c.vuelta) &&
        Math.abs(c.ida) >= CAMBIO_TRAMO &&
        Math.abs(c.vuelta) >= CAMBIO_TRAMO,
    );
  // Con un máximo y un mínimo intermedios, dos tramos no cuentan lo que pasa: no hay titular.
  if (conIntermedio && candidatos.length > 1) return undefined;
  const intermedio = conIntermedio ? candidatos[0] : undefined;
  if (intermedio !== undefined) {
    const { p, ida, vuelta } = intermedio;
    return `${sujeto} ${verbo(ida)} ${inicio} ${a} ${valor(p.valor)} en ${String(p.anio)} y ${verbo(vuelta)} ${a} ${valor(ultimo.valor)} en ${String(ultimo.anio)}${cola}`;
  }
  const total = cambioRelativo(primero.valor, ultimo.valor);
  if (Math.abs(total) < CAMBIO_MINIMO || valor(primero.valor) === valor(ultimo.valor))
    return undefined;
  return `${sujeto} ${verbo(total)} ${inicio} ${a} ${valor(ultimo.valor)} en ${String(ultimo.anio)}${cola}`;
}

/** Puntos a partir del máximo de la serie. */
export function desdeElMaximo(puntos: Puntos): PuntoAnual[] {
  const alto = maximo(puntos);
  return puntos.filter((p) => p.anio >= alto.anio);
}

/** Puntos de una serie entre dos años, ambos incluidos. */
export const entreAnios = (puntos: Puntos, desde: number, hasta = Infinity): PuntoAnual[] =>
  puntos.filter((p) => p.anio >= desde && p.anio <= hasta);

export interface RachaFinal {
  /** Primer año de la racha que llega hasta el último dato. */
  readonly desde: number;
  readonly hasta: number;
  /** La condición se cumple en todos los años de la serie. */
  readonly siempre: boolean;
}

/** Racha de años seguidos, hasta el último, en los que se cumple una condición. */
export function rachaFinal(
  puntos: Puntos,
  cumple: (p: PuntoAnual) => boolean,
): RachaFinal | undefined {
  const ultimo = puntos.at(-1);
  if (ultimo === undefined || !cumple(ultimo)) return undefined;
  let i = puntos.length - 1;
  while (i > 0) {
    const anterior = puntos[i - 1];
    if (anterior === undefined || !cumple(anterior)) break;
    i -= 1;
  }
  return { desde: puntos[i]?.anio ?? ultimo.anio, hasta: ultimo.anio, siempre: i === 0 };
}

/** Diferencia, año a año, de los años que tienen las dos series. */
export function restarSeries(a: Puntos, b: Puntos): PuntoAnual[] {
  return a.flatMap((p) => {
    const otro = valorEn(b, p.anio);
    return otro === undefined ? [] : [{ anio: p.anio, valor: p.valor - otro }];
  });
}

/** «Los gastos superan a los ingresos todos los años desde 2017». */
export function superaDesde(sujeto: string, verboYObjeto: string, a: Puntos, b: Puntos): Titular {
  const racha = rachaFinal(restarSeries(a, b), (p) => p.valor > 0);
  if (racha === undefined || racha.desde === racha.hasta) return undefined;
  return `${sujeto} ${verboYObjeto} todos los años desde ${String(racha.desde)}`;
}

const parte = (fraccion: number): string => formatearPorcentaje(fraccion, { decimales: 0 });

/** Parte de una serie en la suma de varias, en el último año común. */
export function cuotaUltimoAnio(
  serie: Puntos,
  todas: readonly Puntos[],
): { readonly anio: number; readonly fraccion: number } | undefined {
  const anio = Math.min(...todas.map((s) => s.at(-1)?.anio ?? 0));
  const valores = todas.map((s) => valorEn(s, anio));
  const propio = valorEn(serie, anio);
  if (propio === undefined || valores.some((v) => v === undefined || v < 0)) return undefined;
  const total = valores.reduce<number>((n, v) => n + (v ?? 0), 0);
  return total > 0 ? { anio, fraccion: propio / total } : undefined;
}

/** «El 74 % del gasto en pensiones contributivas va a jubilación en 2025». */
export function titularCuota(
  serie: Puntos,
  todas: readonly Puntos[],
  conjunto: string,
  destino: string,
): Titular {
  const c = cuotaUltimoAnio(serie, todas);
  return c === undefined
    ? undefined
    : `El ${parte(c.fraccion)} ${conjunto} ${destino} en ${String(c.anio)}`;
}

/** Valor más bajo y más alto de la serie: «Entre 1982 y 2025 hay entre 1,83 y 2,60 …». */
export function titularRango(
  puntos: Puntos,
  valor: (v: number) => string,
  que: string,
  verbo = 'hay',
): Titular {
  if (puntos.length < 2) return undefined;
  const { primero, ultimo } = extremos(puntos);
  const [a, b] = [valor(minimo(puntos).valor), valor(maximo(puntos).valor)];
  if (a === b) return undefined;
  return `Entre ${String(primero.anio)} y ${String(ultimo.anio)} ${verbo} entre ${a} y ${b} ${que}`;
}

const ORDINALES = ['', '', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava'];
const ORDINALES_MASCULINOS = [
  '',
  '',
  'segundo',
  'tercer',
  'cuarto',
  'quinto',
  'sexto',
  'séptimo',
  'octavo',
];
const CARDINALES = [
  '',
  '',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
  'nueve',
  'diez',
  'once',
  'doce',
  'trece',
  'catorce',
  'quince',
];

/** Número en letra (hasta quince) o en cifra. */
export const enLetra = (n: number): string => CARDINALES[n] || formatearNumero(n);

/**
 * Puesto de un valor entre varios, de mayor a menor: «la más alta de los seis países», «la tercera más
 * alta…», «la más baja…». `undefined` con menos de tres valores o si comparte el puesto con otro.
 */
export function puestoEntre(
  propio: number,
  todos: readonly number[],
  escribir: (v: number) => string,
  conjunto: string,
  /** Nombre masculino de lo que se ordena; sin él, la frase va en femenino. */
  sustantivo?: 'porcentaje',
): string | undefined {
  const n = todos.length;
  if (n < 3) return undefined;
  const texto = escribir(propio);
  if (todos.filter((v) => escribir(v) === texto).length > 1) return undefined;
  const puesto = todos.filter((v) => v > propio).length + 1;
  const grupo = `de los ${enLetra(n)} ${conjunto}`;
  const articulo = sustantivo === undefined ? 'la' : 'el';
  const frase = (lugar: number, alto: boolean) => {
    const adjetivo = sustantivo === undefined ? (alto ? 'alta' : 'baja') : alto ? 'alto' : 'bajo';
    const ordinal = sustantivo === undefined ? ORDINALES[lugar] : ORDINALES_MASCULINOS[lugar];
    return [articulo, lugar === 1 ? undefined : ordinal, sustantivo, 'más', adjetivo, grupo]
      .filter((p) => p !== undefined)
      .join(' ');
  };
  const desdeAbajo = n - puesto + 1;
  return desdeAbajo < puesto ? frase(desdeAbajo, false) : frase(puesto, true);
}

/** Edad (primer número del rótulo) desde la que una serie por grupos de edad supera a otra hasta el final. */
export function edadDesdeLaQueSupera(
  a: readonly number[],
  b: readonly number[],
  edades: readonly number[],
): number | 'siempre' | undefined {
  const n = Math.min(a.length, b.length, edades.length);
  if (n === 0) return undefined;
  let i = n;
  while (i > 0 && (a[i - 1] ?? 0) > (b[i - 1] ?? 0)) i -= 1;
  if (i === n) return undefined;
  return i === 0 ? 'siempre' : edades[i];
}

/** «A partir de los 75 años hay más pensiones de mujeres que de hombres», o al revés. */
export function titularEdadYSexo(
  hombres: readonly number[],
  mujeres: readonly number[],
  edades: readonly number[],
  frase: (mayor: 'mujeres' | 'hombres', menor: 'mujeres' | 'hombres') => string,
  { cola = '', porGrupos = false }: { readonly cola?: string; readonly porGrupos?: boolean } = {},
): Titular {
  for (const [a, b, mayor, menor] of [
    [mujeres, hombres, 'mujeres', 'hombres'],
    [hombres, mujeres, 'hombres', 'mujeres'],
  ] as const) {
    const edad = edadDesdeLaQueSupera(a, b, edades);
    if (edad === undefined) continue;
    return edad === 'siempre'
      ? `En todos los grupos de edad, ${frase(mayor, menor)}${cola}`
      : `${porGrupos ? 'En todos los grupos de edad desde los' : 'A partir de los'} ${String(edad)} años, ${frase(mayor, menor)}${cola}`;
  }
  return undefined;
}

/** Todas las series tienen el mismo signo en el último año que comparten. */
export function signoComunUltimoAnio(
  series: readonly Puntos[],
): { readonly anio: number; readonly signo: 'negativo' | 'positivo' } | undefined {
  const anio = Math.min(...series.map((s) => s.at(-1)?.anio ?? 0));
  const signos = series.map((s) => signo(valorEn(s, anio) ?? 0));
  if (signos.every((s) => s < 0)) return { anio, signo: 'negativo' };
  if (signos.every((s) => s > 0)) return { anio, signo: 'positivo' };
  return undefined;
}

/** Variación relativa entre el primer año y el último, sin signo: «26,8 %». */
export function variacionEnTexto(puntos: Puntos, decimales = 0): string {
  const { primero, ultimo } = extremos(puntos);
  return formatearPorcentaje(Math.abs(ultimo.valor / primero.valor - 1), { decimales });
}

/** «Entre 2008 y 2025, los afiliados pasan de 15,1 a 18,6 millones y el resto, de 1,7 a 3,0». */
export function titularPasan(
  a: { readonly nombre: string; readonly puntos: Puntos },
  b: { readonly nombre: string; readonly puntos: Puntos },
  valor: (v: number) => string,
  unidad: string,
): Titular {
  if (a.puntos.length < 2 || b.puntos.length < 2) return undefined;
  const ea = extremos(a.puntos);
  const eb = extremos(b.puntos);
  if (ea.primero.anio !== eb.primero.anio || ea.ultimo.anio !== eb.ultimo.anio) return undefined;
  return `Entre ${String(ea.primero.anio)} y ${String(ea.ultimo.anio)}, ${a.nombre} pasan de ${valor(ea.primero.valor)} a ${valor(ea.ultimo.valor)} ${unidad} y ${b.nombre}, de ${valor(eb.primero.valor)} a ${valor(eb.ultimo.valor)}`;
}

/**
 * Parámetro legal en meses que solo sube: «La edad ordinaria sube de 65 a 67 años entre 2012 y 2027»
 * (del último año con el valor inicial al primero con el final).
 */
export function titularCalendario(sujeto: string, puntos: Puntos): Titular {
  if (puntos.length < 2) return undefined;
  const { primero, ultimo } = extremos(puntos);
  if (ultimo.valor <= primero.valor) return undefined;
  if (puntos.some((p, i) => i > 0 && p.valor < (puntos[i - 1]?.valor ?? 0))) return undefined;
  const desde = puntos.findLast((p) => p.valor === primero.valor)?.anio ?? primero.anio;
  const hasta = puntos.find((p) => p.valor === ultimo.valor)?.anio ?? ultimo.anio;
  const enAnios = primero.valor % 12 === 0 && ultimo.valor % 12 === 0;
  const de = enAnios ? formatearNumero(primero.valor / 12) : formatearDuracion(primero.valor);
  return `${sujeto} sube de ${de} a ${formatearDuracion(ultimo.valor)} entre ${String(desde)} y ${String(hasta)}`;
}

/** Cómo se nombra la proyección de la Comisión Europea en los titulares. */
export const AGEING = 'el Ageing Report de la Comisión Europea';

interface SerieIndice {
  readonly puntos: Puntos;
  /** Quién da la cifra: «el modelo M3». */
  readonly segun: string;
}

/**
 * «Entre 2026 y 2050, las pensiones suben un 49,5 % según el modelo M3 y los pensionistas, un 48,5 %
 * según el Ageing Report…». Las dos series son índices con base en su primer año.
 */
export function titularIndices(
  a: SerieIndice & { readonly nombre: string },
  b: SerieIndice & { readonly nombre?: string },
  { singular = false }: { readonly singular?: boolean } = {},
): Titular {
  const base = a.puntos[0];
  const fin = a.puntos.at(-1);
  const otro = fin === undefined ? undefined : valorEn(b.puntos, fin.anio);
  if (base === undefined || fin === undefined || otro === undefined) return undefined;
  const sentido = signo(fin.valor - base.valor);
  if (sentido === 0 || sentido !== signo(otro - base.valor)) return undefined;
  const cambio = (v: number) => formatearPorcentaje(Math.abs(v / base.valor - 1), { decimales: 1 });
  const verbo = `${sentido > 0 ? 'sube' : 'baja'}${singular ? '' : 'n'}`;
  const segundo = b.nombre === undefined ? '' : `${b.nombre}, `;
  return `Entre ${String(base.anio)} y ${String(fin.anio)}, ${a.nombre} ${verbo} un ${cambio(fin.valor)} según ${a.segun} y ${segundo}un ${cambio(otro)} según ${b.segun}`;
}

/**
 * «Desde 2000, la pensión media sube un 56,6 % por encima de los precios y el salario medio baja un
 * 0,5 %»: dos índices reales con la misma base y el mismo último año.
 */
export function titularIndicesReales(
  a: { readonly nombre: string; readonly puntos: Puntos },
  b: { readonly nombre: string; readonly puntos: Puntos },
): Titular {
  if (a.puntos.length < 2 || b.puntos.length < 2) return undefined;
  const ea = extremos(a.puntos);
  const eb = extremos(b.puntos);
  if (ea.primero.anio !== eb.primero.anio || ea.ultimo.anio !== eb.ultimo.anio) return undefined;
  if (ea.ultimo.valor <= ea.primero.valor || ea.ultimo.valor <= eb.ultimo.valor) return undefined;
  const verbo = eb.ultimo.valor >= eb.primero.valor ? 'sube' : 'baja';
  return `Desde ${String(ea.primero.anio)}, ${a.nombre} sube un ${variacionEnTexto(a.puntos, 1)} por encima de los precios y ${b.nombre} ${verbo} un ${variacionEnTexto(b.puntos, 1)}`;
}

/** «En 2025, la tasa de riesgo de pobreza de los mayores es la más baja de los cinco grupos de edad». */
export function titularPuestoDelGrupo(
  sujeto: string,
  anio: number,
  propio: number,
  todos: readonly number[],
  escribir: (v: number) => string,
): Titular {
  const puesto = puestoEntre(propio, todos, escribir, 'grupos de edad');
  return puesto === undefined ? undefined : `En ${String(anio)}, ${sujeto} es ${puesto}`;
}

/** Porcentaje de un grupo de edad en dos años. */
export interface CambioDeGrupo {
  /** Con mayúscula: «De 30 a 44 años». */
  readonly nombre: string;
  readonly antes: number;
  readonly despues: number;
}

/**
 * «Entre 2005 y 2025, residir en vivienda propia baja del 61,9 % al 44,9 % de 30 a 44 años y del 88,2 %
 * al 87,6 % desde los 65 años». Solo si baja en los dos grupos y más en el primero.
 */
export function titularCaidaPorEdad(
  sujeto: string,
  [desde, hasta]: readonly [number, number],
  mas: CambioDeGrupo,
  menos: CambioDeGrupo,
  valor: (v: number) => string,
): Titular {
  const caida = (g: CambioDeGrupo) => g.antes - g.despues;
  if (caida(menos) <= 0 || caida(mas) <= caida(menos)) return undefined;
  const tramo = (g: CambioDeGrupo) => `del ${valor(g.antes)} al ${valor(g.despues)} ${g.nombre}`;
  return `Entre ${String(desde)} y ${String(hasta)}, ${sujeto} baja ${tramo(mas)} y ${tramo(menos)}`;
}

/** Datos que necesitan los titulares de la revalorización frente al IPC. */
interface Balance {
  readonly desde: number;
  readonly hasta: number;
  readonly encima: readonly number[];
  readonly debajo: readonly number[];
  readonly revalorizacion: Puntos;
  readonly precios: Puntos;
  readonly diferencia: number;
}

/**
 * «Desde 2011, la revalorización supera al IPC medio en 8 de los 15 años, pero en el conjunto queda por
 * debajo». Solo si las dos partes se cumplen.
 */
export function titularRevalorizacion(b: Balance): Titular {
  if (b.encima.length === 0 || b.debajo.length === 0 || b.diferencia >= 0) return undefined;
  const anios = b.hasta - b.desde + 1;
  return `Desde ${String(b.desde)}, la revalorización supera al IPC medio en ${String(b.encima.length)} de los ${String(anios)} años, pero en el conjunto queda por debajo`;
}

/** «Entre 2010 y 2025, los precios suben un 35,0 % y la revalorización acumulada, un 28,8 %». */
export function titularAcumulado(b: Balance): Titular {
  if (b.diferencia >= 0 || (b.revalorizacion.at(-1)?.valor ?? 0) <= 100) return undefined;
  return `Entre ${String(b.desde - 1)} y ${String(b.hasta)}, los precios suben un ${variacionEnTexto(b.precios, 1)} y la revalorización acumulada, un ${variacionEnTexto(b.revalorizacion, 1)}`;
}

/** Lo máximo que cubre el Fondo de Reserva en la proyección, en meses de gasto (fase UX10). */
export function titularCoberturaDelFondo(maximo: PuntoAnual, segun: string): string {
  return `El Fondo de Reserva cubre como máximo ${formatearNumero(maximo.valor, { decimales: 1 })} meses de gasto en pensiones, en ${String(maximo.anio)}, según ${segun}`;
}
