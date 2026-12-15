/**
 * Datos de la página «Cobrado frente a cotizado» (fase R13). Único módulo de la página que importa
 * ficheros de /data (`FICHEROS_COBRADO_COTIZADO`). Solo lee y valida: ninguna medida se calcula en
 * el navegador; todas salen de las salidas de M7 o de la publicación de Devesa et al. (2025).
 */
import resultadosJson from '../../../data/proyecciones/m7-resultados.json';
import variantesJson from '../../../data/proyecciones/m7-variantes.json';
import contrasteFdeaJson from '../../../data/proyecciones/m7-contraste-fdea.json';
import tema9Json from '../../../data/proyecciones/m7-contraste-tema9.json';
import noCotizadoJson from '../../../data/proyecciones/m7-no-cotizado.json';
import pncJson from '../../../data/parametros/pnc-importe-anual.json';
import m7bResumenJson from '../../../data/proyecciones/m7b-resumen.json';
import m7bSensibilidadJson from '../../../data/proyecciones/m7b-sensibilidad-g.json';
import baseMaximaJson from '../../../data/parametros/base-maxima-incremento-futuro.json';
import pensionMaximaJson from '../../../data/parametros/pension-maxima-incremento-futuro.json';
import devesaJson from '../../../data/sistema/fdea-devesa-2025.json';
import ejecucionJson from '../../../data/sistema/presupuesto-ss-ejecucion.json';
import {
  ArchivoDatos,
  ArchivoSalidaM7,
  ArchivoTabla,
  Dato,
  type Dato as DatoTipo,
} from '../../engine/esquema-datos';
import { leerFilasNoCotizado, type FilaNoCotizado } from '../../engine/no-cotizado';
import {
  leerFilasM7,
  leerFilasM7b,
  leerFilasSensibilidadG,
  leerFilasTema9,
  resumenTema9,
  type FilaM7,
  type FilaM7b,
  type FilaSensibilidadG,
  type FilaTema9,
  type Persona,
  type ResumenTema9,
  type Sexo,
  type TipoCotizacion,
  type Viudedad,
} from '../../engine/cobrado-cotizado';

/** Variante de la viudedad del porcentaje alto (M7, `m7-variantes`): solo TIR. */
export interface VarianteViudedad {
  readonly persona: Persona;
  readonly sexo: Sexo;
  readonly tipoCotizacion: TipoCotizacion;
  readonly tirJub: number;
  readonly tirApriori: number;
}

/** Cociente de M7 con los tipos de descuento de Devesa et al. (`m7-contraste-fdea`). */
export interface FilaContrasteFdea {
  readonly persona: string;
  readonly sexo: string;
  readonly dosTipos: number;
  readonly mismoTipo: number;
}

export interface Devesa {
  readonly fdea: number;
  readonly fdeaContributivo: number;
  readonly fdeaMismoTipo: number;
  readonly fdeaContributivoMismoTipo: number;
  /** Fracciones (0,0363 = 3,63 %). */
  readonly tir: number;
  readonly tirContributiva: number;
  readonly descuentoCotizaciones: number;
  readonly descuentoPensiones: number;
  readonly altas: number;
  readonly datos: readonly DatoTipo[];
}

/** La cohorte de 2001 frente a la de 1961 (M7b: `m7b-resumen` y `m7b-sensibilidad-g`). */
export interface DatosJoven {
  readonly filas: readonly FilaM7b[];
  readonly sensibilidad: readonly FilaSensibilidadG[];
  /** Cohorte de M7 (la que se jubila en 2026) y cohorte de M7b (la que empieza a cotizar en 2026). */
  readonly cohorteAnterior: number;
  readonly cohorteNueva: number;
  readonly anioAlta: number;
  readonly anioJubilacion: number;
  /** Crecimiento real de los salarios y IPC del escenario (fracciones) y último año de M2 y M4. */
  readonly g: number;
  readonly ipc: number;
  readonly anioUltimoM2M4: number;
  readonly datoResumen: DatoTipo;
  readonly datoSensibilidad: DatoTipo;
  /** Datos de la ley (base máxima y pensión máxima futuras) con su localización normativa. */
  readonly datosNormas: readonly DatoTipo[];
  readonly localizacionBaseMaxima: string;
  readonly localizacionPensionMaxima: string;
}

