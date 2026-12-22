/**
 * Titulares de los gráficos por países (fase UX5): dicen el valor de España y su puesto entre los países
 * elegidos. Sin España en la selección, no hay titular. Las medias (OCDE, UE) no cuentan como países.
 */
import type { PuntoPais, ValorPais } from '../../engine/comparativa-internacional';
import { puestoEntre, recorrido, type Titular } from '../../engine/titulares';
import { CODIGO_ESPANA, esAgregado } from './paises';

/** «El gasto público en pensiones de España es del 12,3 % del PIB, el segundo porcentaje más alto de los seis países». */
export function titularPuestoEspana(
  frase: (valor: string) => string,
  valores: readonly ValorPais[],
  escribir: (v: number) => string,
  sustantivo?: 'porcentaje',
): Titular {
  const paises = valores.flatMap((v) =>
    v.valor === null || esAgregado(v.pais) ? [] : [{ pais: v.pais, valor: v.valor }],
  );
  const espana = paises.find((v) => v.pais === CODIGO_ESPANA)?.valor;
  if (espana === undefined) return undefined;
  const puesto = puestoEntre(
    espana,
    paises.map((v) => v.valor),
    escribir,
    'países',
    sustantivo,
  );
  return puesto === undefined ? undefined : `${frase(escribir(espana))}, ${puesto}`;
}

/** «En España, el gasto público en pensiones sube del 8,4 % del PIB en 2000 al 12,3 % en 2021». */
export function titularEvolucionEspana(
  sujeto: string,
  series: readonly { readonly pais: string; readonly puntos: readonly PuntoPais[] }[],
  valor: (v: number) => string,
  unidad: string,
  porcentaje = false,
): Titular {
  const espana = series.find((s) => s.pais === CODIGO_ESPANA);
  return espana === undefined
    ? undefined
    : recorrido({
        sujeto: `En España, ${sujeto}`,
        puntos: espana.puntos,
        valor,
        unidad,
        porcentaje,
      });
}
