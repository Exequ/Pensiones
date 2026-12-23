/**
 * Tarjeta de la afirmación «Las personas mayores son el grupo de edad más perjudicado» (fase MT1): tres
 * comparaciones (riesgo de pobreza por edad, pensión media frente a salario medio y vivienda propia por
 * edad) y, después, lo que la tarjeta ya decía de la pobreza de las personas mayores. Toda cifra sale de
 * /data a través de `datos-mayores.ts` y `datos-mitos.ts`; los textos no llevan dígitos.
 */
import { lazy } from 'react';
import type { ColorSerie } from '../../components/coloresConcepto';
import { extremos, valorEn, variacion, type PuntoAnual } from '../../engine/series-historicas';
import {
  recorrido,
  titularCaidaPorEdad,
  titularIndicesReales,
  titularPuestoDelGrupo,
} from '../../engine/titulares';
import { GraficoSeries } from '../historico/GraficoSeries';
import { decimal1, entero, puntosAPorcentaje } from '../historico/formatos';
import { Afirmacion, Clave, type Mito } from './Afirmacion';
import { FuentesDesplegables } from './bloques';
import { BloqueDiferido } from './BloqueDiferido';
import { datosMayores } from './datos-mayores';
import { datosMitos } from './datos-mitos';
import { CREDITO_IDEA_GRAFICOS } from './textos-usuario';

interface TarjetaProps {
  readonly mito: Mito;
  readonly indice: number;
  readonly total: number;
}

const CuerpoPobreza = lazy(() => import('./CuerpoPobreza'));

/** Un año de varias series por grupo de edad: la posición del grupo hace de eje. */
const porGrupo = (series: readonly (readonly PuntoAnual[])[], anio: number): PuntoAnual[] =>
  series.flatMap((puntos, i) => {
    const valor = valorEn(puntos, anio);
    return valor === undefined ? [] : [{ anio: i, valor }];
  });

/** Las dos series de un gráfico por grupos de edad: el primer año y el último. */
const seriesDeDosAnios = (
  series: readonly (readonly PuntoAnual[])[],
  [antes, despues]: readonly [number, number],
) =>
  (
    [
      { anio: antes, color: 'neutro-medio' },
      { anio: despues, color: 'tinta' },
    ] satisfies { anio: number; color: ColorSerie }[]
  ).map(({ anio, color }) => ({
    clave: `a${String(anio)}`,
    etiqueta: String(anio),
    color,
    puntos: porGrupo(series, anio),
  }));

function GraficoPobrezaPorEdad() {
  const d = datosMayores().pobreza;
  const [antes, despues] = d.anios;
  const mayores = extremos(d.mayores.sinAlquiler.puntos);
  const conAlquiler = extremos(d.mayores.conAlquiler.puntos).ultimo;
  const todosConAlquiler = extremos(d.totalConAlquiler.puntos).ultimo;

  return (
    <GraficoSeries
      titulo="Tasa de riesgo de pobreza por grupos de edad en España"
      titular={titularPuestoDelGrupo(
        `la tasa de riesgo de pobreza de las personas de ${d.mayores.grupo}`,
        despues,
        mayores.ultimo.valor,
        d.enElUltimo,
        decimal1,
      )}
      tipos={['observado']}
      descripcion="Porcentaje de las personas de cada edad con una renta por debajo del umbral de riesgo de pobreza. Unidad: porcentaje de la población de esa edad."
      tipo="barras-agrupadas"
      etiquetasX={d.grupos.map((g) => g.rotulo)}
      tituloX="Años de edad"
      series={seriesDeDosAnios(
        d.grupos.map((g) => g.sinAlquiler.puntos),
        d.anios,
      )}
      unidadEje="Porcentaje de la población de esa edad"
      decimales={1}
      decimalesEje={0}
      alto={340}
      fuentes={d.grupos.map((g) => g.sinAlquiler.dato)}
      nota="Renta del hogar del año anterior, sin contar el alquiler que se ahorra quien vive en una vivienda propia."
      comoLeerlo={
        <>
          <p>
            Se comparan el primer año de la serie del INE ({antes}) y el último ({despues}). La tasa
            de las personas de {d.mayores.grupo} pasa del {puntosAPorcentaje(mayores.primero.valor)}{' '}
            al {puntosAPorcentaje(mayores.ultimo.valor)}. Es la más baja de los cinco grupos en{' '}
            {d.aniosMasBaja.length} de los {d.mayores.sinAlquiler.puntos.length} años; en los demás
            lo es la {d.grupos.at(-2)?.grupo}.
          </p>
          <p>
            Si se suma a la renta el alquiler que ahorra quien vive en su propia casa (alquiler
            imputado), la tasa de los mayores es del {puntosAPorcentaje(conAlquiler.valor)} y la de
            todas las edades, del {puntosAPorcentaje(todosConAlquiler.valor)} en{' '}
            {todosConAlquiler.anio}.
          </p>
        </>
      }
    />
  );
}

