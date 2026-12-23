/**
 * Gráficos de pobreza de la tarjeta «mayores en pobreza» (fase R11): uno por fuente oficial, sin
 * mezclar fuentes ni umbrales en el mismo gráfico. Cada uno lleva la definición del indicador del
 * módulo de definiciones, tomada de la propia fuente. Se carga de forma diferida.
 */
import { recorrido, superaDesde } from '../../engine/titulares';
import { Collapsible } from '../../components/Collapsible';
import { DefinitionById } from '../../components/DefinitionById';
import { extremos } from '../../engine/series-historicas';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { GraficoSeries } from '../historico/GraficoSeries';
import { puntosAPorcentaje } from '../historico/formatos';
import { datosMayores } from './datos-mayores';
import { datosPobreza, fuentesDefinicionPobreza } from './datos-pobreza';

export default function CuerpoPobreza() {
  const { eurostat, ine } = datosPobreza();
  const mayoresEs = extremos(eurostat.mayoresEspana.puntos);
  const mayoresUe = extremos(eurostat.mayoresUnion.puntos);
  const totalEs = extremos(eurostat.totalEspana.puntos);
  const mayoresIne = extremos(ine.mayores.puntos);
  const totalIne = extremos(ine.total.puntos);
  const conAlquiler = extremos(ine.mayoresConAlquiler.puntos);
  const todosConAlquiler = extremos(datosMayores().pobreza.totalConAlquiler.puntos).ultimo;

  return (
    <>
      <GraficoSeries
        titulo="Tasa de riesgo de pobreza por edad, en España y en la Unión Europea (Eurostat)"
        titular={superaDesde(
          'En España, la tasa de riesgo de pobreza de todas las edades',
          'supera a la de los mayores',
          eurostat.totalEspana.puntos,
          eurostat.mayoresEspana.puntos,
        )}
        tipos={['observado']}
        descripcion="Porcentaje de las personas de cada edad por debajo del umbral de riesgo de pobreza. Unidad: porcentaje de la población de esa edad."
        series={[
          {
            clave: 'mayores-es',
            etiqueta: 'Mayores, España',
            color: 'pensiones',
            puntos: eurostat.mayoresEspana.puntos,
          },
          {
            clave: 'total-es',
            etiqueta: 'Todas las edades, España',
            color: 'tinta',
            puntos: eurostat.totalEspana.puntos,
          },
          {
            clave: 'mayores-ue',
            etiqueta: 'Mayores, Unión Europea',
            color: 'pensiones-medio',
            puntos: eurostat.mayoresUnion.puntos,
          },
          {
            clave: 'total-ue',
            etiqueta: 'Todas las edades, Unión Europea',
            color: 'neutro-medio',
            puntos: eurostat.totalUnion.puntos,
          },
        ]}
        unidadEje="Porcentaje de la población de esa edad"
        decimales={1}
        decimalesEje={0}
        incluirCero
        alto={380}
        fuentes={[
          eurostat.mayoresEspana.dato,
          eurostat.totalEspana.dato,
          eurostat.mayoresUnion.dato,
          eurostat.totalUnion.dato,
        ]}
        nota="Una sola fuente: Eurostat. El umbral es relativo y se fija con la mediana de cada país; la cifra de la Unión Europea es la media de las cifras nacionales ponderada por la población, sin un umbral único. El gráfico siguiente es de otra fuente y no se une a este."
        comoLeerlo={
          <>
            <p>
              Para las personas mayores en España, la tasa pasa del{' '}
              {puntosAPorcentaje(mayoresEs.primero.valor)} en {mayoresEs.primero.anio} al{' '}
              {puntosAPorcentaje(mayoresEs.ultimo.valor)} en {mayoresEs.ultimo.anio}; para todas las
              edades, del {puntosAPorcentaje(totalEs.primero.valor)} al{' '}
              {puntosAPorcentaje(totalEs.ultimo.valor)}. En la Unión Europea, la de los mayores es
              del {puntosAPorcentaje(mayoresUe.ultimo.valor)} en {mayoresUe.ultimo.anio}.
            </p>
            <p>
              Al ser un umbral relativo, la tasa de un grupo depende de cómo evoluciona su renta
              frente a la mediana del país, no solo de la cuantía de las pensiones. No hay en estos
              datos la distribución de las pensiones por cuantía.
            </p>
          </>
        }
      />
      <Collapsible titulo="Definición">
        <DefinitionById
          id="tasa-de-riesgo-de-pobreza-eurostat"
          fuentes={fuentesDefinicionPobreza}
          ancla="definicion-pobreza-eurostat-mayores"
        />
      </Collapsible>

      <GraficoSeries
        titulo="Tasa de riesgo de pobreza por edad en España (INE, Encuesta de Condiciones de Vida)"
        titular={superaDesde(
          'La tasa de riesgo de pobreza de todas las edades',
          'supera a la de los mayores',
          ine.total.puntos,
          ine.mayores.puntos,
        )}
        tipos={['observado']}
        descripcion="Porcentaje de personas por debajo del umbral de riesgo de pobreza, sin alquiler imputado. Unidad: porcentaje de la población de esa edad."
        series={[
          { clave: 'mayores', etiqueta: 'Mayores', color: 'pensiones', puntos: ine.mayores.puntos },
          {
            clave: 'total',
            etiqueta: 'Todas las edades',
            color: 'tinta',
            puntos: ine.total.puntos,
          },
        ]}
        unidadEje="Porcentaje de la población de esa edad"
        decimales={1}
        decimalesEje={0}
        incluirCero
        alto={340}
        fuentes={[ine.mayores.dato, ine.total.dato]}
        nota="Una sola fuente: INE. El año es el de la entrevista y la renta, la del año anterior. Medida sin alquiler imputado."
        comoLeerlo={
          <>
            <p>
              La tasa de las personas mayores pasa del {puntosAPorcentaje(mayoresIne.primero.valor)}{' '}
              en {mayoresIne.primero.anio} al {puntosAPorcentaje(mayoresIne.ultimo.valor)} en{' '}
              {mayoresIne.ultimo.anio}; la de todas las edades, del{' '}
              {puntosAPorcentaje(totalIne.primero.valor)} al{' '}
              {puntosAPorcentaje(totalIne.ultimo.valor)}.
            </p>
            <p>
              Las dos series usan el mismo umbral, el del conjunto de la población, y por eso se
              pueden comparar entre sí. Las cifras con umbral distinto (con alquiler imputado) están
              en el gráfico siguiente.
            </p>
          </>
        }
      />
      <Collapsible titulo="Definición">
        <DefinitionById
          id="tasa-de-riesgo-de-pobreza-ine"
          fuentes={fuentesDefinicionPobreza}
          ancla="definicion-pobreza-ine-mayores"
        />
      </Collapsible>

      <GraficoSeries
        titulo="Tasa de riesgo de pobreza de las personas mayores en España, con alquiler imputado (INE)"
        titular={recorrido({
          sujeto: 'La tasa de los mayores con alquiler imputado',
          puntos: ine.mayoresConAlquiler.puntos,
          valor: puntosAPorcentaje,
          porcentaje: true,
        })}
        tipos={['observado']}
        descripcion="Porcentaje de personas mayores por debajo del umbral calculado con la renta que incluye el alquiler imputado. Unidad: porcentaje de la población de esa edad."
        series={[
          {
            clave: 'con-alquiler',
            etiqueta: 'Mayores, con alquiler imputado',
            color: 'pensiones',
            puntos: ine.mayoresConAlquiler.puntos,
          },
        ]}
        unidadEje="Porcentaje de la población de esa edad"
        decimales={1}
        decimalesEje={0}
        incluirCero
        alto={300}
        fuentes={ine.mayoresConAlquiler.dato}
        nota="Una sola fuente: INE. Es otra medida, con su propio umbral: no se compara con la del gráfico anterior."
        comoLeerlo={
          <p>
            Con el alquiler imputado en la renta, la tasa de las personas mayores es del{' '}
            {puntosAPorcentaje(conAlquiler.ultimo.valor)} en {conAlquiler.ultimo.anio}; la de todas
            las edades, con la misma medida, es del {puntosAPorcentaje(todosConAlquiler.valor)}.
          </p>
        }
      />
      <ComoLeerlo>
        <p>
          Los tres gráficos miden renta baja en relación con una mediana, no la capacidad de compra
          de una pensión concreta. Cada gráfico usa una sola fuente y las series de Eurostat y las
          del INE no están conciliadas.
        </p>
      </ComoLeerlo>
    </>
  );
}
