import fondosJson from '../../../../data/internacional/fondos-reserva.json';
import { memorizar } from '../../historico/cargar';
import { cargarItems } from './items';

/** Datos del apartado «fondos» de «Otros sistemas» (fichero data/internacional/fondos-reserva.json). */
export const datosFondos = memorizar(() => cargarItems(fondosJson));
