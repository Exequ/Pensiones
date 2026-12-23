import type { PuntoAnual } from '../../engine/series-historicas';
import { enLetra, rachaFinal, recorrido, restarSeries } from '../../engine/titulares';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../components/DataTable';
import { SegmentedPills } from '../../components/SegmentedPills';
import { Collapsible } from '../../components/Collapsible';
import { SourceLine } from '../../components/SourceLine';
import { formatearPorcentaje } from '../../engine/formato';
import { valorEn } from '../../engine/series-historicas';
import { decimal2 } from '../historico/formatos';
import type { DatosFinanciero } from './datos-financiero';
import { GraficoProyeccion } from './GraficoProyeccion';
import { APARTADOS, PARTES_FINANCIERO } from './apartados';
import { MODELO } from './ids-datos';
import { COL4 } from './ids-financiero';
import {
  columnaM4,
  DEFINICION_PIB_OBSERVADO,
  DEFINICION_PIB_PROYECTADO,
  seriesIngresosYGasto,
  seriesSaldos,
  tituloConEscenario,
  type UnidadImporte,
} from './series-financiero';
import { NotaPib } from './FinancieroGasto';
import { TextoDividido } from '../../components/TextoDividido';

const OPCIONES_UNIDAD = [
  { valor: 'pib', etiqueta: 'Porcentaje del PIB' },
  { valor: 'euros', etiqueta: 'Euros corrientes' },
] as const;

/**
 * Definiciones de las cuatro medidas de saldo del modelo, tomadas de su descripción. La primera es el
 * saldo contributivo, que compara lo mismo en los dos lados; «cotizaciones − pensiones» queda para el
 * contraste con el Ageing Report.
 */
const DEFINICIONES_SALDO = [
  {
    medida: 'Saldo contributivo',
    definicion:
      'Cotizaciones sin MEI ni cese de actividad menos todas las prestaciones contributivas que pagan: pensiones, incapacidad temporal, nacimiento y cuidado de menor y otras. Quedan fuera el MEI, que va al Fondo de Reserva; el cese de actividad de los autónomos, en los dos lados; las prestaciones no contributivas; los complementos a mínimos, y Clases Pasivas.',
  },
  {
    medida: 'Saldo sin transferencias',
    definicion:
      'Cotizaciones menos el gasto en pensiones menos el resto de gastos, sin contar las transferencias del Estado ni otros ingresos. Es la definición de la descripción del modelo, y se comprueba aritméticamente con las columnas de la salida.',
  },
  {
    medida: 'Saldo no financiero',
    definicion:
      'Ingresos (cotizaciones, transferencias del Estado y otros ingresos) menos el gasto en pensiones menos el resto de gastos: bajas por enfermedad, maternidad, complementos a mínimos, pensiones no contributivas, Ingreso Mínimo Vital, personal y otros.',
  },
  {
    medida: 'Cotizaciones menos pensiones',
    definicion:
      'Cotizaciones (incluido el MEI) menos el gasto en pensiones contributivas. Se usa para el contraste con el balance del sistema de pensiones del Ageing Report.',
  },
] as const;

const porcentajePib = (v: number): string => formatearPorcentaje(v / 100, { decimales: 2 });

