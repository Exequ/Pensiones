/**
 * Datos del contador de gasto público de la portada (fase RCG). Reúne siete partidas con las mismas
 * reglas: gasto anual del último año con dato, en millones de euros, y las fuentes de cada una.
 *
 * - Pensiones: la suma de las pensiones contributivas de la Seguridad Social, el complemento a mínimos
 *   de esas pensiones, las pensiones de Clases Pasivas y las pensiones no contributivas, del último
 *   ejercicio de la ejecución del presupuesto de la Seguridad Social (los mismos datos que la brecha
 *   contributiva de «Mitos y realidades»). No suma las transferencias del Estado, que financian ese
 *   gasto y no son un gasto más.
 * - Sanidad, Educación, Defensa, Transporte, I+D e Intereses de la deuda: gasto de las Administraciones
 *   Públicas (S13) por función (COFOG, Eurostat), último año con dato de cada serie.
 *
 * Solo lee, valida y suma; el cálculo del contador está en `src/engine/contador-gasto.ts`. Se carga de
 * forma diferida, con el bloque.
 */
import clasesPasivasJson from '../../../data/sistema/clases-pasivas-estado.json';
import cofogJson from '../../../data/internacional/eurostat-cofog-espana.json';
import gruposJson from '../../../data/internacional/eurostat-cofog-grupos-espana.json';
import type { DatoRotulado } from '../../components/fuentes';
import { Dato } from '../../engine/esquema-datos';
import { datoDeArchivo, type PuntoAnual } from '../../engine/series-historicas';
import { CONCEPTO } from '../../modules/historico/datos-financiacion';
import { cargarSerie, memorizar, validarArchivo } from '../../modules/historico/cargar';
import { cifra, datosBrecha } from '../../modules/mitos-y-realidades/datos-brecha';
import { CLASES_PASIVAS, CONCEPTOS_GASTO_BRECHA } from '../../modules/mitos-y-realidades/ids-datos';
import {
  DEFINICIONES,
  DEFINICION_SECTOR,
  DIVISION_DEFENSA,
  DIVISION_EDUCACION,
  DIVISION_SANIDAD,
  GRUPOS_IDI,
  GRUPO_DEUDA,
  GRUPO_TRANSPORTE,
} from './ids';

export type IdPartida =
  'pensiones' | 'sanidad' | 'educacion' | 'defensa' | 'transporte' | 'idi' | 'deuda';

/** Partidas que tienen que verse siempre, en este orden, al principio. */
export const PARTIDAS_OBLIGATORIAS: readonly IdPartida[] = ['pensiones', 'sanidad', 'educacion'];

export interface Partida {
  readonly id: IdPartida;
  readonly nombre: string;
  /** Gasto anual del año del dato, en millones de euros. */
  readonly gastoAnualMillones: number;
  /** Año al que se refiere el gasto. */
  readonly anio: number;
  /** Código de la clasificación COFOG («07», «04.5»…); `null` en pensiones. */
  readonly codigoCofog: string | null;
  /** Descripción corta del perímetro, para la tabla de datos. */
  readonly perimetro: string;
  /** La fuente marca como provisional el año del dato (Eurostat, marca «p»). */
  readonly provisional: boolean;
  readonly datos: readonly DatoRotulado[];
}

export interface ComponentePensiones {
  readonly nombre: string;
  readonly millones: number;
}

export interface DefinicionTexto {
  readonly texto: string;
  readonly dato: Dato;
}

export interface DatosContador {
  readonly partidas: readonly Partida[];
  readonly componentesPensiones: readonly ComponentePensiones[];
  readonly definiciones: {
    readonly sanidad: DefinicionTexto;
    readonly educacion: DefinicionTexto;
    readonly defensa: DefinicionTexto;
    readonly transporte: DefinicionTexto;
    readonly deuda: DefinicionTexto;
    readonly subsectores: DefinicionTexto;
    readonly sector: DefinicionTexto;
    readonly otanPensiones: DefinicionTexto;
  };
  /** Gasto de España en defensa según la OTAN (estimación de 2024, millones de euros) y su `Dato`. */
  readonly otan: { readonly anio: number; readonly millones: number; readonly dato: Dato };
  /** Subfunciones de I+D con su rótulo de la fuente (para la definición de la partida). */
  readonly subfuncionesIdi: readonly { readonly codigo: string; readonly rotulo: string }[];
  /**
   * Importes de I+D (millones de euros, año de la partida I+D) que están también dentro de otras
   * partidas (sanidad, educación, defensa) y el de la investigación básica, que solo cuenta en I+D.
   */
  readonly idiEnOtrasPartidas: {
    readonly anio: number;
    readonly sanidad: number;
    readonly educacion: number;
    readonly defensa: number;
    readonly basica: number;
  };
}

