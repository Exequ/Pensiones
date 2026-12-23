import { PARTES_FINANCIERO } from './apartados';
import { MODELO } from './ids-datos';
import { recorrido } from '../../engine/titulares';
import { Link } from 'react-router-dom';
import { DataTable } from '../../components/DataTable';
import { Collapsible } from '../../components/Collapsible';
import { SourceLine } from '../../components/SourceLine';
import { formatearNumero, formatearPorcentaje } from '../../engine/formato';
import { valorEn } from '../../engine/series-historicas';
import { decimal1 } from '../historico/formatos';
import type { DatosFinanciero } from './datos-financiero';
import { GraficoProyeccion } from './GraficoProyeccion';
import { COL4 } from './ids-financiero';
import {
  columnaM4,
  filasLimite,
  maximoDe,
  rentabilidadImplicita,
  rentabilidadReal,
  seriesFinanciacionAdicional,
  seriesFondoFlujos,
  seriesFondoValor,
  tituloConEscenario,
} from './series-financiero';
import { TextoDividido } from '../../components/TextoDividido';

const MIL = 1000;

/** Gráficos del Fondo de Reserva: valor, dotaciones y disposiciones con el límite legal, y financiación adicional. */
export function FinancieroFondo({ d }: { d: DatosFinanciero }) {
  const valor = columnaM4(d, COL4.fondo);
  const disposicion = columnaM4(d, COL4.disposicion);
  const adicional = columnaM4(d, COL4.financiacionAdicional);
  const pico = maximoDe(valor);
  const ultimo = valor.at(-1);
  const ultimaDisposicion = ultimo === undefined ? undefined : valorEn(disposicion, ultimo.anio);
  const rentabilidad = rentabilidadImplicita(d);
  const rentabilidadConstante = Math.abs(rentabilidad.maxima - rentabilidad.minima) < 1e-6;
  const igualEnTodos = d.escenarios.every((e) => {
    const r = rentabilidadImplicita(d, e.id);
    return (
      Math.abs(r.minima - rentabilidad.minima) < 1e-6 &&
      Math.abs(r.maxima - rentabilidad.maxima) < 1e-6
    );
  });
  const valorInicial = d.filaObservada.valores[COL4.fondo];
  const filas = filasLimite(d);
  const conDisposicion = filas.filter((f) => f.disposicion > 0);
  const coincidentes = conDisposicion.filter(
    (f) => f.disposicionSobreLimite !== null && Math.abs(f.disposicionSobreLimite - 100) < 1e-6,
  );
  const primerAnioDisposicion = disposicion.find((p) => p.valor > 0)?.anio;
  const ultimoAnioAdicional = adicional.at(-1)?.anio;
  const ultimaAdicional = adicional.at(-1)?.valor;

  return (
    <>
      <h3 id={PARTES_FINANCIERO.fondo.destino} tabIndex={-1}>
        {PARTES_FINANCIERO.fondo.titulo}
      </h3>
      <p>
        En el modelo, el Fondo de Reserva se nutre del MEI y, a partir del primer año en que la ley
        lo permite, puede usarse para cubrir déficit con un límite anual expresado en porcentaje del
        PIB. Lo que el Fondo no cubre aparece como financiación adicional.
      </p>
      <Collapsible titulo="Dónde está la historia del Fondo" tipo="explicacion">
        <p>
          <Link to="/hucha">La «hucha» de las pensiones</Link> muestra la evolución histórica del
          Fondo, sus dotaciones y disposiciones y las reglas de disposición; aquí se añade lo que
          resulta del modelo.
        </p>
      </Collapsible>
      <TextoDividido titulo="De qué valor parte el modelo" tipo="metodo" minimo={8}>
        El Fondo se valora a precio de adquisición en el histórico. Según la descripción del modelo,
        la proyección parte de un valor a precio de adquisición
        {valorInicial === undefined
          ? ''
          : ` (${formatearNumero(valorInicial, { decimales: 0 })} millones de euros a fin de ${d.filaObservada.anio}, el de la fila observada de la salida)`}{' '}
        y lo hace crecer con una rentabilidad nominal constante supuesta sobre el saldo del año
        anterior, más la dotación y menos la disposición; no es valor de mercado. En la salida, la
        rentabilidad nominal anual implícita es de{' '}
        {rentabilidadConstante
          ? `${formatearPorcentaje(rentabilidad.minima, { decimales: 2 })} (la misma todos los años${igualEnTodos ? ' y en todos los escenarios' : ''})`
          : `entre ${formatearPorcentaje(rentabilidad.minima, { decimales: 2 })} y ${formatearPorcentaje(rentabilidad.maxima, { decimales: 2 })}`}
        , calculada a partir del valor, la dotación y la disposición de cada año. Con el IPC del
        escenario mostrado ({formatearPorcentaje(d.escenario.ipc, { maxDecimales: 2 })}), la
        rentabilidad real que resulta es de{' '}
        {formatearPorcentaje(rentabilidadReal(rentabilidad.minima, d.escenario.ipc), {
          decimales: 2,
        })}
        . El valor a precio de adquisición no equivale al valor de mercado, y la rentabilidad real
        puede ser distinta de la que resulta de mezclar las dos valoraciones.
      </TextoDividido>

      <GraficoProyeccion
        titulo={tituloConEscenario(
          d,
          'Valor del Fondo de Reserva a fin de año: observado y proyección',
        )}
        titular={recorrido({
          sujeto: 'El Fondo de Reserva',
          puntos: valor,
          valor: (v) => formatearNumero(v / MIL, { decimales: 1 }),
          unidad: 'miles de millones de euros corrientes',
          cola: `, según la proyección del modelo ${MODELO.m4}`,
        })}
        ancho="completo"
        descripcion="Valor del Fondo a fin de cada año. El histórico está a precio de adquisición; la proyección es el valor que calcula el modelo. Unidad: miles de millones de euros corrientes."
        series={seriesFondoValor(d)}
        unidadEje="Miles de millones de euros"
        decimales={1}
        decimalesEje={0}
        incluirCero
        fuentes={[d.m4.dato, d.observado.fondoValor.dato]}
        nota="El histórico está a precio de adquisición, no a valor de mercado. La proyección parte del valor a precio de adquisición del último año observado y crece con una rentabilidad nominal constante: tampoco es valor de mercado."
        comoLeerlo={
          <>
            <TextoDividido>
              Cada punto es el valor del Fondo a fin de año. En el modelo, el valor sube con las
              dotaciones del MEI y baja con las disposiciones; el rendimiento se suma al valor del
              año anterior.
            </TextoDividido>
            <TextoDividido>
              No dice si el valor es suficiente para algún fin ni qué pasaría después del último año
              calculado: el modelo no calcula más allá. El tramo observado y el proyectado no usan
              exactamente la misma valoración.
            </TextoDividido>
          </>
        }
      />
      {pico === undefined || ultimo === undefined || ultimaDisposicion === undefined ? null : (
        <p>
          En el modelo, el valor del Fondo alcanza su máximo en {pico.anio}, con{' '}
          {decimal1(pico.valor / MIL)} miles de millones de euros. A fin de {ultimo.anio}, último
          año calculado, es de {decimal1(ultimo.valor / MIL)} miles de millones,{' '}
          {ultimo.valor < ultimaDisposicion ? 'menor' : 'mayor'} que la disposición de ese año (
          {decimal1(ultimaDisposicion / MIL)} miles de millones). El modelo no calcula años
          posteriores.
        </p>
      )}

      <GraficoProyeccion
        titulo={tituloConEscenario(
          d,
          'Dotaciones y disposiciones del Fondo de Reserva y límite legal de disposición: observado y proyección',
        )}
        titular={
          primerAnioDisposicion === undefined
            ? undefined
            : `El Fondo vuelve a tener disposiciones en ${String(primerAnioDisposicion)}, según la proyección del modelo ${MODELO.m4}`
        }
        pasadoCalculado
        descripcion="Dotaciones anuales al Fondo procedentes del MEI, disposiciones anuales (en valor absoluto) y límite legal de disposición expresado en euros: el porcentaje del PIB que fija la norma por el PIB aproximado del modelo. Unidad: miles de millones de euros corrientes."
        series={seriesFondoFlujos(d)}
        unidadEje="Miles de millones de euros"
        decimales={1}
        decimalesEje={0}
        incluirCero
        alto={460}
        fuentes={[
          d.m4.dato,
          d.observado.fondoDotacionesMei.dato,
          d.observado.fondoDisposiciones.dato,
          d.limiteDisposicion.dato,
        ]}
        nota="El límite legal está dado en porcentaje del PIB y solo tiene valor en los años que fija la norma; su traducción a euros usa el PIB aproximado del modelo, no el del INE, y es una proyección. Las disposiciones del histórico se muestran en valor absoluto (la fuente las registra con signo negativo)."
        comoLeerlo={
          <>
            <TextoDividido>
              La línea de disposiciones del modelo se compara con la del límite legal: cuando
              coinciden, la disposición del modelo es la máxima que la norma permite ese año. Las
              dotaciones siguen al MEI, por lo que su tendencia es la del propio MEI.
            </TextoDividido>
            <TextoDividido>
              No dice si un límite es adecuado: es el que figura en la norma recogida en los datos.
              Tampoco dice qué se haría ante una necesidad mayor que el límite; el modelo la
              registra como financiación adicional.
            </TextoDividido>
          </>
        }
      />
      {conDisposicion.length === 0 ? null : (
        <p>
          En {conDisposicion.length} años con disposición
          {primerAnioDisposicion === undefined ? '' : ` (desde ${primerAnioDisposicion})`}, la
          disposición del modelo coincide con el límite legal en {coincidentes.length}.
        </p>
      )}
      <details className="grafico-datos">
        <summary>Ver el límite legal frente a la disposición del modelo por año</summary>
        <DataTable
          titulo="Límite legal de disposición del Fondo y disposición del modelo, por año"
          columnas={[
            { clave: 'anio', titulo: 'Año' },
            { clave: 'limitePib', titulo: 'Límite (% del PIB)', tipo: 'numero', decimales: 2 },
            {
              clave: 'limiteEuros',
              titulo: 'Límite con el PIB aproximado del modelo (millones de euros)',
              tipo: 'numero',
              decimales: 0,
            },
            {
              clave: 'disposicion',
              titulo: 'Disposición del modelo (millones de euros)',
              tipo: 'numero',
              decimales: 0,
            },
            {
              clave: 'disposicionSobreLimite',
              titulo: 'Disposición sobre el límite (%)',
              tipo: 'numero',
              decimales: 1,
            },
          ]}
          filas={filas}
        />
        <SourceLine
          datos={[d.limiteDisposicion.dato, d.m4.dato]}
          titulo="Límite legal de disposición del Fondo y disposición del modelo, por año"
        />
      </details>

      <GraficoProyeccion
        titulo={tituloConEscenario(
          d,
          'Disposición del Fondo de Reserva y financiación adicional: proyección',
        )}
        titular={
          ultimaAdicional === undefined || ultimaAdicional <= 0
            ? undefined
            : `La financiación adicional es de ${formatearNumero(ultimaAdicional / MIL, { decimales: 1 })} miles de millones de euros corrientes en ${String(ultimoAnioAdicional)}, según la proyección del modelo ${MODELO.m4}`
        }
        descripcion="Disposición anual del Fondo para cubrir déficit y financiación adicional, que es lo que el Fondo no cubre. Solo hay proyección: no existe un histórico con esta definición. Unidad: miles de millones de euros corrientes."
        series={seriesFinanciacionAdicional(d)}
        unidadEje="Miles de millones de euros"
        decimales={1}
        decimalesEje={0}
        incluirCero
        fuentes={[d.m4.dato]}
        nota="La financiación adicional es la que define el modelo: la parte de la necesidad que el Fondo no cubre. No es un dato observado ni indica de dónde procedería."
        comoLeerlo={
          <>
            <TextoDividido>
              Cada año, el modelo calcula la necesidad de financiación; el Fondo cubre una parte,
              hasta el límite legal, y el resto es la financiación adicional. Antes del primer año
              en que el Fondo puede usarse, toda la necesidad figura como financiación adicional.
            </TextoDividido>
            <p>
              No dice cómo se cubriría esa financiación ni quién la aportaría: la salida solo la
              calcula como diferencia. Tampoco hay histórico comparable con esta definición.
            </p>
          </>
        }
      />
      {ultimaAdicional === undefined || ultimoAnioAdicional === undefined ? null : (
        <TextoDividido titulo="Por qué no se suman los años" tipo="metodo">
          En {ultimoAnioAdicional}, el último año calculado, el modelo estima una disposición del
          Fondo de {decimal1((valorEn(disposicion, ultimoAnioAdicional) ?? 0) / MIL)} miles de
          millones de euros y una financiación adicional de {decimal1(ultimaAdicional / MIL)} miles
          de millones. La financiación adicional se registra año a año: sumar importes de años
          distintos mezclaría euros de fechas distintas.
        </TextoDividido>
      )}
    </>
  );
}
