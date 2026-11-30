import perimetroJson from '../../../../data/internacional/perimetro-gasto.json';
import { memorizar } from '../../historico/cargar';
import { cargarItems } from './items';

/** Perímetro del gasto en pensiones según cada documento (ESSPROS, Ageing Report, OCDE) y Tabla 9 de la ficha de España. */
export const datosPerimetro = memorizar(() => cargarItems(perimetroJson));
