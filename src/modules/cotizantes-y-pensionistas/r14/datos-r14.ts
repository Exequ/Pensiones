/**
 * Datos de los apartados de la fase R14 de «Cotizantes y pensionistas»: serie larga de afiliados por
 * pensión, pensión media de las altas y de las bajas, y afiliados por nacionalidad. Único módulo de
 * estos apartados que importa /data; `FICHEROS_R14` los lista para el test de procedencia. Se carga
 * de forma diferida con los cuerpos de los apartados.
 */
import belCsv from '../../../../data/sistema/mites-bel-pensiones.csv?raw';
import belJson from '../../../../data/sistema/mites-bel-pensiones.json';
import mitesJson from '../../../../data/sistema/mites-series-afiliados-pensiones.json';
import nacionalidadJson from '../../../../data/sistema/afiliados-nacionalidad-pxweb.json';
import poblacionJson from '../../../../data/demografia/poblacion-nacionalidad-ine.json';
import alternativa1Json from '../../../../data/sistema/relacion-afiliados-pensiones-alternativa-1.json';
import {
  afiliadosPorNacionalidad,
  afiliadosPorPensionDiciembreEnero,
  cocienteAnual,
  descomponerPoblacionTasa,
  type FilaNacionalidad,
  type FilaPoblacionTasa,
} from '../../../engine/cotizantes-r14';
import type { Dato } from '../../../engine/esquema-datos';
import {
  datoDeArchivo,
  filasCsv,
  numeroCsv,
  type PuntoAnual,
} from '../../../engine/series-historicas';
import {
  cargarSerie,
  datoDeTabla,
  memorizar,
  validarArchivo,
  validarTabla,
  type SerieCargada,
} from '../../historico/cargar';

export { FICHEROS_R14 } from './ficheros-r14';

/** Diferencia de un año entre dos series de la misma magnitud (fuente larga menos Seguridad Social). */
export interface DiferenciaContraste {
  readonly anio: number;
  readonly diferencia: number;
}

/** Contraste de una serie de las «Principales Series» con la de la Seguridad Social. */
export interface Contraste {
  readonly comunes: number;
  readonly distintos: readonly DiferenciaContraste[];
  readonly datoSeguridadSocial: Dato;
}

/** Clases de pensión del Boletín de Estadísticas Laborales (PEN-10 y PEN-11), con su rótulo. */
export const CLASES_BEL = [
  { clave: 'jubilacion', etiqueta: 'Jubilación' },
  { clave: 'incapacidad-permanente', etiqueta: 'Incapacidad permanente' },
  { clave: 'viudedad', etiqueta: 'Viudedad' },
  { clave: 'orfandad', etiqueta: 'Orfandad' },
  { clave: 'favor-familiar', etiqueta: 'En favor de familiares' },
  { clave: 'total', etiqueta: 'Todas las clases' },
] as const;
export type ClaseBel = (typeof CLASES_BEL)[number]['clave'];

export interface AltasBajasClase {
  readonly mediaAltas: readonly PuntoAnual[];
  readonly mediaBajas: readonly PuntoAnual[];
  readonly numeroAltas: readonly PuntoAnual[];
  readonly numeroBajas: readonly PuntoAnual[];
  /** Pensión media de las altas ÷ pensión media de las bajas (cálculo propio). */
  readonly cociente: readonly PuntoAnual[];
}

export interface DatosR14 {
  readonly ratio: {
    /** Afiliados de diciembre: los de las Principales Series, con el valor de la Seguridad Social donde difieren. */
    readonly afiliados: SerieCargada;
    /** Los afiliados de diciembre tal como los publican las Principales Series. */
    readonly afiliadosMites: readonly PuntoAnual[];
    readonly pensiones: SerieCargada;
    /** Afiliados de diciembre del año t ÷ pensiones de enero del año t+1 (cálculo propio). */
    readonly cociente: readonly PuntoAnual[];
    readonly notas: readonly Dato[];
    readonly contrasteAfiliados: Contraste;
    readonly contrastePensiones: Contraste;
  };
  readonly sustitucion: {
    readonly porClase: Readonly<Record<ClaseBel, AltasBajasClase>>;
    readonly dato: Dato;
    readonly notas: readonly Dato[];
  };
  readonly nacionalidad: {
    readonly total: SerieCargada;
    readonly espanola: SerieCargada;
    readonly filas: readonly FilaNacionalidad[];
    readonly notas: readonly Dato[];
  };
  readonly poblacion: {
    readonly espanola: SerieCargada;
    readonly extranjera: SerieCargada;
    readonly descomposicionEspanola: readonly FilaPoblacionTasa[];
    readonly descomposicionResto: readonly FilaPoblacionTasa[];
  };
  /** `Dato` de una referencia `carpeta/fichero.json#id` de las definiciones de estos apartados. */
  readonly fuente: (referencia: string) => Dato | undefined;
}

function serieBel(
  filas: readonly Record<string, string>[],
  tabla: string,
  concepto: string,
  campo: 'numero_miles' | 'importe_medio_eur_mes',
): PuntoAnual[] {
  return filas
    .filter((f) => f.tabla === tabla && f.tipo_periodo === 'anual' && f.concepto === concepto)
    .flatMap((f) => {
      const v = numeroCsv(f[campo]);
      // El número se publica en miles de pensiones.
      return v === null
        ? []
        : [{ anio: Number(f.periodo), valor: campo === 'numero_miles' ? v * 1000 : v }];
    })
    .sort((a, b) => a.anio - b.anio);
}

