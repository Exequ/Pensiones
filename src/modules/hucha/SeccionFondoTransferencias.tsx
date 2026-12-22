import { useMemo, useState } from 'react';
import { SegmentedPills } from '../../components/SegmentedPills';
import { partirPorTramos } from '../../engine/series-empalme';
import { escalar, extremos } from '../../engine/series-historicas';
import { mesesDeFlujo } from '../../engine/transferencias';
import { datosHucha } from '../historico/datos-hucha';
import { GraficoSeries } from '../historico/GraficoSeries';
import { decimal2, millonesEuros } from '../historico/formatos';
import { definicionPorId } from '../../contenido/definiciones';
import { DefinicionHucha } from './DefinicionHucha';
import { datosFilasHucha } from './fuentes-hucha';
import { etiquetaTramo } from './tramos';
import { APARTADOS } from './apartados';
import { Collapsible } from '../../components/Collapsible';

type Unidad = 'meses' | 'trimestres';

/** «b. El Fondo de Reserva frente a las transferencias»: meses o trimestres de transferencias. */
export function SeccionFondoTransferencias() {
  const d = datosHucha();
  const [unidad, setUnidad] = useState<Unidad>('meses');
  const t = d.transferencias;
  const filasFuente = datosFilasHucha();

  const empalme = d.transferenciasAnuales;
  const porAnio = useMemo(
    () => mesesDeFlujo(d.valor.puntos, empalme.puntos, 12),
    [d.valor.puntos, empalme.puntos],
  );
  const porTrimestre = useMemo(
    () => mesesDeFlujo(d.valor.puntos, t.cuartoTrimestre, 3),
    [d.valor.puntos, t.cuartoTrimestre],
  );
  const factor = unidad === 'meses' ? 1 : 1 / 3;
  const serieAnio = useMemo(() => escalar(porAnio, factor), [porAnio, factor]);
  const anioPorTramo = useMemo(() => partirPorTramos(serieAnio, empalme), [serieAnio, empalme]);
  const tramoLiquidacion = anioPorTramo.get('liquidacion') ?? [];
  const tramoEjecucion = anioPorTramo.get('ejecucion') ?? [];
  const etiquetaLiquidacion = etiquetaTramo('Principal, liquidación', tramoLiquidacion);
  const etiquetaEjecucion = etiquetaTramo('Principal, ejecución', tramoEjecucion);
  const anioRuptura = tramoEjecucion[0]?.anio ?? 0;
  const serieTrimestre = useMemo(() => escalar(porTrimestre, factor), [porTrimestre, factor]);

  const { primero: primeroA, ultimo: ultimoA } = extremos(porAnio);
  const ultimoT = porTrimestre.at(-1);
  const valorUltimo = d.valor.puntos.at(-1);
  const etiquetaUnidad = unidad === 'meses' ? 'meses' : 'trimestres';

  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.fondoTransferencias.destino}>
      <h2 id={APARTADOS.fondoTransferencias.destino} tabIndex={-1}>
        {APARTADOS.fondoTransferencias.titulo}
      </h2>
      <p>
        Otra forma de situar el tamaño del Fondo es compararlo con las transferencias que el Estado
        envía a la Seguridad Social: cuántos meses o trimestres de transferencias equivale su valor.
      </p>
      <Collapsible titulo="Dos formas de medir las transferencias" tipo="metodo">
        <p>
          El resultado depende del periodo con el que se midan las transferencias, por lo que se
          muestran dos definiciones: las transferencias de todo el año, que es la medida principal,
          y las del último trimestre del año, que es la secundaria.
        </p>
      </Collapsible>
      <DefinicionHucha id="fondo-en-meses-de-transferencias" />
      <Collapsible titulo="Cómo se obtienen los flujos trimestrales" tipo="metodo">
        <p className="hist-aviso">
          Los flujos trimestrales no son un dato publicado por trimestre: son diferencias entre
          acumulados de la ejecución (derechos reconocidos netos, definidos en «
          {APARTADOS.transferencias.titulo}»). Los derechos reconocidos de cada trimestre no se
          reparten por igual a lo largo del año (véase el gráfico por trimestre de la sección
          anterior), de modo que un trimestre aislado puede no ser representativo del resto. El
          Fondo se valora a precio de adquisición.
        </p>
      </Collapsible>
      <div className="hist-selector">
        <SegmentedPills
          leyenda="Unidad de la comparación"
          opciones={[
            { valor: 'meses', etiqueta: 'Meses de transferencias' },
            { valor: 'trimestres', etiqueta: 'Trimestres de transferencias' },
          ]}
          valor={unidad}
          onCambio={setUnidad}
        />
      </div>
      <GraficoSeries
        titulo={`El valor del Fondo de Reserva, en ${etiquetaUnidad} de transferencias del Estado`}
        titular={`El Fondo de Reserva equivale a ${decimal2(ultimoA.valor * factor)} ${etiquetaUnidad} de transferencias del Estado en ${String(ultimoA.anio)}`}
        tipos={['calculo']}
        descripcion={`Valor del Fondo al cierre del año dividido entre las transferencias de cada periodo, expresado en ${etiquetaUnidad} de transferencias. Unidad: ${etiquetaUnidad}.`}
        series={[
          {
            clave: 'anual-liquidacion',
            etiqueta: etiquetaLiquidacion,
            puntos: tramoLiquidacion,
            color: 'fondo-reserva' as const,
          },
          {
            clave: 'anual-ejecucion',
            etiqueta: etiquetaEjecucion,
            puntos: tramoEjecucion,
            color: 'fondo-reserva' as const,
          },
          {
            clave: 'trimestral',
            etiqueta: 'Secundaria: cuarto trimestre (ejecución)',
            puntos: serieTrimestre,
            color: 'neutro-medio' as const,
          },
        ].filter((serie) => serie.puntos.length > 0)}
        unidadEje={unidad === 'meses' ? 'Meses de transferencias' : 'Trimestres de transferencias'}
        incluirCero
        decimales={2}
        decimalesEje={1}
        fuentes={[
          d.valor.dato,
          filasFuente.transferenciasLiquidacion,
          filasFuente.transferenciasEjecucion,
          t.datoTrimestral,
        ]}
        nota={`Cálculos de la web, con la fórmula de «${definicionPorId('fondo-en-meses-de-transferencias').termino}». La medida principal usa las transferencias del año completo y la secundaria, las del cuarto trimestre del mismo año. Los flujos trimestrales son diferencias entre acumulados. Las transferencias son las corrientes del Estado y organismos autónomos de la liquidación del presupuesto (hasta el último año de ese tramo) y de la ejecución (desde el año de la ruptura de serie); el Fondo está a precio de adquisición. La medida secundaria solo existe para la ejecución: las liquidaciones no dan acumulados trimestrales.`}
        comoLeerlo={
          <>
            <p>
              En {ultimoA.anio} el valor del Fondo ({millonesEuros(valorUltimo?.valor ?? 0)})
              equivale a {decimal2(ultimoA.valor)} meses de las transferencias del año (medida
              principal, tramo de la ejecución)
              {ultimoT === undefined
                ? ''
                : ` y a ${decimal2(ultimoT.valor)} meses de las del cuarto trimestre (medida secundaria)`}
              . En {primeroA.anio} equivalía a {decimal2(primeroA.valor)} meses de las del año
              (tramo de la liquidación; la serie cambia de documento de origen en {anioRuptura}, y
              las dos cifras no se han podido contrastar entre sí). En trimestres, el valor de{' '}
              {ultimoA.anio} es de {decimal2(ultimoA.valor / 3)} trimestres de las transferencias
              del año.
            </p>
            <p>
              Es una comparación de tamaños en un año concreto: los derechos reconocidos por
              transferencias no son uniformes entre trimestres (el cuarto trimestre no es
              representativo de los demás) ni existe una regla que relacione el Fondo con ellas. El
              último dato del Fondo es de cierre de año; la ejecución de las transferencias llega a
              un trimestre posterior, pero no hay un valor del Fondo más reciente con el que
              compararlo.
            </p>
          </>
        }
      />
    </section>
  );
}
