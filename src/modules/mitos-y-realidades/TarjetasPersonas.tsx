/**
 * Tarjetas de las afirmaciones sobre cotizantes, cotizaciones y edad de jubilación. Toda cifra sale
 * de /data a través de `datos-mitos.ts`; los textos no llevan dígitos.
 */
import { PeopleRatio } from '../../components/PeopleRatio';
import { formatearNumero } from '../../engine/formato';
import { recorrido } from '../../engine/titulares';
import type { Columna } from '../../components/DataTable';
import { Link } from 'react-router-dom';
import { formatearDuracion, formatearPorcentaje } from '../../engine/formato';
import { extremos, valorEn, variacion } from '../../engine/series-historicas';
import { minimoPorValor } from '../../engine/mitos';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { GraficoSeries } from '../historico/GraficoSeries';
import { Collapsible } from '../../components/Collapsible';
import { SourceLine } from '../../components/SourceLine';
import {
  decimal1,
  decimal2,
  entero,
  euros,
  millonesEuros,
  variacionRelativa,
} from '../historico/formatos';
import { Afirmacion, Clave, type Mito } from './Afirmacion';
import { TablaConFuente } from './bloques';
import { datosMitos } from './datos-mitos';
import { datosJubilados } from './datos-jubilados';
import { ETIQUETA_PERSONA, ETIQUETA_SEXO } from '../cobrado-frente-a-cotizado/etiquetas';

interface TarjetaProps {
  readonly mito: Mito;
  readonly indice: number;
  readonly total: number;
}

type FilaTexto = Record<string, string | number | null>;

const MESES_POR_ANIO = 12;

