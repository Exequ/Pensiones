/**
 * Cuerpo diferido de la tarjeta «más cotizantes, sistema más sano» (fase R11): lo que dicen unos
 * autores sobre un indicador de solvencia, atribuido y sin veredicto propio, y la serie de afiliados
 * por pensión de la página «Cotizantes y pensionistas» (se reutilizan sus datos).
 */
import type { Columna } from '../../components/DataTable';
import { extremos } from '../../engine/series-historicas';
import { datosR14 } from '../cotizantes-y-pensionistas/r14/datos-r14';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { GraficoSeries } from '../historico/GraficoSeries';
import { decimal2 } from '../historico/formatos';
import { TablaConFuente } from './bloques';
import { datosGarvey } from './datos-garvey';

type Fila = Record<string, string | number | null>;

export default function CuerpoSolvencia() {
  const g = datosGarvey();
  const { ratio } = datosR14();
  const filas: Fila[] = g.ratio.map((r, i) => ({
    anio: String(r.anio),
    ratio: r.valor,
    solvencia: g.solvencia[i]?.valor ?? null,
  }));
  const columnas: Columna<Fila>[] = [
    { clave: 'anio', titulo: 'Año' },
    {
      clave: 'ratio',
      titulo: 'Relación entre cotizantes y pensionistas',
      tipo: 'numero',
      decimales: 2,
    },
    { clave: 'solvencia', titulo: 'Indicador de solvencia', tipo: 'numero', decimales: 4 },
  ];
  const { primero, ultimo } = extremos(ratio.cociente);

  return (
    <>
      <p>
        Un grupo de autores académicos (Garvey, Pérez-Salamero González, Ventura-Marco y
        Vidal-Meliá) calcula para el sistema español un indicador de solvencia a partir de un
        balance actuarial. Según su documento de trabajo, bajo sus hipótesis de mejor estimación, en
        los años que muestra la tabla el indicador baja aunque sube la relación entre cotizantes y
        pensionistas.
      </p>
      <TablaConFuente
        titulo="Relación entre cotizantes y pensionistas e indicador de solvencia, según los autores citados"
        columnas={columnas}
        filas={filas}
        fuentes={[...g.ratio.map((r) => r.dato), ...g.solvencia.map((s) => s.dato), ...g.citas]}
        pie="Valores de la tabla de indicadores del documento de los autores, con sus hipótesis. No son datos oficiales del sistema ni cálculos de esta web."
      />
      <ComoLeerlo>
        <p>
          Los autores señalan que esto contradice la idea extendida de que, cuando esa relación
          mejora, mejora la situación financiera del sistema, y lo explican por un desequilibrio
          actuarial estructural: a su juicio, lo que se espera que aporte una persona a lo largo de
          su vida laboral no guarda equilibrio con lo que se espera que reciba.
        </p>
        <p>
          El indicador es el cociente entre los activos y los pasivos del balance actuarial: un
          valor por debajo de uno quiere decir que, con esas hipótesis, los activos no cubren los
          pasivos. Depende de las hipótesis de valoración, entre ellas el tipo de descuento y la
          revalorización de las pensiones en curso; el documento muestra que cambia con ellas. La
          tabla compara solo dos años consecutivos.
        </p>
      </ComoLeerlo>

      <GraficoSeries
        titulo="Afiliados por pensión, serie larga (Ministerio de Trabajo)"
        descripcion="Cociente de afiliados a último día de diciembre entre pensiones en vigor a primero de enero siguiente. Es la serie de la página «Cotizantes y pensionistas». Unidad: afiliados por pensión."
        series={[{ clave: 'cociente', etiqueta: 'Afiliados por pensión', puntos: ratio.cociente }]}
        unidadEje="Afiliados por pensión"
        decimales={2}
        decimalesEje={1}
        fuentes={[
          ratio.afiliados.dato,
          ratio.contrasteAfiliados.datoSeguridadSocial,
          ratio.pensiones.dato,
        ]}
        nota="Principales Series del Ministerio de Trabajo, con el valor de la Seguridad Social de los afiliados de diciembre donde difiere. No es la relación entre cotizantes y pensionistas de los autores: cuenta situaciones de alta y pensiones, no personas."
        comoLeerlo={
          <p>
            El cociente pasa de {decimal2(primero.valor)} en {primero.anio} a{' '}
            {decimal2(ultimo.valor)} en {ultimo.anio}. La serie no incluye ningún indicador de
            solvencia: por sí sola no dice si el sistema es más o menos sano.
          </p>
        }
      />
    </>
  );
}
