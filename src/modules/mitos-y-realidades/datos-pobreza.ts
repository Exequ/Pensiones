/**
 * Datos de los gráficos de pobreza de la tarjeta «mayores en pobreza» (fase R11): uno por fuente
 * oficial, cada uno con su definición del indicador tomada de la propia fuente. Se cargan de forma
 * diferida (este módulo solo lo importa el cuerpo diferido de la tarjeta).
 */
import eurostatJson from '../../../data/internacional/eurostat-pobreza-edad.json';
import ineJson from '../../../data/demografia/ine-ecv-pobreza-edad.json';
import type { DatoRotulado } from '../../components/fuentes';
import { datoDeArchivo } from '../../engine/series-historicas';
import { cargarSerie, memorizar, validarArchivo } from '../historico/cargar';
import { POBREZA_EDAD } from './ids-datos';

export const datosPobreza = memorizar(() => {
  const eurostat = validarArchivo(eurostatJson);
  const ine = validarArchivo(ineJson);
  return {
    eurostat: {
      mayoresEspana: cargarSerie(eurostat, POBREZA_EDAD.eurostatMayoresEspana),
      mayoresUnion: cargarSerie(eurostat, POBREZA_EDAD.eurostatMayoresUnion),
      totalEspana: cargarSerie(eurostat, POBREZA_EDAD.eurostatTotalEspana),
      totalUnion: cargarSerie(eurostat, POBREZA_EDAD.eurostatTotalUnion),
    },
    ine: {
      mayores: cargarSerie(ine, POBREZA_EDAD.ineMayores),
      total: cargarSerie(ine, POBREZA_EDAD.ineTotal),
      mayoresConAlquiler: cargarSerie(ine, POBREZA_EDAD.ineMayoresConAlquiler),
    },
    archivos: { eurostat, ine },
  };
});

/** `Dato` con cita y ubicación de cada dato suelto que respalda las definiciones de pobreza. */
export function fuentesDefinicionPobreza(referencia: string): DatoRotulado | undefined {
  const [fichero, id] = referencia.split('#');
  if (id === undefined) return undefined;
  const { eurostat, ine } = datosPobreza().archivos;
  if (fichero === 'internacional/eurostat-pobreza-edad.json') return datoDeArchivo(eurostat, id);
  if (fichero === 'demografia/ine-ecv-pobreza-edad.json') return datoDeArchivo(ine, id);
  return undefined;
}