export function TarjetaCotizantes({ mito, indice, total }: TarjetaProps) {
  const d = datosMitos().cotizantes;
  const medidas = [
    {
      clave: 'diciembre',
      etiqueta: 'Por pensionista (diciembre)',
      color: 'tinta',
      serie: d.porPensionistaDiciembre,
    },
    {
      clave: 'mediaAnual',
      etiqueta: 'Por pensión (media anual)',
      color: 'neutro-medio',
      serie: d.porPensionMediaAnual,
    },
    {
      clave: 'alternativa',
      etiqueta: 'Por pensión (último día de diciembre)',
      color: 'apagado',
      serie: d.porPensionUltimoDia,
    },
  ] as const;
  const variaciones = medidas.map((m) => ({ ...m, v: variacion(m.serie.puntos) }));
  const apoyo = variacion(d.apoyoAgeing.puntos);
  const serieDic = {
    ...extremos(d.porPensionistaDiciembre.puntos),
    minimo: minimoPorValor(d.porPensionistaDiciembre.puntos),
  };
  const dependencia = variacion(d.dependenciaAgeing.puntos);
  const nec = d.necesaria;
  const todas = d.necesariaTodas;
  const conMinimos = d.necesariaConMinimos;
  const gasto = d.gastoPrestaciones;
  const exc = d.cotizacionesExcluidas;

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[{ slug: 'cotizantes-y-pensionistas' }, { slug: 'proyecciones' }]}
      respuesta={
        serieDic.ultimo.valor > serieDic.minimo.valor &&
        serieDic.ultimo.anio > serieDic.minimo.anio ? (
          <>
            <Clave>En los últimos años, no; en las proyecciones, sí.</Clave>{' '}
            {`Desde ${String(serieDic.minimo.anio)}, los afiliados por pensionista han pasado de ${decimal2(serieDic.minimo.valor)} a ${decimal2(serieDic.ultimo.valor)} en ${String(serieDic.ultimo.anio)}, aunque siguen por debajo de los ${decimal2(serieDic.primero.valor)} de ${String(serieDic.primero.anio)}.`}
          </>
        ) : (
          <>
            <Clave>Sí.</Clave>{' '}
            {`Los afiliados por pensionista han pasado de ${decimal2(serieDic.primero.valor)} en ${String(serieDic.primero.anio)} a ${decimal2(serieDic.ultimo.valor)} en ${String(serieDic.ultimo.anio)}.`}
          </>
        )
      }
      resumen={
        <>
          <p>
            La Comisión Europea proyecta que los cotizantes por cada cien pensionistas{' '}
            {apoyo.valorHasta < apoyo.valorDesde ? 'bajen' : 'suban'} de{' '}
            {decimal1(apoyo.valorDesde)} en {apoyo.desde} a {decimal1(apoyo.valorHasta)} en{' '}
            {apoyo.hasta}.
          </p>
          <p>
            Para que las cotizaciones sin MEI ni cese de actividad pagaran todas las prestaciones
            contributivas de la Seguridad Social (pensiones, incapacidad temporal y otras, sin
            Clases Pasivas), en {nec.anio} habrían hecho falta {decimal2(nec.necesaria)} afiliados
            por pensionista; hubo {decimal2(d.actual)}, con la media anual de afiliados (cálculo de
            la web).
          </p>
          <Collapsible titulo="Cómo se calcula">
            <p>
              Afiliados necesarios = gasto anual en prestaciones contributivas ÷ cotización anual
              media por afiliado; se supone que cada afiliado más cotizaría lo mismo que la media.
              El gasto es de {millonesEuros(gasto.total)} en {nec.anio} (obligaciones reconocidas):{' '}
              {millonesEuros(gasto.pensiones)} en pensiones,{' '}
              {millonesEuros(gasto.incapacidadTemporal)} en incapacidad temporal y{' '}
              {millonesEuros(gasto.resto)} en el resto. No incluye el complemento a mínimos, que se
              financia con aportaciones del Estado. La cotización media sale de las cotizaciones
              sociales del presupuesto de la Seguridad Social (derechos reconocidos) sin las del
              MEI, que van al Fondo de Reserva ({millonesEuros(exc.mei)}), ni las de cese de
              actividad de los autónomos, que financian esa prestación (
              {millonesEuros(exc.ceseActividad)}). Quedan {millonesEuros(d.cotizacionesConDerecho)};
              entre la media anual de afiliados, son {euros(nec.cotizacionPorAfiliado)} por afiliado
              al año. Las de formación profesional, desempleo y FOGASA no entran en el presupuesto
              de la Seguridad Social.
            </p>
            <p>
              Las de accidentes de trabajo y enfermedades profesionales (
              {millonesEuros(exc.accidentes)}) se cuentan: el gasto incluye las prestaciones
              derivadas de esas contingencias. Con ese gasto harían falta{' '}
              {entero(nec.afiliadosNecesarios)} afiliados; divididos entre los{' '}
              {entero(nec.afiliadosNecesarios / nec.necesaria)} pensionistas de diciembre, salen{' '}
              {decimal2(nec.necesaria)} por pensionista. La ratio que hubo, {decimal2(d.actual)},
              divide la misma media anual de afiliados entre los mismos pensionistas; la de
              diciembre es de {decimal2(serieDic.ultimo.valor)}. Las cotizaciones cubren así el{' '}
              {formatearPorcentaje(d.actual / nec.necesaria, { decimales: 1 })} de ese gasto.
            </p>
            <p>Con otras delimitaciones:</p>
            <ul>
              <li>
                Si las mismas cotizaciones pagaran además el complemento a mínimos (
                {millonesEuros(gasto.complementoMinimos)}): {decimal2(conMinimos.necesaria)}{' '}
                afiliados por pensionista.
              </li>
              <li>
                Todas las cotizaciones sociales ({millonesEuros(d.cotizacionesTotales)}, MEI y cese
                de actividad incluidos) frente a ese gasto con el complemento a mínimos y la
                prestación por cese de actividad: {decimal2(todas.necesaria)}.
              </li>
            </ul>
            <SourceLine datos={d.datosNecesaria} titulo="Afiliados necesarios por pensionista" />
          </Collapsible>
        </>
      }
      medible={
        <p>
          «Afiliado» es una situación de alta en la Seguridad Social, no una persona: quien tiene
          más de un alta cuenta más de una vez. Tampoco es lo mismo que «cotizante», que incluye
          también a los desempleados con prestación y los convenios especiales.
        </p>
      }
    >
      <GraficoSeries
        titulo="Afiliados por pensionista o por pensión, con tres definiciones"
        titular={recorrido({
          sujeto: 'La relación',
          puntos: d.porPensionistaDiciembre.puntos,
          valor: decimal2,
          unidad: 'afiliados por pensionista',
        })}
        tipos={['calculo']}
        apoyo={
          <PeopleRatio
            grupos={[serieDic.primero, serieDic.ultimo].map((p) => ({
              rotulo: String(p.anio),
              valor: p.valor,
            }))}
            numerador="afiliados"
            denominador="pensionista"
          />
        }
        descripcion="Cocientes calculados con las series de la Seguridad Social. Unidad: afiliados por pensionista o por pensión."
        series={medidas.map((m) => ({
          clave: m.clave,
          etiqueta: m.etiqueta,
          color: m.color,
          puntos: m.serie.puntos,
        }))}
        unidadEje="Afiliados por pensionista o por pensión"
        decimales={2}
        decimalesEje={1}
        incluirCero
        alto={360}
        fuentes={medidas.map((m) => m.serie.dato)}
        nota="Cálculo de la web: la Seguridad Social no publica estas razones. El numerador cuenta afiliados (relaciones laborales en alta, con pluriempleo); el denominador, pensionistas (personas) o pensiones (una persona puede cobrar varias)."
        comoLeerlo={
          <>
            <p>
              {variaciones
                .map(
                  (m) =>
                    `${m.etiqueta}: de ${decimal2(m.v.valorDesde)} en ${m.v.desde} a ${decimal2(m.v.valorHasta)} en ${m.v.hasta}${m.v.relativa === null ? '' : ` (${variacionRelativa(m.v.relativa)})`}`,
                )
                .join('; ')}
              .
            </p>
            <p>
              Las tres líneas son afiliados entre pensionistas o pensiones, no cotizantes entre
              pensionistas. El nivel y el signo de la tendencia dependen de la definición y del
              periodo elegido. El doble cómputo (pluriempleo, regímenes especiales, personas que
              cobran más de una pensión) afecta al nivel y solo a la tendencia si cambia su peso.
            </p>
          </>
        }
      />

      <GraficoSeries
        titulo="Dos medidas proyectadas por el Ageing Report de la Comisión Europea"
        titular={recorrido({
          sujeto: 'Los cotizantes por cada cien pensionistas',
          plural: true,
          puntos: d.apoyoAgeing.puntos,
          valor: decimal1,
          cola: ', según la proyección de la Comisión Europea',
        })}
        tipos={['proyeccion']}
        descripcion="Escenario de referencia, proyección publicada por la fuente. Unidad: personas por cada cien."
        series={[
          {
            clave: 'apoyo',
            etiqueta: 'Cotizantes por cada cien pensionistas',
            color: 'tinta',
            puntos: d.apoyoAgeing.puntos,
          },
          {
            clave: 'dependencia',
            etiqueta: 'Mayores por cada cien en edad de trabajar',
            color: 'neutro-medio',
            puntos: d.dependenciaAgeing.puntos,
          },
        ]}
        unidadEje="Personas por cada cien"
        decimales={1}
        incluirCero
        alto={360}
        fuentes={[d.apoyoAgeing.dato, d.dependenciaAgeing.dato]}
        nota="Proyecciones publicadas por la fuente con hipótesis demográficas y de empleo; no son datos observados. Las dos medidas tienen definiciones distintas: la primera cuenta cotizantes y pensionistas públicos; la segunda, población por edades."
        comoLeerlo={
          <>
            <p>
              El ratio de apoyo proyectado pasa de {decimal1(apoyo.valorDesde)} en {apoyo.desde} a{' '}
              {decimal1(apoyo.valorHasta)} en {apoyo.hasta}; la dependencia de los mayores, de{' '}
              {decimal1(dependencia.valorDesde)} en {dependencia.desde} a{' '}
              {decimal1(dependencia.valorHasta)} en {dependencia.hasta}.
            </p>
            <p>
              Una proyección no es una predicción: depende de las hipótesis de fecundidad,
              mortalidad, migración y empleo de la fuente. Las dos medidas pueden moverse en
              direcciones distintas porque no miden lo mismo.
            </p>
          </>
        }
      />
    </Afirmacion>
  );
}

