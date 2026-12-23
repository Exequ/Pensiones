import { colorDeClase } from '../../components/coloresConcepto';
import { cuotaUltimoAnio, superaDesde, titularCuota } from '../../engine/titulares';
import { formatearPorcentaje } from '../../engine/formato';
import { GraficoSeries, type SerieGrafico } from '../historico/GraficoSeries';
import {
  diferencia,
  extremos,
  mayorVariacionInteranual,
  porcentajeDelPib,
  suma,
  variacion,
  type PuntoAnual,
} from '../../engine/series-historicas';
import { entero, millonesEuros, variacionRelativa, ETIQUETA_CLASE } from '../historico/formatos';
import { datosFilasEjecucion, datosFinanciacion } from '../historico/datos-financiacion';
import { UnidadFinanciera, type Unidad } from './unidad';
import { APARTADOS } from './apartados';
import { DefinicionFinanciacion } from './DefinicionFinanciacion';
import { BloqueDefiniciones } from '../historico/BloqueDefiniciones';

/** Ingresos y gastos no financieros, composición de los ingresos y gasto en pensiones por clase. */
export function Ejecucion({ unidad }: { unidad: Unidad }) {
  const d = datosFinanciacion();
  const { presupuesto, ejecucion, pib } = d;
  const filas = datosFilasEjecucion();
  const u = UnidadFinanciera(unidad);
  const conv = (p: readonly PuntoAnual[]) =>
    unidad === 'porcentaje' ? porcentajeDelPib(p, pib.puntos) : p;
  const fuentesPib = unidad === 'porcentaje' ? [pib.dato] : [];

  const resto = diferencia(
    diferencia(presupuesto.derechosNoFinancieros.puntos, ejecucion.cotizaciones.puntos),
    presupuesto.transferenciasEstado.puntos,
  );
  const ingresos = presupuesto.derechosNoFinancieros.puntos;
  const gastos = presupuesto.obligacionesNoFinancieras.puntos;
  const { ultimo: ultimoIngreso } = extremos(ingresos);
  const gastoUltimo = gastos.find((p) => p.anio === ultimoIngreso.anio)?.valor ?? 0;
  const salto = mayorVariacionInteranual(presupuesto.transferenciasEstado.puntos);
  const cotUltimo = ejecucion.cotizaciones.puntos.at(-1);
  const transfUltimo = presupuesto.transferenciasEstado.puntos.at(-1);
  const vCot = variacion(ejecucion.cotizaciones.puntos);

  const claseSeries: SerieGrafico[] = (
    [
      ['jubilacion', ejecucion.jubilacion],
      ['viudedad', ejecucion.viudedad],
      ['incapacidad', ejecucion.incapacidad],
      ['orfandad', ejecucion.orfandad],
      ['favor-familiares', ejecucion.favorFamiliares],
    ] as const
  ).map(([clave, s]) => ({
    clave,
    etiqueta: ETIQUETA_CLASE[clave] ?? clave,
    color: colorDeClase(clave),
    puntos: s.puntos,
  }));
  // Titulares: con importes o con su peso en el PIB, el resultado es el mismo.
  const fuentesIngreso = [
    ejecucion.cotizaciones.puntos,
    presupuesto.transferenciasEstado.puntos,
    resto,
  ];
  const pesoCotizaciones = cuotaUltimoAnio(ejecucion.cotizaciones.puntos, fuentesIngreso);
  const pesoEstado = cuotaUltimoAnio(presupuesto.transferenciasEstado.puntos, fuentesIngreso);
  const pct = (v: number) => formatearPorcentaje(v, { decimales: 0 });
  const titularIngresos =
    pesoCotizaciones === undefined || pesoEstado === undefined
      ? undefined
      : `Las cotizaciones son el ${pct(pesoCotizaciones.fraccion)} de los ingresos en ${String(pesoCotizaciones.anio)} y las transferencias corrientes del Estado, el ${pct(pesoEstado.fraccion)}`;
  const sumaPensiones = ejecucion.sumaPensiones.puntos;
  const vPensiones = variacion(sumaPensiones);
  const complemento = ejecucion.complementoMinimos.puntos;
  const conComplemento = suma(sumaPensiones, complemento);
  const ultimoComplemento = complemento.at(-1);

  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.ejecucion.destino}>
      <h2 id={APARTADOS.ejecucion.destino} tabIndex={-1}>
        {APARTADOS.ejecucion.titulo}
      </h2>
      <p>
        Ejecución del presupuesto del Sistema de la Seguridad Social a fin de ejercicio, por
        operaciones no financieras: importes reconocidos, no cobros ni pagos.
      </p>
      <BloqueDefiniciones>
        <p>
          El Sistema de la Seguridad Social presenta su presupuesto con una clasificación económica
          de ingresos y gastos. Las cifras de cada año son las de la ejecución a fin de ejercicio
          por operaciones no financieras, es decir, sin activos ni pasivos financieros. Son importes
          reconocidos en la contabilidad presupuestaria, no cobros ni pagos, y el gasto y su
          financiación se presentan por separado:
        </p>
        <DefinicionFinanciacion id="derechos-reconocidos-netos" />
        <DefinicionFinanciacion id="gasto-frente-a-financiacion" />
      </BloqueDefiniciones>

      <GraficoSeries
        titulo="Ingresos y gastos no financieros del Sistema"
        titular={superaDesde('Los gastos', 'superan a los ingresos', gastos, ingresos)}
        tipos={unidad === 'porcentaje' ? ['calculo'] : ['observado']}
        ancho="completo"
        diferenciaEntre={['ingresos', 'gastos']}
        descripcion={`Derechos y obligaciones reconocidos por operaciones no financieras. Unidad: ${u.descripcion}.`}
        series={[
          {
            clave: 'ingresos',
            etiqueta: 'Ingresos no financieros',
            puntos: conv(ingresos),
            color: 'neutro-medio',
          },
          {
            clave: 'gastos',
            etiqueta: 'Gastos no financieros',
            puntos: conv(gastos),
            color: 'tinta',
          },
        ]}
        unidadEje={u.eje}
        divisorEje={u.divisor}
        decimales={u.decimales}
        decimalesEje={u.decimalesEje}
        incluirCero
        fuentes={[
          presupuesto.derechosNoFinancieros.dato,
          presupuesto.obligacionesNoFinancieras.dato,
          ...fuentesPib,
        ]}
        nota="Capítulos de operaciones no financieras de la clasificación económica de la fuente; ejecución acumulada a fin de ejercicio."
        comoLeerlo={
          <>
            <p>
              En {ultimoIngreso.anio}, los ingresos no financieros reconocidos fueron de{' '}
              {millonesEuros(ultimoIngreso.valor)} y los gastos, de {millonesEuros(gastoUltimo)}. La
              distancia entre las dos líneas es el saldo no financiero, que se analiza en la sección
              siguiente.
            </p>
            <p>
              Los gastos incluyen las pensiones contributivas y también otras prestaciones
              (incapacidad temporal, nacimiento y cuidado de menor, prestaciones no contributivas,
              ingreso mínimo vital…). Esta gráfica no separa cuáles se financian con cotizaciones y
              cuáles con transferencias.
            </p>
          </>
        }
      />

      <div className="paneles-graficos">
        <GraficoSeries
          titulo="De dónde proceden los ingresos no financieros"
          titular={titularIngresos}
          tipos={['observado', 'calculo']}
          descripcion="Cotizaciones sociales, transferencias corrientes del Estado y organismos autónomos y resto (por diferencia), en derechos reconocidos netos. Unidad: miles de millones de euros."
          tipo="barras-apiladas"
          series={[
            {
              clave: 'cot',
              color: 'cotizaciones',
              etiqueta: 'Cotizaciones sociales',
              puntos: ejecucion.cotizaciones.puntos,
            },
            {
              clave: 'estado',
              color: 'estado',
              etiqueta: 'Transferencias corrientes del Estado y OO. AA.',
              puntos: presupuesto.transferenciasEstado.puntos,
            },
            {
              clave: 'resto',
              etiqueta: 'Resto (por diferencia)',
              puntos: resto,
              color: 'neutro-medio',
            },
          ]}
          unidadEje="Miles de millones de euros"
          divisorEje={1000}
          decimalesEje={0}
          decimales={0}
          fuentes={[
            ejecucion.cotizaciones.dato,
            presupuesto.transferenciasEstado.dato,
            presupuesto.derechosNoFinancieros.dato,
          ]}
          nota="Importes en derechos reconocidos netos, no en caja. «Resto (por diferencia)» es un cálculo propio (dato derivado): ingresos no financieros menos cotizaciones menos transferencias corrientes del Estado y organismos autónomos; incluye las demás transferencias, tasas, ingresos patrimoniales y de capital."
          comoLeerlo={
            <>
              <p>
                Las cotizaciones sociales pasan de {entero(vCot.valorDesde)} millones de euros en{' '}
                {vCot.desde} a {entero(cotUltimo?.valor ?? 0)} en {vCot.hasta} (
                {variacionRelativa(vCot.relativa ?? 0)}). Las transferencias corrientes del Estado
                fueron de {millonesEuros(transfUltimo?.valor ?? 0)} en {transfUltimo?.anio ?? ''}.
                {salto === null
                  ? ''
                  : ` La mayor variación entre dos años consecutivos de las transferencias es la de ${salto.desde} a ${salto.hasta}: de ${entero(salto.valorDesde)} a ${entero(salto.valorHasta)} millones de euros.`}
              </p>
              <p>
                La gráfica muestra de dónde procede cada euro de ingreso reconocido, no por qué
                cambia su composición. Un cambio en la composición puede deberse a cambios de
                criterio de clasificación o de financiación entre años; el desglose de las
                transferencias por finalidad no está disponible en los datos consultados.
              </p>
              <p>
                «Transferencias corrientes del Estado y organismos autónomos» es la fila de ingresos
                cuyo origen es el Estado o sus organismos autónomos, clasificada por origen y no por
                finalidad. No equivale a «aportación del Estado»: el Tribunal de Cuentas cifra por
                finalidad las transferencias corrientes (apoyo al equilibrio presupuestario y costes
                que el Informe del Pacto de Toledo considera ajenos a la Seguridad Social) y cita
                aparte las aportaciones de naturaleza no contributiva. Las dos cifras no coinciden y
                con los datos consultados no se pueden conciliar una a una.
              </p>
            </>
          }
        />

        <GraficoSeries
          titulo="Gasto en pensiones contributivas por clase"
          titular={titularCuota(
            ejecucion.jubilacion.puntos,
            claseSeries.map((s) => s.puntos),
            'del gasto en pensiones contributivas',
            'va a jubilación',
          )}
          tipos={['observado']}
          descripcion="Obligaciones reconocidas por pensiones contributivas del Sistema, por clase. Unidad: miles de millones de euros."
          tipo="barras-apiladas"
          series={claseSeries}
          unidadEje="Miles de millones de euros"
          divisorEje={1000}
          decimales={0}
          fuentes={[filas.sumaPensiones, filas.complementoMinimos]}
          nota="No se incluyen Clases Pasivas ni pensiones no contributivas. En la ejecución, el complemento a mínimos de las pensiones contributivas se anota en el capítulo de transferencias corrientes, en una fila propia del bloque de las pensiones no contributivas y los complementos a mínimos; no forma parte de la fila que suma las pensiones de las cinco clases y por eso no está en estas barras. El nombre de cada fila en la fuente está en «Fuentes»."
          comoLeerlo={
            <>
              <p>
                El gasto en pensiones contributivas pasa de {entero(vPensiones.valorDesde)} millones
                de euros en {vPensiones.desde} a {entero(vPensiones.valorHasta)} en{' '}
                {vPensiones.hasta} ({variacionRelativa(vPensiones.relativa ?? 0)}). El complemento a
                mínimos, que la ejecución anota en una fila propia, fue de{' '}
                {millonesEuros(ultimoComplemento?.valor ?? 0)} en {ultimoComplemento?.anio ?? ''};
                sumado a las pensiones, el total es de{' '}
                {millonesEuros(conComplemento.at(-1)?.valor ?? 0)}.
              </p>
              <p>
                Las obligaciones reconocidas son el gasto que la ejecución imputa al año, no los
                pagos realizados, que la fuente publica aparte. El total depende de si se incluye o
                no el complemento a mínimos: ambas versiones se usan después para medir el gasto
                como porcentaje del PIB.
              </p>
            </>
          }
        />
      </div>
    </section>
  );
}
