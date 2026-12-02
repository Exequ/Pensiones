/** Registro de cambios validado con su esquema (el fichero es editable: véase su «descripcion»). */
import json from '../../contenido/registro-cambios/registro-cambios.json';
import { RegistroCambios } from '../../engine/registro-cambios';

export const registro = RegistroCambios.parse(json);
