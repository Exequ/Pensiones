/**
 * Datos de la tarjeta «Las pensiones sirven para ayudar a los más necesitados» (fase RN): el reparto del
 * gasto en pensiones del último ejercicio entre lo que exige rentas bajas (pensiones no contributivas y
 * complemento a mínimos) y el resto, y el dinero no cotizado de dos personas tipo de M7 frente a una
 * pensión no contributiva. Solo lee y valida: el reparto lo calcula `repartoGastoPensiones` y el dinero no
 * cotizado, el modelo.
 */
import noCotizadoJson from '../../../data/proyecciones/m7-no-cotizado.json';
import pncJson from '../../../data/parametros/pnc-importe-anual.json';
import {
  ArchivoDatos,
  ArchivoSalidaM7,
  Dato,
  type Dato as DatoTipo,
} from '../../engine/esquema-datos';
import { repartoGastoPensiones } from '../../engine/financiacion-calculos';
import {
  buscarFilaNoCotizado,
  leerFilasNoCotizado,
  type FilaNoCotizado,
} from '../../engine/no-cotizado';
import { memorizar } from '../historico/cargar';
import { datosBrecha } from './datos-brecha';

/** Índice del tipo de descuento real de la tarjeta: el de las columnas `*_2` de M7 (el valor por defecto de la web). */
const INDICE_DESCUENTO = 2;

export const datosNecesitados = memorizar(() => {
  const b = datosBrecha();
  const reparto = repartoGastoPensiones({
    anio: b.brecha.anio,
    pensionesSeguridadSocial: b.brecha.pensionesSeguridadSocial,
    complementoMinimos: b.complementoUltimo,
    pensionesClasesPasivas: b.brecha.pensionesClasesPasivas,
    pensionesNoContributivas: b.pensionesNoContributivas,
  });
  const m7 = ArchivoSalidaM7.parse(noCotizadoJson);
  const filas = leerFilasNoCotizado(m7.columnas, m7.filas);
  const descuento = m7.tiposDescuento[INDICE_DESCUENTO];
  if (descuento === undefined)
    throw new Error('m7-no-cotizado no tiene el tipo de descuento de la tarjeta');
  const anioPnc = m7.parametros.find((p) => p.id === 'pnc-anio')?.valor;
  if (anioPnc === undefined)
    throw new Error('m7-no-cotizado no tiene el año de la pensión no contributiva');
  const busca = (persona: 'A' | 'B' | 'C', sexo: 'hombres' | 'mujeres'): FilaNoCotizado =>
    buscarFilaNoCotizado(filas, { persona, sexo, tipoCotizacion: 'imputable', descuento });
  const pnc = ArchivoDatos.parse(pncJson).data?.find((d) => d.id === String(anioPnc));
  if (pnc === undefined)
    throw new Error(`Falta el importe de la pensión no contributiva de ${String(anioPnc)}`);
  const { id: _id, ...datoPnc } = pnc;
  const sexos = ['hombres', 'mujeres'] as const;
  return {
    /** Nombre corto del modelo («M7»), del identificador de la salida. */
    modelo: m7.modelo.id.toUpperCase(),
    reparto,
    /** Ejemplo de M7: la persona de base máxima (pensión máxima), hombre y mujer, con el tipo imputable. */
    ejemplo: sexos.map((s) => busca('C', s)),
    descuento,
    cohorte: filas[0]?.cohorte ?? 0,
    datosGasto: [
      b.datosPensiones.seguridadSocial,
      b.datosPensiones.complementoMinimos,
      b.datosPensiones.noContributivasYMinimos,
      b.datosPensiones.clasesPasivas,
    ] as readonly DatoTipo[],
    datoM7: Dato.parse({
      value: m7.filas.length,
      unit: 'filas de la tabla',
      period: String(anioPnc),
      source: m7.source,
      fetchedAt: m7.fetchedAt,
      confidence: m7.confidence,
      naturaleza: m7.naturaleza,
      notes: `Salida del modelo M7, ejecutada el ${m7.origen.ejecutadoEl}; ${m7.escenario.literal}`,
    }),
    datoPnc: datoPnc as DatoTipo,
    confianzaM7: m7.confidence,
  };
});