/** «Desde …, la pensión media sube un … por encima de los precios y el salario medio…»: gráfico y respuesta. */
function titularReales() {
  const d = datosMayores().reales;
  return titularIndicesReales(
    { nombre: 'la pensión media', puntos: d.indicePension },
    { nombre: 'el salario medio', puntos: d.indiceSalario },
  );
}

function GraficoPensionYSalario() {
  const d = datosMayores().reales;
  const pension = extremos(d.pension.puntos).ultimo;
  const salario = extremos(d.salario.puntos).ultimo;
  const altas = extremos(d.altas.puntos).ultimo;
  const bajas = extremos(d.bajas.puntos).ultimo;

  return (
    <GraficoSeries
      titulo={`Pensión media y salario medio, descontada la inflación (${String(d.anioBase)} = cien)`}
      titular={titularReales()}
      tipos={['calculo']}
      descripcion="Índices de la pensión media en vigor y del coste salarial medio por trabajador, en euros constantes. Unidad: índice con base cien en el primer año."
      series={[
        {
          clave: 'pension',
          etiqueta: 'Pensión media',
          color: 'pensiones',
          puntos: d.indicePension,
        },
        {
          clave: 'salario',
          etiqueta: 'Salario medio',
          color: 'cotizaciones',
          puntos: d.indiceSalario,
        },
      ]}
      unidadEje="Índice"
      decimales={1}
      decimalesEje={0}
      alto={360}
      fuentes={[d.pension.dato, d.salario.dato, d.ipc.dato]}
      nota="Compara crecimientos, no niveles: el salario medio sigue siendo mayor que la pensión media. La pensión media sube también porque las pensiones nuevas son más altas que las que terminan."
      comoLeerlo={
        <>
          <p>
            Un índice de cien es el valor de {d.anioBase}. Por encima de cien, el importe medio ha
            crecido más que los precios; por debajo, menos.
          </p>
          <p>
            En {pension.anio}, la pensión media es de {entero(pension.valor)} euros al mes, en
            catorce pagas, y el salario medio, de {entero(salario.valor)} euros al mes, en doce y
            antes de impuestos.
          </p>
          <p>
            La pensión media no sigue a las mismas personas: cada año entran pensiones nuevas (
            {entero(altas.valor)} euros al mes de media en {altas.anio}) y terminan otras más bajas
            ({entero(bajas.valor)} euros). La pensión de quien ya la cobraba sube con la
            revalorización de cada año. El salario medio también cambia con quién trabaja y cuántas
            horas.
          </p>
        </>
      }
    />
  );
}

function GraficoVivienda() {
  const d = datosMayores().vivienda;
  const [antes, despues] = d.anios;
  const conPadres = extremos(d.jovenes.conPadres.puntos);
  const cambio = (g: typeof d.mayores, nombre: string) => {
    const { primero, ultimo } = extremos(g.propia.puntos);
    return { nombre, antes: primero.valor, despues: ultimo.valor };
  };

  return (
    <GraficoSeries
      titulo="Personas que residen en vivienda propia sin convivir con sus padres, por edad"
      titular={titularCaidaPorEdad(
        'la vivienda propia',
        d.anios,
        cambio(d.adultos, d.adultos.grupo),
        cambio(d.mayores, d.mayores.grupo.replace(/^(\d+).*$/, 'desde los $1 años')),
        puntosAPorcentaje,
      )}
      tipos={['calculo']}
      descripcion="Porcentaje de las personas de cada edad que viven en un hogar propietario de su vivienda y sin su padre ni su madre. Unidad: porcentaje de la población de esa edad."
      tipo="barras-agrupadas"
      etiquetasX={d.grupos.map((g) => g.rotulo)}
      tituloX="Años de edad"
      series={seriesDeDosAnios(
        d.grupos.map((g) => g.propia.puntos),
        d.anios,
      )}
      unidadEje="Porcentaje de la población de esa edad"
      decimales={1}
      decimalesEje={0}
      alto={340}
      fuentes={d.mayores.propia.dato}
      nota="El porcentaje es sobre todas las personas de esa edad, también las que viven con sus padres. La propiedad es del hogar, no de cada persona."
      comoLeerlo={
        <>
          <p>
            El denominador son todas las personas del grupo de edad. Por eso el porcentaje baja por
            dos vías: porque quien se ha independizado vive menos en propiedad y porque hay más
            personas que siguen con sus padres. De {d.jovenes.grupo.replace(/^de /, '')}, vivían con
            su padre o su madre el {puntosAPorcentaje(conPadres.primero.valor)} en {antes} y el{' '}
            {puntosAPorcentaje(conPadres.ultimo.valor)} en {despues}.
          </p>
          <p>
            Cuenta a quien vive en un hogar propietario, con hipoteca o sin ella, aunque el dueño
            sea su pareja, un hijo u otra persona de la casa.
          </p>
        </>
      }
    />
  );
}

