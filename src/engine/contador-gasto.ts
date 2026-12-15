/**
 * Contador de gasto público (fase RCG): cuánto se ha gastado desde el comienzo del mes en curso si el
 * gasto de un año se repartiera por igual entre todos los segundos de ese año. Lógica pura, sin React
 * ni DOM.
 *
 * Definiciones:
 * - Ritmo (euros por segundo) = gasto anual del año del dato ÷ segundos de ese año. Los segundos del
 *   año son los transcurridos entre las 00:00 del 1 de enero y las 00:00 del 1 de enero siguiente, hora
 *   de Madrid. El año tiene los mismos segundos que los días del calendario por 86.400, porque el
 *   cambio de marzo (una hora menos) y el de octubre (una hora más) caen en el mismo año.
 * - Valor mostrado = ritmo × segundos transcurridos desde las 00:00 del día 1 del mes en curso, hora de
 *   Madrid (Europe/Madrid). Los segundos son los realmente transcurridos: el mes del cambio de hora de
 *   marzo tiene una hora menos y el de octubre, una hora más.
 * - Se pone a cero a las 00:00 del día 1 de cada mes, hora de Madrid.
 * - Los instantes se pasan en milisegundos desde la época (como `Date.now()`), para poder probarlos con
 *   un reloj falso.
 */

/** Zona horaria con la que se cuentan los meses y los años. */
export const ZONA_HORARIA = 'Europe/Madrid';

const MS_POR_SEGUNDO = 1000;
const MS_POR_HORA = 3_600_000;
const EUROS_POR_MILLON = 1_000_000;

interface PartesLocales {
  readonly anio: number;
  /** De 1 a 12. */
  readonly mes: number;
  readonly dia: number;
  readonly hora: number;
  readonly minuto: number;
  readonly segundo: number;
}

const FORMATO_PARTES = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONA_HORARIA,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** Fecha y hora de un instante en la zona horaria de Madrid. */
export function partesEnMadrid(instante: number): PartesLocales {
  const partes = FORMATO_PARTES.formatToParts(new Date(instante));
  const campo = (tipo: Intl.DateTimeFormatPartTypes): number => {
    const parte = partes.find((p) => p.type === tipo);
    if (parte === undefined) throw new Error(`Falta «${tipo}» en la fecha de ${instante}`);
    return Number(parte.value);
  };
  return {
    anio: campo('year'),
    mes: campo('month'),
    dia: campo('day'),
    hora: campo('hour'),
    minuto: campo('minute'),
    segundo: campo('second'),
  };
}

/**
 * Instante de las 00:00 del día 1 del mes indicado (de 1 a 12), hora de Madrid. Madrid está una hora
 * (invierno) o dos (verano) por delante de UTC; se prueba cada una y se queda con la que da las 00:00.
 */
export function inicioDeMes(anio: number, mes: number): number {
  if (!Number.isInteger(anio) || !Number.isInteger(mes) || mes < 1 || mes > 12) {
    throw new RangeError(`Mes no válido: ${anio}-${mes}`);
  }
  const medianocheUtc = Date.UTC(anio, mes - 1, 1);
  for (const desfase of [2, 1]) {
    const candidato = medianocheUtc - desfase * MS_POR_HORA;
    const p = partesEnMadrid(candidato);
    if (
      p.anio === anio &&
      p.mes === mes &&
      p.dia === 1 &&
      p.hora === 0 &&
      p.minuto === 0 &&
      p.segundo === 0
    ) {
      return candidato;
    }
  }
  throw new Error(`No se encuentra la medianoche de ${anio}-${mes} en ${ZONA_HORARIA}`);
}

/** Instante de las 00:00 del día 1 del mes en que cae el instante dado, hora de Madrid. */
export function inicioDelMesEnCurso(instante: number): number {
  const p = partesEnMadrid(instante);
  return inicioDeMes(p.anio, p.mes);
}

/** Instante de las 00:00 del día 1 del mes siguiente al del instante dado, hora de Madrid. */
export function inicioDelMesSiguiente(instante: number): number {
  const p = partesEnMadrid(instante);
  return p.mes === 12 ? inicioDeMes(p.anio + 1, 1) : inicioDeMes(p.anio, p.mes + 1);
}

/** Segundos reales de un año del calendario, hora de Madrid: 31.536.000, o 31.622.400 si es bisiesto. */
export function segundosDelAnio(anio: number): number {
  if (!Number.isInteger(anio)) throw new RangeError(`Año no válido: ${anio}`);
  return (inicioDeMes(anio + 1, 1) - inicioDeMes(anio, 1)) / MS_POR_SEGUNDO;
}

/** Segundos realmente transcurridos desde las 00:00 del día 1 del mes en curso (hora de Madrid). */
export function segundosDesdeInicioDeMes(instante: number): number {
  return (instante - inicioDelMesEnCurso(instante)) / MS_POR_SEGUNDO;
}

/**
 * Ritmo del gasto en euros por segundo: gasto anual (en millones de euros) del año `anioDato` entre los
 * segundos de ese año.
 */
export function eurosPorSegundo(gastoAnualMillones: number, anioDato: number): number {
  if (!Number.isFinite(gastoAnualMillones) || gastoAnualMillones < 0) {
    throw new RangeError(`El gasto anual ha de ser un número no negativo: ${gastoAnualMillones}`);
  }
  return (gastoAnualMillones * EUROS_POR_MILLON) / segundosDelAnio(anioDato);
}

/**
 * Euros gastados desde las 00:00 del día 1 del mes en curso hasta `instante`, al ritmo del año del
 * dato. Vale cero en el primer instante del mes y crece hasta el último segundo.
 */
export function gastoDesdeInicioDeMes(
  gastoAnualMillones: number,
  anioDato: number,
  instante: number,
): number {
  return eurosPorSegundo(gastoAnualMillones, anioDato) * segundosDesdeInicioDeMes(instante);
}

/** Rótulo del inicio del mes en curso en español («1 de diciembre»), hora de Madrid. */
export function etiquetaInicioDeMes(instante: number): string {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: ZONA_HORARIA,
    day: 'numeric',
    month: 'long',
  }).format(new Date(inicioDelMesEnCurso(instante)));
}
