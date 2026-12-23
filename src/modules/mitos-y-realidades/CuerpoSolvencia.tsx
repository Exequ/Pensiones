/**
 * Cuerpo diferido de la tarjeta «más cotizantes, sistema más sano» (fases R11, MT2 y MT3): los cuatro años de
 * las tablas de los autores, junto a los afiliados por pensionista de la Seguridad Social; cómo cambia el
 * indicador con la revalorización, y la serie completa de afiliados por pensionista.
 */
import type { Columna } from '../../components/DataTable';
import { extremos } from '../../engine/series-historicas';
import { recorrido } from '../../engine/titulares';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { GraficoSeries } from '../historico/GraficoSeries';
import { decimal2, puntosAPorcentaje } from '../historico/formatos';
import { TablaConFuente } from './bloques';
import { datosGarvey } from './datos-garvey';
import { cuatroDecimales } from './formatos';
import { GARVEY } from './ids-datos';

type Fila = Record<string, string | number | null>;

export default function CuerpoSolvencia() {
  const g = datosGarvey();
  const { primero, ultimo } = extremos(g.afiliados.puntos);
  const principal = g.sensibilidad.find((s) => s.id === GARVEY.subidaPrincipal);
  const alternativa = g.sensibilidad.find((s) => s.id === GARVEY.subidaAlternativa);
  if (principal === undefined || alternativa === undefined)
    throw new Error('Faltan las hipótesis de revalorización');
  const columnas: Columna<Fila>[] = [
    { clave: 'anio', titulo: 'Año' },
    { clave: 'ratio', titulo: 'Cotizantes por pensionista', tipo: 'numero', decimales: 2 },
    { clave: 'solvencia', titulo: 'Indicador de solvencia', tipo: 'numero', decimales: 4 },
    {
      clave: 'afiliados',
      titulo: 'Afiliados por pensionista (Seguridad Social)',
      tipo: 'numero',
      decimales: 2,
    },
  ];

  return (
    <>
      <TablaConFuente
        titulo="Cotizantes por pensionista e indicador de solvencia, según los autores citados"
        columnas={columnas}
        filas={g.anios.map((x) => ({
          anio: String(x.anio),
          ratio: x.ratio.valor,
          solvencia: x.solvencia.valor,
          afiliados: x.afiliados,
        }))}
        fuentes={[
          g.articulo,
          ...g.anios.flatMap((x) => [x.ratio.dato, x.solvencia.dato]),
          ...g.citas,
          g.afiliados.dato,
        ]}
        pie={`Los valores de los autores son los de su artículo de ${g.articulo.period}. La última columna es la de la Seguridad Social, a diciembre de cada año.`}
      />
      <ComoLeerlo>
        <p>
          El indicador es el cociente entre los activos y los compromisos del balance actuarial: un
          valor por debajo de uno quiere decir que, con esas hipótesis, los activos no cubren los
          compromisos.
        </p>
        <p>
          Los autores descuentan los pagos futuros con el crecimiento medio del PIB: en{' '}
          {g.extremos.ultimo.anio}, un {puntosAPorcentaje(g.descuento.nominal.valor, 2)} anual, que
          es un {puntosAPorcentaje(g.descuento.real.valor, 2)} descontada la inflación.
        </p>
      </ComoLeerlo>

      <h3>¿Y si las pensiones suben más?</h3>
      <p>
        El indicador de {g.extremos.ultimo.anio} supone que las pensiones en curso suben un{' '}
        {puntosAPorcentaje(principal.subida, 0)} al año, según el documento de trabajo previo de los
        autores: el artículo no detalla esa hipótesis. Con una subida del{' '}
        {puntosAPorcentaje(alternativa.subida, 0)}, bajaría de{' '}
        {cuatroDecimales(principal.indicador.valor)} a{' '}
        {cuatroDecimales(alternativa.indicador.valor)}.
      </p>
      <TablaConFuente
        titulo={`Indicador de solvencia de ${String(g.extremos.ultimo.anio)} según la subida anual de las pensiones en curso`}
        columnas={[
          { clave: 'subida', titulo: 'Subida anual', tipo: 'porcentaje', decimales: 2 },
          {
            clave: 'indicador',
            titulo: 'Indicador de solvencia',
            tipo: 'numero',
            decimales: 4,
          },
        ]}
        filas={g.sensibilidad.map((s) => ({
          subida: s.subida / 100,
          indicador: s.indicador.valor,
        }))}
        fuentes={g.sensibilidad.map((s) => s.indicador.dato)}
        pie="Esta tabla no figura en el artículo: es la del documento de trabajo previo de los autores, con el mismo tipo de descuento."
      />

      <GraficoSeries
        titulo="Afiliados por pensionista a diciembre de cada año (Seguridad Social)"
        titular={recorrido({
          sujeto: 'El número de afiliados por pensionista',
          puntos: g.afiliados.puntos,
          valor: decimal2,
        })}
        tipos={['calculo']}
        descripcion="Afiliados medios de diciembre entre personas que cobran una pensión contributiva ese mes. Unidad: afiliados por pensionista."
        series={[
          {
            clave: 'afiliados',
            etiqueta: 'Afiliados por pensionista',
            color: 'cotizaciones',
            puntos: g.afiliados.puntos,
          },
        ]}
        unidadEje="Afiliados por pensionista"
        decimales={2}
        decimalesEje={1}
        fuentes={g.afiliados.dato}
        nota="Cuenta personas que cobran una pensión, no pensiones: una persona puede cobrar más de una."
        comoLeerlo={
          <p>
            La relación pasa de {decimal2(primero.valor)} en {primero.anio} a{' '}
            {decimal2(ultimo.valor)} en {ultimo.anio}. No es un indicador de solvencia: no recoge
            cuánto se ha prometido pagar ni durante cuántos años.
          </p>
        }
      />
    </>
  );
}
