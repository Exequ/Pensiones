/**
 * Línea de vida de «Calcula tu pensión» (fase UX6, propuesta G6): nacer, empezar a cotizar y jubilarse (o el
 * hecho causante de la incapacidad), con los meses cotizados en proporción. Lógica pura: usa la misma carrera
 * que recibe el motor (`carreraSimple` o los tramos ya analizados), no calcula nada de la pensión.
 */
import type { Carrera } from '../../engine/jubilacion/tipos.ts';
import { leerEntero, leerNumero } from './lectura.ts';
import { absoluto, carreraSimple, leerFechasFormulario, type MesAnio } from './mapeador.ts';
import type { FormularioTuPension } from './tipos.ts';
import type { ResultadoTramos } from './tramos.ts';

export interface SegmentoVida {
  /** Posición y ancho, en % de la línea (de cero a cien). */
  readonly desde: number;
  readonly ancho: number;
}

export interface LineaDeVida {
  readonly nacimiento: MesAnio;
  readonly inicio: MesAnio;
  readonly fin: MesAnio;
  /** Posición del inicio de la cotización, en %. */
  readonly posicionInicio: number;
  readonly segmentos: readonly SegmentoVida[];
  /** Meses distintos cotizados entre el inicio y el final. */
  readonly mesesCotizados: number;
}

const deClave = (clave: string): number => {
  const [anio = '', mes = ''] = clave.split('-');
  return absoluto(Number(anio), Number(mes));
};

function carreraDe(
  f: FormularioTuPension,
  fin: MesAnio,
  analisis: ResultadoTramos | undefined,
): Carrera | undefined {
  if (f.tipoCarrera === 'tramos') return analisis?.carrera;
  const mes = leerEntero(f.inicioMes);
  const anio = leerEntero(f.inicioAnio);
  const lagunas = leerEntero(f.mesesSinCotizar);
  if (
    mes === undefined ||
    mes < 1 ||
    mes > 12 ||
    anio === undefined ||
    f.inicioAnio.trim().length !== 4 ||
    lagunas === undefined ||
    lagunas < 0
  ) {
    return undefined;
  }
  const meses = absoluto(fin.anio, fin.mes) - absoluto(anio, mes);
  if (meses <= lagunas) return undefined;
  // La base no cambia la línea: con el campo aún vacío se dibuja igual.
  return carreraSimple(
    { anio, mes },
    fin,
    leerNumero(f.baseMensual) ?? 0,
    lagunas,
    f.ubicacionLagunas,
  );
}

/** Línea de vida del formulario, o `undefined` mientras falte alguna fecha o no estén en orden. */
export function lineaDeVida(
  f: FormularioTuPension,
  analisis: ResultadoTramos | undefined,
): LineaDeVida | undefined {
  if (f.prestacion !== 'jubilacion' && f.prestacion !== 'incapacidad') return undefined;
  const { nacimiento, jubilacion: fin } = leerFechasFormulario(f);
  if (!nacimiento || !fin) return undefined;
  const nace = absoluto(nacimiento.anio, nacimiento.mes);
  const termina = absoluto(fin.anio, fin.mes);
  const carrera = carreraDe(f, fin, analisis);
  if (!carrera || termina <= nace) return undefined;
  // Periodos [desde, hasta) recortados a la vida dibujada, en orden y sin solapes.
  const periodos: [number, number][] = [];
  for (const [desde, hasta] of carrera
    .map((p): [number, number] => [
      Math.max(deClave(p.desde), nace),
      Math.min(deClave(p.hasta) + 1, termina),
    ])
    .filter(([a, b]) => b > a)
    .sort(([a], [b]) => a - b)) {
    const previo = periodos.at(-1);
    if (previo && desde <= previo[1]) previo[1] = Math.max(previo[1], hasta);
    else periodos.push([desde, hasta]);
  }
  const primero = periodos[0]?.[0];
  if (primero === undefined || primero <= nace) return undefined;
  const porcentaje = (meses: number) => (meses / (termina - nace)) * 100;
  return {
    nacimiento,
    inicio: { anio: Math.floor(primero / 12), mes: (primero % 12) + 1 },
    fin,
    posicionInicio: porcentaje(primero - nace),
    segmentos: periodos.map(([a, b]) => ({
      desde: porcentaje(a - nace),
      ancho: porcentaje(b - a),
    })),
    mesesCotizados: periodos.reduce((total, [a, b]) => total + b - a, 0),
  };
}