/** El dinero no cotizado de la cohorte de 1961 frente a la pensión no contributiva (fase RN: `m7-no-cotizado`). */
export interface DatosNoCotizado {
  readonly filas: readonly FilaNoCotizado[];
  readonly cohorte: number;
  /** Año del importe de la pensión no contributiva (el de los euros constantes de M7). */
  readonly anioPnc: number;
  readonly pncImporteAnual: number;
  /** Tipos de descuento reales del modelo, como fracciones. */
  readonly tiposDescuento: readonly number[];
  readonly dato: DatoTipo;
  /** `Dato` del importe de la pensión no contributiva en la norma de revalorización. */
  readonly datoPnc: DatoTipo;
}

export interface DatosCobrado {
  readonly joven: DatosJoven;
  readonly noCotizado: DatosNoCotizado;
  readonly filas: readonly FilaM7[];
  readonly tiposDescuento: readonly number[];
  readonly confianza: DatoTipo['confidence'];
  /** Parámetros del LEEME de M7 por id (porcentaje de viudedad, año de los euros…). */
  readonly parametro: (id: string) => number;
  readonly variantesViudedad: readonly VarianteViudedad[];
  readonly contrasteFdea: readonly FilaContrasteFdea[];
  readonly tema9: { readonly filas: readonly FilaTema9[]; readonly resumen: ResumenTema9 };
  readonly toleranciaTema9: number;
  readonly devesa: Devesa;
  /** `Dato` de cada salida de M7, para `SourceLine`. */
  readonly datoM7: DatoTipo;
  readonly datoVariantes: DatoTipo;
  readonly datoContrasteFdea: DatoTipo;
  readonly datoTema9: DatoTipo;
  /** Ejecución del presupuesto de la Seguridad Social: el peso de la jubilación en el tipo imputable. */
  readonly datoEjecucion: DatoTipo;
}

function datoDeSalida(archivo: ArchivoSalidaM7, periodo: string): DatoTipo {
  return Dato.parse({
    value: archivo.filas.length,
    unit: 'filas de la tabla',
    period: periodo,
    source: archivo.source,
    fetchedAt: archivo.fetchedAt,
    confidence: archivo.confidence,
    naturaleza: archivo.naturaleza,
    notes: `Salida del modelo M7, ejecutada el ${archivo.origen.ejecutadoEl}; ${archivo.escenario.literal}`,
  });
}

function registro(archivo: ArchivoSalidaM7): Record<string, string | number>[] {
  return archivo.filas.map((fila) => {
    const r: Record<string, string | number> = {};
    archivo.columnas.forEach((c, j) => {
      const v = fila[j];
      if (v !== undefined) r[c.id] = v;
    });
    return r;
  });
}

const numero = (v: string | number | undefined): number => {
  if (typeof v !== 'number') throw new Error('Celda numérica esperada en una salida de M7');
  return v;
};

/** `Dato` de la ejecución del presupuesto (fuente de los pesos del tipo imputable de M7). */
function datoDeEjecucion(): DatoTipo {
  const tabla = ArchivoTabla.parse(ejecucionJson);
  const ultimo = tabla.origenes?.at(-1)?.period;
  if (ultimo === undefined) throw new Error('La ejecución del presupuesto no tiene orígenes');
  return Dato.parse({
    value: tabla.filas,
    unit: 'filas de la tabla',
    period: ultimo,
    source: tabla.source,
    fetchedAt: tabla.fetchedAt,
    confidence: tabla.confidence,
  });
}

/** `Dato` del importe íntegro de la pensión no contributiva del año indicado. */
function datoPnc(anio: number): DatoTipo {
  const archivo = ArchivoDatos.parse(pncJson);
  const dato = archivo.data?.find((d) => d.id === String(anio));
  if (dato === undefined) throw new Error(`Falta el importe de la PNC de ${String(anio)}`);
  const { id: _id, ...resto } = dato;
  return resto;
}