/**
 * Pensiones, Sanidad y Educación tienen que estar, en ese orden, al principio de la lista y con un gasto
 * positivo: sin ellas el contador no se publica (decisión del usuario).
 */
export function comprobarObligatorias(partidas: readonly Partida[]): void {
  PARTIDAS_OBLIGATORIAS.forEach((id, i) => {
    const p = partidas[i];
    if (p?.id !== id) throw new Error(`El contador necesita «${id}» en la posición ${i + 1}`);
    if (!(p.gastoAnualMillones > 0)) throw new Error(`«${id}» no tiene un gasto positivo`);
  });
}

/** «GF0405» → «04.5»; «GF07» → «07». */
export function codigoLegible(codigo: string): string {
  const digitos = codigo.replace(/^GF/, '');
  return digitos.length > 2
    ? `${digitos.slice(0, 2)}.${String(Number(digitos.slice(2)))}`
    : digitos;
}

function ultimoPunto(puntos: readonly PuntoAnual[], etiqueta: string): PuntoAnual {
  const p = puntos[puntos.length - 1];
  if (p === undefined) throw new Error(`La serie «${etiqueta}» no tiene datos`);
  return p;
}

/** Rótulo de la fuente: el título de la serie hasta el código entre paréntesis. */
function rotuloDe(titulo: string, codigo: string): string {
  const i = titulo.indexOf(` (${codigo})`);
  if (i <= 0) throw new Error(`El título «${titulo}» no lleva el código ${codigo}`);
  return titulo.slice(0, i);
}