export const datosR14 = memorizar((): DatosR14 => {
  const mites = validarArchivo(mitesJson);
  const nacionalidad = validarArchivo(nacionalidadJson);
  const poblacion = validarArchivo(poblacionJson);
  const bel = validarTabla(belJson);
  const filasBel = filasCsv(belCsv);

  const afiliados = cargarSerie(mites, 'afiliados-ultimo-dia-diciembre');
  const pensiones = cargarSerie(mites, 'pensiones-vigor-enero');
  const alternativa1 = validarArchivo(alternativa1Json);
  const ssAfiliados = cargarSerie(alternativa1, 'afiliados-ultimo-dia-diciembre');
  const ssPensiones = cargarSerie(alternativa1, 'pensiones-vigor-1-enero-siguiente');
  // Consulta actuarial del 9-12-2026 (B24): donde las Principales Series y la Seguridad Social difieren,
  // se usa el valor de la Seguridad Social, fuente primaria de la afiliación.
  const valorSs = new Map(ssAfiliados.puntos.map((p) => [p.anio, p.valor]));
  const afiliadosUsados: PuntoAnual[] = afiliados.puntos.map((p) => ({
    anio: p.anio,
    valor: valorSs.get(p.anio) ?? p.valor,
  }));
  // Las pensiones a 1 de enero de la Seguridad Social se fechan con el año anterior (t para enero de t+1).
  const contrastar = (
    largo: readonly PuntoAnual[],
    ss: SerieCargada,
    desfase: number,
  ): Contraste => {
    const pares = ss.puntos.flatMap((p) => {
      const v = largo.find((l) => l.anio === p.anio + desfase)?.valor;
      return v === undefined ? [] : [{ anio: p.anio + desfase, diferencia: v - p.valor }];
    });
    return {
      comunes: pares.length,
      distintos: pares.filter((p) => p.diferencia !== 0),
      datoSeguridadSocial: ss.dato,
    };
  };

  const porClase = Object.fromEntries(
    CLASES_BEL.map(({ clave }) => {
      const mediaAltas = serieBel(filasBel, 'PEN-10', clave, 'importe_medio_eur_mes');
      const mediaBajas = serieBel(filasBel, 'PEN-11', clave, 'importe_medio_eur_mes');
      return [
        clave,
        {
          mediaAltas,
          mediaBajas,
          numeroAltas: serieBel(filasBel, 'PEN-10', clave, 'numero_miles'),
          numeroBajas: serieBel(filasBel, 'PEN-11', clave, 'numero_miles'),
          cociente: cocienteAnual(mediaAltas, mediaBajas),
        },
      ];
    }),
  ) as unknown as Record<ClaseBel, AltasBajasClase>;
  const ultimoBel = Math.max(...porClase.total.cociente.map((p) => p.anio));

  const total = cargarSerie(nacionalidad, 'afiliados-medios-total');
  const espanola = cargarSerie(nacionalidad, 'afiliados-medios-espanola');
  const filas = afiliadosPorNacionalidad(total.puntos, espanola.puntos);
  const pobEsp = cargarSerie(poblacion, 'poblacion-1-julio-16-64-espanola');
  const pobExt = cargarSerie(poblacion, 'poblacion-1-julio-16-64-extranjera');
  const resto = filas.map((f) => ({ anio: f.anio, valor: f.resto }));

  const archivos = {
    'sistema/mites-series-afiliados-pensiones.json': mites,
    'sistema/afiliados-nacionalidad-pxweb.json': nacionalidad,
    'demografia/poblacion-nacionalidad-ine.json': poblacion,
  } as const;
  const fuente = (referencia: string): Dato | undefined => {
    const [fichero = '', id] = referencia.split('#');
    if (fichero === 'sistema/mites-bel-pensiones.json') return datoDeTabla(bel, String(ultimoBel));
    const archivo = archivos[fichero as keyof typeof archivos] as
      (typeof archivos)[keyof typeof archivos] | undefined;
    if (archivo === undefined || id === undefined) return undefined;
    if (archivo.series?.some((s) => s.id === id)) return cargarSerie(archivo, id).dato;
    return archivo.data?.some((d) => d.id === id) ? datoDeArchivo(archivo, id) : undefined;
  };
  const notas = (archivo: typeof mites, ids: readonly string[]) =>
    ids.map((id) => datoDeArchivo(archivo, id));

  return {
    ratio: {
      afiliados: { ...afiliados, puntos: afiliadosUsados },
      afiliadosMites: afiliados.puntos,
      pensiones,
      cociente: afiliadosPorPensionDiciembreEnero(afiliadosUsados, pensiones.puntos),
      notas: notas(mites, [
        'nota-afiliados-ultimo-dia',
        'nota-afiliados-situaciones',
        'nota-pensiones-definicion',
        'nota-pensiones-orfandad-1996',
      ]),
      contrasteAfiliados: contrastar(afiliados.puntos, ssAfiliados, 0),
      contrastePensiones: contrastar(pensiones.puntos, ssPensiones, 1),
    },
    sustitucion: {
      porClase,
      dato: datoDeTabla(bel, String(ultimoBel)),
      notas: notas(mites, [
        'nota-pensiones-altas',
        'nota-pensiones-bajas',
        'nota-pensiones-importe-medio',
      ]),
    },
    nacionalidad: {
      total,
      espanola,
      filas,
      notas: notas(nacionalidad, [
        'nota-pais-nacionalidad',
        'nota-pais-apatridas-no-consta',
        'nota-cotizantes-personas',
      ]),
    },
    poblacion: {
      espanola: pobEsp,
      extranjera: pobExt,
      descomposicionEspanola: descomponerPoblacionTasa(espanola.puntos, pobEsp.puntos),
      descomposicionResto: descomponerPoblacionTasa(resto, pobExt.puntos),
    },
    fuente,
  };
});