function datosNoCotizado(): DatosNoCotizado {
  const archivo = ArchivoSalidaM7.parse(noCotizadoJson);
  const filas = leerFilasNoCotizado(archivo.columnas, archivo.filas);
  const parametro = (id: string): number => {
    const v = archivo.parametros.find((p) => p.id === id)?.valor;
    if (v === undefined) throw new Error(`m7-no-cotizado no tiene el parámetro «${id}»`);
    return v;
  };
  const cohortes = new Set(filas.map((f) => f.cohorte));
  const [cohorte] = [...cohortes];
  if (cohortes.size !== 1 || cohorte === undefined)
    throw new Error('m7-no-cotizado debe tener una sola cohorte');
  const anioPnc = parametro('pnc-anio');
  const pncImporteAnual = parametro('pnc-importe-anual');
  const dato = datoPnc(anioPnc);
  if (dato.value !== pncImporteAnual)
    throw new Error('El importe de la PNC de la salida de M7 no coincide con el de los datos');
  return {
    filas,
    cohorte,
    anioPnc,
    pncImporteAnual,
    tiposDescuento: archivo.tiposDescuento,
    dato: datoDeSalida(archivo, String(parametro('anio-euros'))),
    datoPnc: dato,
  };
}

let cache: DatosCobrado | undefined;

