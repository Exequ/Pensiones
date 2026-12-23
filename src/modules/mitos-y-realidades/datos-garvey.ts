/**
 * Datos de la tarjeta «más cotizantes, sistema más sano» (fases R11, MT2 y MT3): cotizantes por pensionista e
 * indicador de solvencia de Garvey et al., con su descuento y su sensibilidad a la revalorización, y los
 * afiliados por pensionista de la Seguridad Social, que son la serie comparable.
 */
import garveyJson from '../../../data/sistema/garvey-balance-actuarial.json';
import relacionJson from '../../../data/sistema/relacion-afiliados-pensiones.json';
import { datoDeArchivo, extremos, valorEn } from '../../engine/series-historicas';
import type { Dato } from '../../engine/esquema-datos';
import { cargarSerie, memorizar, validarArchivo } from '../historico/cargar';
import { AFILIADOS_POR_PENSIONISTA, GARVEY } from './ids-datos';

export interface CifraGarvey {
  readonly valor: number;
  readonly dato: Dato;
}

export const datosGarvey = memorizar(() => {
  const archivo = validarArchivo(garveyJson);
  const cifra = (id: string): CifraGarvey => {
    const dato = datoDeArchivo(archivo, id);
    if (typeof dato.value !== 'number') throw new Error(`«${id}» no es una cifra`);
    return { valor: dato.value, dato };
  };
  const afiliados = cargarSerie(validarArchivo(relacionJson), AFILIADOS_POR_PENSIONISTA);
  const anios = GARVEY.anios.map((anio) => {
    const seguridadSocial = valorEn(afiliados.puntos, anio);
    if (seguridadSocial === undefined) throw new Error(`Faltan los afiliados de ${String(anio)}`);
    return {
      anio,
      ratio: cifra(`${GARVEY.ratio}${String(anio)}`),
      solvencia: cifra(`${GARVEY.solvencia}${String(anio)}`),
      afiliados: seguridadSocial,
    };
  });
  return {
    anios,
    extremos: extremos(anios.map((x) => ({ anio: x.anio, valor: x.solvencia.valor }))),
    ratios: extremos(anios.map((x) => ({ anio: x.anio, valor: x.ratio.valor }))),
    afiliados,
    crecimiento: {
      compromisos: cifra(GARVEY.crecimientoCompromisos),
      activos: cifra(GARVEY.crecimientoActivos),
    },
    descuento: {
      nominal: cifra(GARVEY.descuentoNominal),
      real: cifra(GARVEY.descuentoReal),
    },
    sensibilidad: GARVEY.subidas.map((id) => ({
      id,
      subida: Number(id.replace('-', '.')),
      indicador: cifra(`${GARVEY.sensibilidad}${id}`),
    })),
    articulo: datoDeArchivo(archivo, GARVEY.articulo),
    citas: [
      GARVEY.periodoSupuestos,
      GARVEY.descuento,
      GARVEY.definicionIndicador,
      GARVEY.criterioSolvencia,
    ].map((id) => datoDeArchivo(archivo, id)),
  };
});