export const datosContador = memorizar((): DatosContador => {
  const cofog = validarArchivo(cofogJson);
  const grupos = validarArchivo(gruposJson);

  /** Serie de COFOG con su último año, su rótulo y su `Dato` con el rótulo como cita. */
  const serie = (archivo: typeof cofog, codigo: string) => {
    const cargada = cargarSerie(archivo, `gasto-${codigo.toLowerCase()}-es`);
    const rotulo = rotuloDe(cargada.serie.title, codigo);
    const dato: DatoRotulado = {
      ...Dato.parse({
        ...cargada.dato,
        quote: rotulo,
        location: 'Dimensión «cofog99» del conjunto de datos, categoría de ese código',
      }),
      rotulo: `Rótulo del código ${codigo}`,
    };
    // Años con la marca «p» de la fuente, tal como los anota el ETL en las notas de la serie.
    const marcados =
      /provisional\) de la fuente: ([^.]*)\./.exec(cargada.serie.notes ?? '')?.[1] ?? '';
    const provisionales = marcados.split(',').map((a) => Number(a.trim()));
    return { codigo, rotulo, puntos: cargada.puntos, dato, provisionales };
  };
  const cofogPartida = (
    id: IdPartida,
    nombre: string,
    archivo: typeof cofog,
    codigo: string,
    perimetro: string,
  ): Partida => {
    const s = serie(archivo, codigo);
    const ultimo = ultimoPunto(s.puntos, codigo);
    return {
      id,
      nombre,
      gastoAnualMillones: ultimo.valor,
      anio: ultimo.anio,
      codigoCofog: codigoLegible(codigo),
      perimetro,
      provisional: s.provisionales.includes(ultimo.anio),
      datos: [s.dato],
    };
  };

  // Pensiones: los mismos datos que la brecha contributiva (fase RM2b).
  const b = datosBrecha();
  const clasesPasivas = validarArchivo(clasesPasivasJson);
  const cpPensiones = cifra(clasesPasivas, CLASES_PASIVAS.pensiones);
  const LUGAR_GASTOS = 'Ejecución de gastos, detalle del capítulo de transferencias corrientes';
  const LUGAR_NO_CONTRIBUTIVO = `${LUGAR_GASTOS}, bloque de prestaciones no contributivas`;
  const componentesPensiones: readonly ComponentePensiones[] = [
    {
      nombre: 'Pensiones contributivas de la Seguridad Social, sin complemento a mínimos',
      millones: b.brecha.pensionesSeguridadSocial,
    },
    {
      nombre: 'Complemento a mínimos de las pensiones contributivas',
      millones: b.complementoUltimo,
    },
    { nombre: 'Pensiones de Clases Pasivas', millones: b.brecha.pensionesClasesPasivas },
    { nombre: 'Pensiones no contributivas', millones: b.pensionesNoContributivas },
  ];
  const pensiones: Partida = {
    id: 'pensiones',
    nombre: 'Pensiones',
    gastoAnualMillones: componentesPensiones.reduce((a, c) => a + c.millones, 0),
    anio: b.brecha.anio,
    codigoCofog: null,
    perimetro:
      'Pensiones contributivas con complemento a mínimos, Clases Pasivas y pensiones no contributivas',
    provisional: false,
    datos: [
      b.datoFila(CONCEPTO.sumaPensiones, LUGAR_GASTOS),
      b.datoFila(CONCEPTO.complementoMinimos, LUGAR_NO_CONTRIBUTIVO),
      cpPensiones.dato,
      b.datoFila(CONCEPTOS_GASTO_BRECHA.pensionesNoContributivasYMinimos, LUGAR_NO_CONTRIBUTIVO),
    ],
  };

  // I+D: suma de las diez subfunciones en el último año en que están todas.
  const idi = GRUPOS_IDI.map((c) => serie(grupos, c));
  const aniosComunes = idi
    .map((s) => s.puntos.map((p) => p.anio))
    .reduce((a, anios) => a.filter((x) => anios.includes(x)));
  const anioIdi = Math.max(...aniosComunes);
  if (!Number.isFinite(anioIdi))
    throw new Error('Las subfunciones de I+D no coinciden en ningún año');
  const gastoIdi = idi.reduce((suma, s) => {
    const p = s.puntos.find((x) => x.anio === anioIdi);
    if (p === undefined) throw new Error(`Falta ${s.codigo} en ${anioIdi}`);
    return suma + p.valor;
  }, 0);

  const importeIdi = (codigo: string): number => {
    const sub = idi.find((x) => x.codigo === codigo);
    const punto = sub?.puntos.find((x) => x.anio === anioIdi);
    if (punto === undefined) throw new Error(`Falta ${codigo} en ${anioIdi}`);
    return punto.valor;
  };

  const partidas: readonly Partida[] = [
    pensiones,
    cofogPartida(
      'sanidad',
      'Sanidad',
      cofog,
      DIVISION_SANIDAD,
      'Gasto de todas las Administraciones Públicas',
    ),
    cofogPartida(
      'educacion',
      'Educación',
      cofog,
      DIVISION_EDUCACION,
      'Gasto de todas las Administraciones Públicas',
    ),
    cofogPartida(
      'defensa',
      'Defensa',
      cofog,
      DIVISION_DEFENSA,
      'Definición de la COFOG, gasto de todas las Administraciones Públicas',
    ),
    cofogPartida(
      'transporte',
      'Transporte',
      grupos,
      GRUPO_TRANSPORTE,
      'Grupo de transporte de la COFOG, gasto de todas las Administraciones Públicas',
    ),
    {
      id: 'idi',
      nombre: 'I+D',
      gastoAnualMillones: gastoIdi,
      anio: anioIdi,
      codigoCofog: null,
      perimetro:
        'Suma de las subfunciones de I+D de las diez divisiones de la COFOG, gasto de todas las Administraciones Públicas',
      provisional: idi.some((s) => s.provisionales.includes(anioIdi)),
      datos: idi.map((s) => s.dato),
    },
    cofogPartida(
      'deuda',
      'Intereses de la deuda',
      grupos,
      GRUPO_DEUDA,
      'Grupo de operaciones de deuda pública de la COFOG, gasto de todas las Administraciones Públicas',
    ),
  ];

  comprobarObligatorias(partidas);

  const texto = (archivo: typeof cofog, id: string): DefinicionTexto => {
    const d = archivo.data?.find((x) => x.id === id);
    if (d === undefined) throw new Error(`Falta el dato «${id}»`);
    if (typeof d.value !== 'string') throw new Error(`«${id}» no es un texto`);
    return { texto: d.value, dato: datoDeArchivo(archivo, id) };
  };
  const otanDato = datoDeArchivo(grupos, DEFINICIONES.otanCifra);
  const otanCifra = grupos.data?.find((x) => x.id === DEFINICIONES.otanCifra);
  if (otanCifra === undefined || typeof otanCifra.value !== 'number') {
    throw new Error('Falta la cifra de defensa de la OTAN');
  }

  return {
    partidas,
    componentesPensiones,
    definiciones: {
      sanidad: texto(grupos, DEFINICIONES.sanidad),
      educacion: texto(grupos, DEFINICIONES.educacion),
      defensa: texto(grupos, DEFINICIONES.defensa),
      transporte: texto(grupos, DEFINICIONES.transporte),
      deuda: texto(grupos, DEFINICIONES.deuda),
      subsectores: texto(grupos, DEFINICIONES.subsectores),
      sector: texto(cofog, DEFINICION_SECTOR),
      otanPensiones: texto(grupos, DEFINICIONES.otanPensiones),
    },
    otan: { anio: Number(otanCifra.period), millones: otanCifra.value, dato: otanDato },
    idiEnOtrasPartidas: {
      anio: anioIdi,
      sanidad: importeIdi('GF0705'),
      educacion: importeIdi('GF0907'),
      defensa: importeIdi('GF0204'),
      basica: importeIdi('GF0104'),
    },
    subfuncionesIdi: idi.map((s) => ({ codigo: codigoLegible(s.codigo), rotulo: s.rotulo })),
  };
});