/** Lo que la tarjeta ya decía de la pobreza de las personas mayores, con sus gráficos. */
function PobrezaDeLosMayores() {
  const d = datosMitos().pobreza;
  const arope = extremos(d.arope.puntos);
  const oaip = extremos(d.oaip.puntos);
  const minima = variacion(d.minimaJubilacion.puntos);
  const pnc = variacion(d.pnc.puntos);

  return (
    <>
      <p>
        <strong>Una parte, no la mayoría.</strong> Según Eurostat, el{' '}
        {puntosAPorcentaje(arope.ultimo.valor)} de las personas mayores estaba en riesgo de pobreza
        o exclusión social en {arope.ultimo.anio}; según la OCDE, el{' '}
        {puntosAPorcentaje(oaip.ultimo.valor)} tenía en {oaip.ultimo.anio} una renta por debajo de
        su umbral de pobreza. Las dos cifras son de personas mayores, cobren o no una pensión.
      </p>
      <GraficoSeries
        titulo="Dos indicadores de riesgo de pobreza de las personas mayores"
        titular={recorrido({
          sujeto: 'La pobreza o exclusión social de los mayores',
          puntos: d.arope.puntos,
          valor: puntosAPorcentaje,
          porcentaje: true,
          cola: ', según Eurostat',
        })}
        tipos={['observado']}
        descripcion="Pobreza o exclusión social (Eurostat) y pobreza de renta (OCDE). Unidad: porcentaje de la población de esa edad."
        series={[
          {
            clave: 'arope',
            etiqueta: 'Pobreza o exclusión social (Eurostat)',
            color: 'pensiones',
            puntos: d.arope.puntos,
          },
          {
            clave: 'oaip',
            etiqueta: 'Pobreza de renta (OCDE)',
            color: 'pensiones-medio',
            puntos: d.oaip.puntos,
          },
        ]}
        unidadEje="Porcentaje de la población de esa edad"
        decimales={1}
        decimalesEje={0}
        incluirCero
        alto={360}
        fuentes={[d.arope.dato, d.oaip.dato]}
        nota="Los dos indicadores no son comparables entre sí: usan edades de referencia, umbrales y definiciones de renta distintos. Perímetro no verificado en las fuentes consultadas."
        comoLeerlo={
          <>
            <p>
              El indicador de Eurostat pasa de {puntosAPorcentaje(arope.primero.valor)} en{' '}
              {arope.primero.anio} a {puntosAPorcentaje(arope.ultimo.valor)} en {arope.ultimo.anio};
              el de la OCDE, de {puntosAPorcentaje(oaip.primero.valor)} en {oaip.primero.anio} a{' '}
              {puntosAPorcentaje(oaip.ultimo.valor)} en {oaip.ultimo.anio}.
            </p>
            <p>
              El primero es un indicador de «pobreza o exclusión social»; el segundo mide la renta
              por debajo de un umbral relativo a la mediana y, por ser relativo, cambia cuando
              cambia la renta mediana, no solo la de los pensionistas. Ninguno de los dos mide la
              situación de «los pensionistas» como grupo, sino la de las personas mayores.
            </p>
          </>
        }
      />

      <GraficoSeries
        titulo="Pensión mínima de jubilación y pensión no contributiva, en euros al año"
        titular={recorrido({
          sujeto: 'La pensión mínima de jubilación',
          puntos: d.minimaJubilacion.puntos,
          valor: entero,
          unidad: 'euros corrientes al año',
        })}
        tipos={['observado']}
        descripcion="Cuantía mínima anual de la jubilación del titular de sesenta y cinco años sin cónyuge a cargo y cuantía de la pensión no contributiva. Unidad: euros al año."
        series={[
          {
            clave: 'minima',
            etiqueta: 'Pensión mínima de jubilación',
            color: 'pensiones',
            puntos: d.minimaJubilacion.puntos,
          },
          {
            clave: 'pnc',
            etiqueta: 'Pensión no contributiva',
            color: 'pensiones-medio',
            puntos: d.pnc.puntos,
          },
        ]}
        unidadEje="Euros al año"
        decimales={2}
        incluirCero
        alto={340}
        fuentes={[d.minimaJubilacion.datos[0], d.pnc.datos[0]].flatMap((x) =>
          x === undefined ? [] : [x],
        )}
        nota="Importes en euros corrientes, sin comparar con un umbral de pobreza."
        comoLeerlo={
          <>
            <p>
              La pensión mínima de jubilación pasa de {entero(minima.valorDesde)} euros al año en{' '}
              {minima.desde} a {entero(minima.valorHasta)} en {minima.hasta}; la no contributiva, de{' '}
              {entero(pnc.valorDesde)} a {entero(pnc.valorHasta)} euros en los mismos años.
            </p>
            <p>
              Son importes de referencia de las prestaciones, en euros corrientes. La regla de las
              pensiones mínimas toma como referencia el umbral de pobreza de un hogar de dos
              adultos.
            </p>
          </>
        }
      />
      <BloqueDiferido Cuerpo={CuerpoPobreza} />
      <FuentesDesplegables
        datos={[...d.minimaJubilacion.datos, ...d.pnc.datos]}
        titulo="Normas de la pensión mínima de jubilación y de la pensión no contributiva de cada año"
        resumen={`Ver las normas de cada año (${d.minimaJubilacion.datos.length + d.pnc.datos.length} datos)`}
      />
    </>
  );
}