/** Gráficos c y d: cotizaciones, MEI y gasto en pensiones; y las medidas de saldo. */
export function FinancieroSaldos({ d }: { d: DatosFinanciero }) {
  const [unidad, setUnidad] = useState<UnidadImporte>('pib');
  const enPib = unidad === 'pib';

  const cotizaciones = columnaM4(d, COL4.cotizaciones);
  const mei = columnaM4(d, COL4.mei);
  const primero = cotizaciones[0];
  const ultimo = cotizaciones.at(-1);
  const pesoMei = (anio: number | undefined): string | null => {
    if (anio === undefined) return null;
    const c = valorEn(cotizaciones, anio);
    const m = valorEn(mei, anio);
    return c === undefined || m === undefined || c === 0
      ? null
      : formatearPorcentaje(m / c, { decimales: 1 });
  };

  const ultimoAnio = ultimo?.anio;
  const saldoFinal = valorEn(columnaM4(d, COL4.saldoContributivoPctPib), ultimoAnio ?? 0);
  const { anio: anioObservado, valores: observados } = d.filaObservada;
  const saldoObservado = observados[COL4.saldoContributivoPctPib];
  const filasSaldo = DEFINICIONES_SALDO.map((s) => ({ ...s }));

  // El gasto frente a las cotizaciones, en lo observado y en lo proyectado.
  const siempreMayor = (gasto: readonly PuntoAnual[], ingreso: readonly PuntoAnual[]) =>
    rachaFinal(restarSeries(gasto, ingreso), (p) => p.valor > 0);
  const observado = siempreMayor(
    d.observado.gastoPensiones.puntos,
    d.observado.cotizaciones.puntos,
  );
  const proyectado = siempreMayor(columnaM4(d, COL4.gasto), cotizaciones);
  const titularIngresos =
    proyectado?.siempre !== true
      ? undefined
      : observado?.siempre === true
        ? `El gasto en pensiones supera a las cotizaciones todos los años desde ${String(observado.desde)} y, según el modelo ${MODELO.m4}, hasta ${String(proyectado.hasta)}`
        : `El gasto en pensiones supera a las cotizaciones todos los años entre ${String(proyectado.desde)} y ${String(proyectado.hasta)}, según la proyección del modelo ${MODELO.m4}`;
  const saldosModelo = seriesSaldos(d, unidad).filter((s) => s.origen === 'modelo');
  // En porcentaje del PIB, el recorrido del saldo contributivo; en euros, solo el signo de los saldos.
  const titularPib = recorrido({
    sujeto: 'El saldo contributivo',
    puntos: columnaM4(d, COL4.saldoContributivoPctPib),
    valor: (v) => formatearPorcentaje(v / 100, { decimales: 1 }),
    unidad: 'del PIB',
    porcentaje: true,
    cola: `, según la proyección del modelo ${MODELO.m4}`,
  });
  const titularSigno = saldosModelo.every((s) => (s.proyeccion.at(-1)?.valor ?? 0) < 0)
    ? `Los ${enLetra(saldosModelo.length)} saldos son negativos en ${String(ultimoAnio ?? '')}, según la proyección del modelo ${MODELO.m4}`
    : undefined;

  return (
    <>
      <h3 id={PARTES_FINANCIERO.ingresos.destino} tabIndex={-1}>
        {PARTES_FINANCIERO.ingresos.titulo}
      </h3>
      <TextoDividido titulo="Cómo se cuenta el MEI" tipo="metodo">
        Las cotizaciones del modelo son las del último año observado escaladas con la masa de bases
        de cotización de {MODELO.m2}, más el Mecanismo de Equidad Intergeneracional (MEI) con su
        tipo legal. En la salida, el MEI forma parte de las cotizaciones: se dibuja aparte solo para
        ver su peso. El gasto es el de la pestaña «{APARTADOS.financiero.titulo}». Todo en euros
        corrientes.
      </TextoDividido>
      <GraficoProyeccion
        titulo={tituloConEscenario(
          d,
          'Cotizaciones, MEI y gasto en pensiones contributivas: euros corrientes, observado y proyección',
        )}
        titular={titularIngresos}
        ancho="completo"
        descripcion="Cotizaciones sociales (que incluyen el MEI), cotización del MEI y gasto en pensiones contributivas. El MEI solo existe desde su creación, por eso su histórico es más corto. Unidad: miles de millones de euros."
        series={seriesIngresosYGasto(d)}
        unidadEje="Miles de millones de euros"
        decimales={1}
        decimalesEje={0}
        incluirCero
        alto={460}
        fuentes={[d.m4.dato, d.observado.cotizaciones.dato, d.observado.mei.dato]}
        nota="El histórico es la ejecución del presupuesto de la Seguridad Social (derechos y obligaciones reconocidos). En la ejecución, el MEI es una de las partidas del capítulo de cotizaciones sociales."
        comoLeerlo={
          <>
            <TextoDividido>
              La línea de cotizaciones y la del gasto en pensiones permiten ver la distancia entre
              ambas cada año; el MEI es una parte de las cotizaciones con un tipo que aumenta
              durante varios años y después se mantiene hasta el último año de su vigencia en el
              modelo.
            </TextoDividido>
            <TextoDividido>
              No incluye el resto de gastos ni las transferencias del Estado: esos conceptos
              intervienen en las medidas de saldo del gráfico siguiente. Tampoco dice cómo se
              financiaría la diferencia entre ambas líneas.
            </TextoDividido>
          </>
        }
      />
      {primero === undefined || ultimo === undefined ? null : (
        <p>
          En el modelo, el MEI representa el {pesoMei(primero.anio)} de las cotizaciones en{' '}
          {primero.anio} y {pesoMei(ultimo.anio)} en {ultimo.anio}.
        </p>
      )}

      <h3 id={PARTES_FINANCIERO.saldos.destino} tabIndex={-1}>
        {PARTES_FINANCIERO.saldos.titulo}
      </h3>
      <p>
        El saldo contributivo compara las cotizaciones sin MEI ni cese de actividad con todas las
        prestaciones contributivas de la Seguridad Social que pagan. Las otras medidas cambian qué
        ingresos y qué gastos entran.
      </p>
      <div className="proy-controles">
        <SegmentedPills
          leyenda="Unidad de los saldos"
          opciones={OPCIONES_UNIDAD}
          valor={unidad}
          onCambio={setUnidad}
        />
      </div>
      {enPib ? <NotaPib /> : null}
      <GraficoProyeccion
        titulo={tituloConEscenario(
          d,
          `Saldos del sistema: ${enPib ? 'porcentaje del PIB' : 'euros corrientes'}, observado y proyección`,
        )}
        titular={enPib ? titularPib : titularSigno}
        pasadoCalculado
        descripcion={
          enPib
            ? 'Saldo contributivo y otras tres medidas de saldo del modelo, con su equivalente observado, divididas por el PIB: el del INE en lo observado y el aproximado del modelo en lo proyectado. Se añade el balance del sistema de pensiones del Ageing Report, que es una proyección publicada. Unidad: porcentaje del PIB.'
            : 'Saldo contributivo y otras dos medidas de saldo del modelo, con su equivalente calculado con la ejecución del presupuesto en lo observado. Unidad: miles de millones de euros corrientes.'
        }
        series={seriesSaldos(d, unidad)}
        unidadEje={enPib ? '% del PIB' : 'Miles de millones de euros'}
        decimales={enPib ? 2 : 1}
        decimalesEje={enPib ? 1 : 0}
        incluirCero
        alto={500}
        fuentes={[
          d.m4.dato,
          d.observado.saldoContributivo.dato,
          d.observado.saldoSinTransferencias.dato,
          d.observado.saldoNoFinanciero.dato,
          ...(enPib
            ? [
                d.observado.saldoCotizacionesMenosPensiones.dato,
                d.observado.pibIne.dato,
                d.ageing.saldoSistemaPensiones.dato,
              ]
            : []),
        ]}
        rotuloInicio={enPib ? 'Proyección (otro PIB) →' : 'Proyección →'}
        {...(enPib
          ? {
              columnaExtra: {
                titulo: 'PIB utilizado',
                observado: DEFINICION_PIB_OBSERVADO,
                proyeccion: DEFINICION_PIB_PROYECTADO,
              },
            }
          : {})}
        nota="Lo observado se calcula con la ejecución del presupuesto de la Seguridad Social y las mismas definiciones que usa el modelo. El saldo contributivo observado empieza el primer año en el que la ejecución da aparte el gasto en cese de actividad. Las medidas no son idénticas a las definiciones de saldo de la página «Financiación y déficit»."
        comoLeerlo={
          <>
            <TextoDividido>
              Cada color es una medida de saldo; el valor negativo indica que los gastos incluidos
              en esa medida superan a los ingresos incluidos. Miden cosas distintas: añadir o quitar
              conceptos cambia el resultado aunque los datos de partida sean los mismos.
            </TextoDividido>
            <TextoDividido>
              Para saber si las cotizaciones pagan las prestaciones que financian se mira el saldo
              contributivo. Cómo se cubre un saldo negativo se trata en el apartado del Fondo de
              Reserva. El balance del Ageing Report, en porcentaje del PIB, se compara con
              «cotizaciones menos pensiones», con una definición de gasto y de PIB propias.
            </TextoDividido>
          </>
        }
      />
      {saldoFinal === undefined ||
      saldoObservado === undefined ||
      ultimoAnio === undefined ? null : (
        <p>
          El saldo contributivo pasa de {porcentajePib(saldoObservado)} del PIB en {anioObservado} a{' '}
          {porcentajePib(saldoFinal)} del PIB aproximado del modelo en {ultimoAnio}: la diferencia
          entre las prestaciones contributivas y las cotizaciones que las pagan{' '}
          {saldoFinal < saldoObservado ? 'aumenta' : 'disminuye'}{' '}
          {decimal2(Math.abs(saldoObservado - saldoFinal))} puntos.
        </p>
      )}
      <DataTable
        titulo="Definición de las cuatro medidas de saldo del modelo"
        columnas={[
          { clave: 'medida', titulo: 'Medida' },
          { clave: 'definicion', titulo: 'Qué incluye' },
        ]}
        filas={filasSaldo}
      />
      <SourceLine
        datos={[d.m4.dato]}
        titulo="Definición de las cuatro medidas de saldo del modelo"
      />
      <p>
        Estas medidas no son idénticas a las que se muestran en la página{' '}
        <Link to="/financiacion-y-deficit">«Financiación y déficit»</Link> (saldo presupuestario no
        financiero de la Seguridad Social y necesidad de financiación en términos del sistema
        europeo de cuentas), que se calculan con las definiciones de sus fuentes.
      </p>
      <Collapsible titulo="Dos supuestos que mueven el saldo" tipo="metodo">
        <TextoDividido>
          Dos supuestos mueven el saldo contributivo. La incapacidad temporal y las demás
          prestaciones contributivas se mantienen en el mismo porcentaje del PIB que en el último
          año observado: si crecen más, el saldo es peor. La cuota de solidaridad de los salarios
          por encima de la base máxima, que ya está en la ley, no se proyecta porque falta la
          distribución de esos salarios: con ella, el saldo es mejor.
        </TextoDividido>
        <p>
          Clases Pasivas no se proyecta: el aumento del saldo contributivo se refiere solo a la
          Seguridad Social.
        </p>
        <p>
          El saldo no financiero del modelo se calibra con la ejecución presupuestaria del último
          año observado, pero se calcula con la estructura simplificada del modelo.
        </p>
      </Collapsible>
    </>
  );
}
