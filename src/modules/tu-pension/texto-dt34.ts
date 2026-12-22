/**
 * Texto de la lectura de la DT 34.ª (jubilación anticipada voluntaria con la pensión por encima de la
 * máxima; fase RA5). El año de las normas con las que se compara sale de /data
 * (`salvaguarda-dt34-anio-normas`), no se escribe aquí.
 */
import { ArchivoDatos } from '../../engine/esquema-datos';
import { leerParametroDeRepositorio } from '../../engine/jubilacion/parametros-datos';
import type { TextoLectura } from './textos-lecturas';

export const ID_LECTURA_DT34 = 'jubilacion.salvaguardaDT34';

/** Año de las normas con las que la DT 34.ª.1 compara la pensión. */
export function anioNormasDT34(): string {
  const archivo = ArchivoDatos.parse(leerParametroDeRepositorio('jubilacion-anticipada-reglas'));
  const dato = (archivo.data ?? []).find((d) => d.id === 'salvaguarda-dt34-anio-normas');
  if (typeof dato?.value !== 'number') {
    throw new RangeError('jubilacion-anticipada-reglas: falta salvaguarda-dt34-anio-normas');
  }
  return String(dato.value);
}

export function textoLecturaDT34(anio: string = anioNormasDT34()): TextoLectura {
  return {
    titulo: 'Jubilación anticipada voluntaria con la pensión por encima de la máxima',
    valores: {
      B: {
        etiqueta: `Suelo de las normas de ${anio} con la pensión máxima de ${anio}`,
        queCambia: `Se aplican los cuadros de la disposición transitoria trigésima cuarta sobre la pensión máxima del año; el resultado no puede ser inferior al de las normas de ${anio} calculado con la pensión máxima de ${anio}.`,
      },
      A: {
        etiqueta: `Suelo de las normas de ${anio} con la pensión máxima actualizada`,
        queCambia: `Se aplican los mismos cuadros, pero el resultado no puede ser inferior al de las normas de ${anio} calculado con la pensión máxima del año actualizada solo con la revalorización general. Con esta interpretación, quien supera con holgura la pensión máxima cobra siempre ese suelo y los cuadros no llegan a aplicarse.`,
      },
    },
  };
}
