import principiosJson from '../../../../data/internacional/principios-diseno.json';
import { memorizar } from '../../historico/cargar';
import { cargarItems } from './items';

/** Datos del apartado «principios» de «Otros sistemas» (fichero data/internacional/principios-diseno.json). */
export const datosPrincipios = memorizar(() => cargarItems(principiosJson));