export function TarjetaJubilados({ mito, indice, total }: TarjetaProps) {
  const d = datosJubilados();
  const filas: FilaTexto[] = d.filas.map((f) => ({
    persona: ETIQUETA_PERSONA[f.persona],
    sexo: ETIQUETA_SEXO[f.sexo],
    imputable: f.imputable,
    total: f.total,
  }));
  const columnas: Columna<FilaTexto>[] = [
    { clave: 'persona', titulo: 'Persona tipo' },
    { clave: 'sexo', titulo: 'Sexo' },
    {
      clave: 'imputable',
      titulo: 'Cotizado para la jubilación',
      tipo: 'numero',
      decimales: 2,
    },
    {
      clave: 'total',
      titulo: 'Todo el tipo de contingencias comunes',
      tipo: 'numero',
      decimales: 2,
    },
  ];
  const descuento = formatearPorcentaje(d.descuento, { maxDecimales: 2 });
  const edad = d.anio - d.cohorte;

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[
        { slug: 'cobrado-frente-a-cotizado' },
        { slug: 'como-se-calcula' },
        { slug: 'otros-sistemas' },
      ]}
      respuesta={
        <>
          <Clave>En promedio, sí.</Clave> Contando solo la parte de la cotización que corresponde a
          la jubilación, {d.devesa.cita} obtienen {decimal2(d.devesa.fdeaContributivo)} euros
          cobrados por cada euro cotizado con {entero(d.devesa.altas)} altas de jubilación de{' '}
          {d.devesa.anio}, sin complementos a mínimos y con el mismo descuento real para lo cotizado
          y lo cobrado ({formatearPorcentaje(d.devesa.descuento, { maxDecimales: 2 })}).
        </>
      }
      resumen={
        <>
          <p>
            Según el cálculo de la web (modelo {d.modelo}), quien nació en {d.cohorte} y se jubila
            en {d.anio} a los {edad} años con carrera completa cobrará entre{' '}
            {decimal2(d.imputable.minimo)} y {decimal2(d.imputable.maximo)}, en valor actual al{' '}
            {descuento} real, según su base y su sexo.
          </p>
          <p>
            Si se cuenta todo el tipo de contingencias comunes, que paga también otras prestaciones,
            el cociente de la web queda entre {decimal2(d.total.minimo)} y{' '}
            {decimal2(d.total.maximo)}.
          </p>
          <p className="mito-enlace-destacado">
            <Link to="/cobrado-frente-a-cotizado">
              Ver el cálculo completo en «Cobrado frente a cotizado»
            </Link>
          </p>
        </>
      }
      medible={
        <p>
          El cociente de la web es el de personas tipo (base mínima, media y máxima de cada año, con
          la misma carrera), no el de cada jubilado; el del conjunto de las altas es el de{' '}
          {d.devesa.cita}, con la Muestra Continua de Vidas Laborales ({decimal2(d.devesa.fdea)} con
          complementos a mínimos y el mismo descuento). Sin complementos, los autores obtienen{' '}
          {decimal2(d.devesa.dosDescuentos.fdeaContributivo)} si las pensiones se descuentan al{' '}
          {formatearPorcentaje(d.devesa.dosDescuentos.pensiones, { decimales: 2 })} y las
          cotizaciones al {formatearPorcentaje(d.devesa.descuento, { decimales: 2 })}. También
          cuentan solo la parte de la cotización que atribuyen a la jubilación. La cifra cambia con
          el tipo de descuento, con la parte del tipo de cotización que se impute a la jubilación y
          con las prestaciones que se cuenten (viudedad, complemento a mínimos); «Cobrado frente a
          cotizado» muestra cada variante.
        </p>
      }
      tituloDetalle="Confianza del modelo"
      detalle={
        <p>
          Las salidas de {d.modelo} tienen confianza {d.datoM7.confidence}, porque su contraste con
          un cálculo publicado no cuadra del todo. El contraste está en «Cobrado frente a cotizado».
        </p>
      }
    >
      <TablaConFuente
        titulo={`Euros cobrados por cada euro cotizado: personas nacidas en ${String(d.cohorte)}`}
        columnas={columnas}
        filas={filas}
        fuentes={[d.datoM7, ...d.devesa.datos]}
        pie={`Valor actual en la fecha de jubilación, al ${descuento} real; sin viudedad ni complemento a mínimos.`}
      />
      <ComoLeerlo>
        <p>
          Cada cifra divide el valor actual de las pensiones de jubilación que se esperan cobrar
          (ponderadas por la probabilidad de seguir con vida, con la mortalidad del INE de su
          generación) entre lo cotizado, capitalizado al mismo tipo. Por encima de uno, se espera
          cobrar más de lo que se cotizó. La primera columna cuenta solo la parte del tipo de
          contingencias comunes que corresponde al gasto en jubilación; la segunda, el tipo entero,
          que financia también otras prestaciones.
        </p>
      </ComoLeerlo>
    </Afirmacion>
  );
}

