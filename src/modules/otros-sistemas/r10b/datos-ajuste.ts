import ajusteJson from '../../../../data/internacional/ajuste-automatico.json';
import { memorizar } from '../../historico/cargar';
import { cargarItems } from './items';

/** Datos del apartado «ajuste» de «Otros sistemas» (fichero data/internacional/ajuste-automatico.json). */
export const datosAjuste = memorizar(() => cargarItems(ajusteJson));