/** Carga y valida los datos de la página (una sola vez). */
export function datosCobrado(): DatosCobrado {
  if (cache) return cache;
  const resultados = ArchivoSalidaM7.parse(resultadosJson);
  const variantes = ArchivoSalidaM7.parse(variantesJson);
  const fdea = ArchivoSalidaM7.parse(contrasteFdeaJson);
  const tema9 = ArchivoSalidaM7.parse(tema9Json);
  const devesa = ArchivoDatos.parse(devesaJson);
  const resumenM7b = ArchivoSalidaM7.parse(m7bResumenJson);
  const sensibilidadM7b = ArchivoSalidaM7.parse(m7bSensibilidadJson);
  const baseMaxima = ArchivoDatos.parse(baseMaximaJson);
  const pensionMaxima = ArchivoDatos.parse(pensionMaximaJson);

  const filas = leerFilasM7(resultados.columnas, resultados.filas);
  const parametros = new Map(resultados.parametros.map((p) => [p.id, p.valor]));
  const parametro = (id: string): number => {
    const v = parametros.get(id);
    if (v === undefined) throw new Error(`M7 no tiene el parámetro «${id}»`);
    return v;
  };
  const anioJubilacion = String(parametro('anio-euros'));

  const variantesViudedad: VarianteViudedad[] = registro(variantes)
    .filter(
      (r) =>
        String(r['variante']).startsWith('viudedad del') &&
        r['mortalidad'] === 'ine_cohorte' &&
        r['viudedad'] === 'si',
    )
    .map((r) => ({
      persona: r['persona'] as Persona,
      sexo: r['sexo'] as Sexo,
      tipoCotizacion: r['tipo_cotizacion'] as TipoCotizacion,
      tirJub: numero(r['tir_jub']),
      tirApriori: numero(r['tir_apriori']),
    }));

  const contrasteFdea: FilaContrasteFdea[] = registro(fdea).map((r) => ({
    persona: String(r['persona']),
    sexo: String(r['sexo']),
    dosTipos: numero(r['fdea_a_la_jubilacion_dos_tipos']),
    mismoTipo: numero(r['fdea_a_la_jubilacion_2_24_en_ambos']),
  }));

  const filasTema9 = leerFilasTema9(tema9.columnas, tema9.filas);
  if (tema9.contraste === undefined)
    throw new Error('El contraste con el tema 9 no tiene tolerancia');

  const porId = new Map((devesa.data ?? []).map((d) => [d.id, d]));
  const datoDevesa = (id: string): DatoTipo => {
    const d = porId.get(id);
    if (d === undefined) throw new Error(`Devesa et al. (2025): falta el dato «${id}»`);
    const { id: _id, ...resto } = d;
    return resto;
  };
  const valor = (id: string): number => numero(datoDevesa(id).value);
  const ids = [
    'fdea-altas-2023',
    'fdea-contributivo-altas-2023',
    'fdea-altas-2023-mismo-tipo',
    'fdea-contributivo-altas-2023-mismo-tipo',
    'tir-real-altas-2023',
    'tir-real-contributivo-altas-2023',
    'tipo-descuento-cotizaciones',
    'tipo-descuento-pensiones',
    'altas-jubilacion-2023-muestra',
  ];
  const PORCIENTO = 100;

  const parametroM7b = (id: string): number => {
    const v = resumenM7b.parametros.find((p) => p.id === id)?.valor;
    if (v === undefined) throw new Error(`M7b no tiene el parámetro «${id}»`);
    return v;
  };
  const primeraNorma = (a: ArchivoDatos): { dato: DatoTipo; localizacion: string } => {
    const primero = a.data?.[0];
    if (primero === undefined) throw new Error(`${a.id}: sin datos`);
    const { id: _id, ...resto } = primero;
    return { dato: resto, localizacion: resto.location ?? '' };
  };
  const normaBase = primeraNorma(baseMaxima);
  const normaPension = primeraNorma(pensionMaxima);
  const cohortesM7b = [
    ...new Set(leerFilasM7b(resumenM7b.columnas, resumenM7b.filas).map((f) => f.cohorte)),
  ].sort();
  const [cohorteAnterior, cohorteNueva] = cohortesM7b;
  if (cohorteAnterior === undefined || cohorteNueva === undefined || cohortesM7b.length !== 2)
    throw new Error('m7b-resumen debe tener dos cohortes');
  const nacimientoM7b = parametroM7b('anio-nacimiento');
  if (nacimientoM7b !== cohorteNueva)
    throw new Error('m7b-resumen: la cohorte nueva no es la del LEEME');
  const joven: DatosJoven = {
    filas: leerFilasM7b(resumenM7b.columnas, resumenM7b.filas),
    sensibilidad: leerFilasSensibilidadG(sensibilidadM7b.columnas, sensibilidadM7b.filas),
    cohorteAnterior,
    cohorteNueva,
    anioAlta: nacimientoM7b + parametroM7b('edad-alta'),
    anioJubilacion: nacimientoM7b + parametroM7b('edad-jubilacion'),
    g: parametroM7b('crecimiento-real-g'),
    ipc: parametroM7b('ipc-escenario'),
    anioUltimoM2M4: parametroM7b('anio-ultimo-m2-m4'),
    datoResumen: datoDeSalida(resumenM7b, String(parametroM7b('anio-euros'))),
    datoSensibilidad: datoDeSalida(sensibilidadM7b, String(parametroM7b('anio-euros'))),
    datosNormas: [normaBase.dato, normaPension.dato],
    localizacionBaseMaxima: normaBase.localizacion,
    localizacionPensionMaxima: normaPension.localizacion,
  };

  cache = {
    joven,
    noCotizado: datosNoCotizado(),
    filas,
    tiposDescuento: resultados.tiposDescuento,
    confianza: resultados.confidence,
    parametro,
    variantesViudedad,
    contrasteFdea,
    tema9: { filas: filasTema9, resumen: resumenTema9(filasTema9) },
    toleranciaTema9: tema9.contraste.toleranciaPuntos,
    devesa: {
      fdea: valor('fdea-altas-2023'),
      fdeaContributivo: valor('fdea-contributivo-altas-2023'),
      fdeaMismoTipo: valor('fdea-altas-2023-mismo-tipo'),
      fdeaContributivoMismoTipo: valor('fdea-contributivo-altas-2023-mismo-tipo'),
      tir: valor('tir-real-altas-2023') / PORCIENTO,
      tirContributiva: valor('tir-real-contributivo-altas-2023') / PORCIENTO,
      descuentoCotizaciones: valor('tipo-descuento-cotizaciones') / PORCIENTO,
      descuentoPensiones: valor('tipo-descuento-pensiones') / PORCIENTO,
      altas: valor('altas-jubilacion-2023-muestra'),
      datos: ids.map(datoDevesa),
    },
    datoM7: datoDeSalida(resultados, anioJubilacion),
    datoVariantes: datoDeSalida(variantes, anioJubilacion),
    datoContrasteFdea: datoDeSalida(fdea, anioJubilacion),
    datoTema9: datoDeSalida(tema9, anioJubilacion),
    datoEjecucion: datoDeEjecucion(),
  };
  return cache;
}

/** Variante de la viudedad para una persona, sexo y tipo; `undefined` si M7 no la tiene. */
export function varianteViudedad(
  d: DatosCobrado,
  persona: Persona,
  sexo: Sexo,
  tipo: TipoCotizacion,
): VarianteViudedad | undefined {
  return d.variantesViudedad.find(
    (v) => v.persona === persona && v.sexo === sexo && v.tipoCotizacion === tipo,
  );
}

export type { Viudedad };