export function TarjetaMayores({ mito, indice, total }: TarjetaProps) {
  const { pobreza, vivienda } = datosMayores();
  const mayores = extremos(pobreza.mayores.sinAlquiler.puntos).ultimo;
  const propiaMayores = extremos(vivienda.mayores.propia.puntos);
  const propiaAdultos = extremos(vivienda.adultos.propia.puntos);
  const [jovenesMayores, masMayores] = pobreza.tramos;
  const todasLasEdades = extremos(pobreza.totalEurostat.puntos).ultimo;

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[{ slug: 'tipos-de-pension' }, { slug: 'otros-sistemas' }]}
      respuesta={
        <>
          <Clave>No, con estas tres medidas.</Clave> En {mayores.anio}, la tasa de riesgo de pobreza
          de las personas de {pobreza.mayores.grupo} ({puntosAPorcentaje(mayores.valor)}) es la más
          baja de los cinco grupos de edad. {titularReales()}. Reside en vivienda propia sin
          convivir con sus padres el {puntosAPorcentaje(propiaAdultos.ultimo.valor)} de las personas{' '}
          {vivienda.adultos.grupo} ({puntosAPorcentaje(propiaAdultos.primero.valor)} en{' '}
          {propiaAdultos.primero.anio}) y el {puntosAPorcentaje(propiaMayores.ultimo.valor)} de las
          de {vivienda.mayores.grupo} ({puntosAPorcentaje(propiaMayores.primero.valor)}).
        </>
      }
      resumen={
        jovenesMayores === undefined || masMayores === undefined ? undefined : (
          <p>
            Entre los mayores hay diferencias: según Eurostat, la tasa de riesgo de pobreza es del{' '}
            {puntosAPorcentaje(jovenesMayores.valor)} {jovenesMayores.grupo} y del{' '}
            {puntosAPorcentaje(masMayores.valor)} entre las personas de {masMayores.grupo}, casi la
            de todas las edades ({puntosAPorcentaje(todasLasEdades.valor)}).
          </p>
        )
      }
      medible={
        <p>
          Las tasas de pobreza cambian con el indicador, el umbral, la edad que se considere y lo
          que se compute como renta. La tarjeta no mide otras situaciones, como la salud, la
          dependencia, la soledad o el desempleo.
        </p>
      }
    >
      <GraficoPobrezaPorEdad />
      <GraficoPensionYSalario />
      <GraficoVivienda />
      <p>{CREDITO_IDEA_GRAFICOS}</p>

      <h3>¿Cuántas personas mayores están en riesgo de pobreza?</h3>
      <PobrezaDeLosMayores />
    </Afirmacion>
  );
}
