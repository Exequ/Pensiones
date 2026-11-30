import fichasJson from '../../../../data/internacional/fichas-paises.json';
import { memorizar } from '../../historico/cargar';
import { cargarItems } from './items';

/** Datos del apartado «fichas» de «Otros sistemas» (fichero data/internacional/fichas-paises.json). */
export const datosFichas = memorizar(() => cargarItems(fichasJson));
