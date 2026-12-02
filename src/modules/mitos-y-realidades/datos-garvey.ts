/**
 * Datos de la tarjeta «más cotizantes, sistema más sano» (fase R11): lo que dice el documento de
 * trabajo de Garvey et al. y los valores de su tabla 7. Se cargan de forma diferida.
 */
import garveyJson from '../../../data/sistema/garvey-balance-actuarial.json';
import { datoDeArchivo } from '../../engine/series-historicas';
import type { Dato } from '../../engine/esquema-datos';
import { memorizar, validarArchivo } from '../historico/cargar';
import { GARVEY } from './ids-datos';

export interface CifraGarvey {
  readonly anio: number;
  readonly valor: number;
  readonly dato: Dato;
}

export const datosGarvey = memorizar(() => {
  const archivo = validarArchivo(garveyJson);
  const cifra = (id: string): CifraGarvey => {
    const d = archivo.data?.find((x) => x.id === id);
    if (d === undefined || typeof d.value !== 'number') throw new Error(`Falta la cifra «${id}»`);
    return { anio: Number(d.period), valor: d.value, dato: datoDeArchivo(archivo, id) };
  };
  return {
    ratio: [cifra(GARVEY.ratio.anterior), cifra(GARVEY.ratio.ultimo)] as const,
    solvencia: [cifra(GARVEY.solvencia.anterior), cifra(GARVEY.solvencia.ultimo)] as const,
    citas: [
      GARVEY.contrasintuitivo,
      GARVEY.explicacion,
      GARVEY.periodoSupuestos,
      GARVEY.descuento,
      GARVEY.definicionIndicador,
      GARVEY.criterioSolvencia,
    ].map((id) => datoDeArchivo(archivo, id)),
  };
});