export function TarjetaEdad({ mito, indice, total }: TarjetaProps) {
  const d = datosMitos().edad;
  const legalUltimo = d.legal.mesesUltimo;
  const altas = d.altas.puntos;
  const { ultimo: ultimaAlta } = extremos(altas);
  const desde = d.legal.puntos[0]?.anio ?? 0;
  const salidaH = d.salidaHombres.puntos.filter((p) => p.anio >= desde);
  const salidaM = d.salidaMujeres.puntos.filter((p) => p.anio >= desde);
  const salidaUltimo = extremos(salidaH).ultimo;
  const salidaMUltimo = extremos(salidaM).ultimo;
  const legalAnioAltas = valorEn(d.legal.puntos, ultimaAlta.anio);

  const referencias: FilaTexto[] = [
    {
      medida:
        'Edad de jubilación actual de la OCDE (carrera ininterrumpida desde la entrada en el mercado laboral)',
      valor: `${typeof d.edadActualOcde.valor === 'number' ? decimal1(d.edadActualOcde.valor) : d.edadActualOcde.valor} años`,
    },
    {
      medida:
        'Periodo cotizado que permite jubilarse a la edad de referencia sin reducción (carrera larga)',
      valor: formatearDuracion(Number(d.carrera65.valor)),
    },
    {
      medida:
        'Meses de una carrera completa desde la entrada en el mercado laboral hasta la edad de referencia',
      valor: formatearDuracion(d.carreraCompleta.valor),
    },
  ];
  const columnas: Columna<FilaTexto>[] = [
    { clave: 'medida', titulo: 'Referencia' },
    { clave: 'valor', titulo: 'Valor' },
  ];

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[
        { slug: 'cotizantes-y-pensionistas' },
        { slug: 'como-se-calcula' },
        { slug: 'otros-sistemas' },
      ]}
      respuesta={
        <>
          <Clave>En promedio, sí:</Clave> la edad media de las altas de jubilación es de{' '}
          {decimal1(ultimaAlta.valor)} años en {ultimaAlta.anio}
          {legalAnioAltas === undefined
            ? ''
            : `, por debajo de la edad ordinaria legal de ese año (${formatearDuracion(Math.round(legalAnioAltas * MESES_POR_ANIO))})`}
          .
        </>
      }
      resumen={
        <p>
          La salida del mercado laboral es antes: la OCDE la estima en{' '}
          {decimal1(salidaUltimo.valor)} años en los hombres y {decimal1(salidaMUltimo.valor)} en
          las mujeres ({salidaUltimo.anio}).
        </p>
      }
      medible={
        <p>
          Cada medida tiene su definición y su población de referencia: la edad legal es una norma;
          la de las altas, el promedio de quienes se jubilan; la de la OCDE, una estimación de la
          salida del mercado laboral.
        </p>
      }
    >
      <GraficoSeries
        titulo="Cuatro medidas de la edad de jubilación"
        titular={
          legalAnioAltas === undefined || ultimaAlta.valor >= legalAnioAltas
            ? undefined
            : `La edad media de las altas es de ${decimal1(ultimaAlta.valor)} años en ${String(ultimaAlta.anio)}, por debajo de la edad ordinaria legal (${decimal1(legalAnioAltas)})`
        }
        tipos={['observado']}
        formatoValor={(v) => `${formatearNumero(v, { maxDecimales: 1 })} años`}
        descripcion="Edad legal ordinaria, edad media de las altas y edad efectiva de salida del mercado laboral (OCDE). Unidad: años."
        series={[
          {
            clave: 'legal',
            etiqueta: 'Edad ordinaria legal',
            color: 'tinta',
            puntos: d.legal.puntos,
          },
          {
            clave: 'altas',
            etiqueta: 'Edad media de las altas de jubilación',
            color: 'pensiones',
            puntos: altas,
          },
          {
            clave: 'salidaH',
            etiqueta: 'Salida efectiva, hombres (OCDE)',
            color: 'neutro-medio',
            puntos: salidaH,
          },
          {
            clave: 'salidaM',
            etiqueta: 'Salida efectiva, mujeres (OCDE)',
            color: 'apagado',
            puntos: salidaM,
          },
        ]}
        unidadEje="Años"
        decimales={1}
        decimalesEje={0}
        alto={380}
        fuentes={[
          ...d.legal.datos.slice(-1),
          d.altas.dato,
          d.salidaHombres.dato,
          d.salidaMujeres.dato,
        ]}
        nota="La edad legal es la edad ordinaria cuando no se alcanza el periodo cotizado de la carrera larga, expresada en años y fracción de año. La edad efectiva de salida es una estimación de la OCDE cuyo método no se ha consultado."
        comoLeerlo={
          <>
            <p>
              {legalUltimo === undefined
                ? ''
                : `La edad ordinaria legal de ${legalUltimo.anio} es de ${formatearDuracion(legalUltimo.valor)} de edad. `}
              La edad media de las altas de jubilación es de {decimal1(ultimaAlta.valor)} años en{' '}
              {ultimaAlta.anio}, y la edad efectiva de salida de los hombres, de{' '}
              {decimal1(salidaUltimo.valor)} años en {salidaUltimo.anio}.
            </p>
            <p>
              Las cuatro líneas no son intercambiables: una es una norma, otra el promedio de
              quienes se jubilan en un año, y las otras dos una estimación de salida del mercado
              laboral. La edad media de las altas mezcla las jubilaciones anticipadas, ordinarias y
              demoradas.
            </p>
          </>
        }
      />

      <TablaConFuente
        titulo="Otras referencias de edad y de carrera"
        columnas={columnas}
        filas={referencias}
        fuentes={[d.edadActualOcde.dato, d.carrera65.dato, d.carreraCompleta.dato]}
        pie="Los periodos se expresan en años y meses; la fuente los da en meses."
      />
    </Afirmacion>
  );
}
