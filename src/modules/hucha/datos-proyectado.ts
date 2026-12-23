/** Fondo de Reserva y gasto en pensiones de la salida del modelo financiero (escenario base). */
import m4Json from '../../../data/proyecciones/m4-financiero.json';
import { coberturaDelFondo } from '../../engine/fondo-reserva';
import { memorizar } from '../historico/cargar';
import { cargarProyeccion } from '../proyecciones/cargar-proyeccion';

export const fondoProyectado = memorizar(() => {
  const { archivo, filas, dato } = cargarProyeccion(m4Json);
  const cobertura = coberturaDelFondo(
    filas.map((f) => ({
      anio: Number(f['anio']),
      fondo: Number(f['fondo_reserva']),
      gasto: Number(f['gasto_pensiones']),
      disposicion: Number(f['disposicion_fondo']),
    })),
  );
  return { cobertura, dato, modelo: archivo.modelo.id.toUpperCase(), escenario: archivo.escenario };
});
