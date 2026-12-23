import { colorDeClase, type ColorSerie } from '../../components/coloresConcepto';
import { formatearNumero, unirConY } from '../../engine/formato';
import { recorrido, titularCuota, variacionEnTexto } from '../../engine/titulares';
import { useMemo, useState } from 'react';
import { SegmentedPills } from '../../components/SegmentedPills';
import { mayorDiferenciaEntreIndices, serieAEurosConstantes } from '../../engine/euros-constantes';
import {
  extremos,
  indiceBase100,
  mayorCaida,
  maximo,
  recortar,
  variacion,
  type PuntoAnual,
} from '../../engine/series-historicas';
import { CLASES_PENSION, compararMediaAltasBajas } from '../../engine/sistema-historico';
import { GraficoSeries, type SerieGrafico } from '../historico/GraficoSeries';
import {
  decimal1,
  deAHasta,
  entero,
  ETIQUETA_CLASE,
  euros,
  puntosAPorcentaje,
  variacionRelativa,
} from '../historico/formatos';
import { datosCotizantes } from '../historico/datos-cotizantes';
import { APARTADOS } from './apartados';
import { Collapsible } from '../../components/Collapsible';

type Deflactor = 'diciembre' | 'media-anual';

/** Evolución de afiliados, pensiones y pensionistas, y de la pensión media. */
export function Evolucion() {
  const d = datosCotizantes();
  const [precios, setPrecios] = useState<'corrientes' | 'constantes'>('corrientes');
  const [deflactor, setDeflactor] = useState<Deflactor>('diciembre');

  const afiliados: SerieGrafico[] = [
    {
      clave: 'total',
      etiqueta: 'Total del sistema',
      puntos: d.afiliados.diciembreTotal.puntos,
      color: 'cotizaciones',
    },
    {
      clave: 'general',
      etiqueta: 'Régimen general',
      puntos: d.afiliados.diciembreGeneral.puntos,
      color: 'cotizaciones-medio',
    },
    {
      clave: 'autonomos',
      etiqueta: 'Autónomos',
      puntos: d.afiliados.diciembreAutonomos.puntos,
      color: 'cotizaciones-oscuro',
    },
  ];
  const totalAfiliados = d.afiliados.diciembreTotal.puntos;
  const vAfiliados = variacion(totalAfiliados);
  const caida = mayorCaida(totalAfiliados);

  const pensionesPensionistas: SerieGrafico[] = [
    {
      clave: 'pensiones',
      etiqueta: 'Pensiones contributivas',
      puntos: d.pensiones.puntos,
      color: 'pensiones',
    },
    {
      clave: 'pensionistas',
      etiqueta: 'Pensionistas (personas)',
      puntos: d.pensionistas.puntos,
      color: 'pensiones-medio',
    },
  ];
  const vPensiones = variacion(d.pensiones.puntos);
  const vPensionistas = variacion(d.pensionistas.puntos);

  const clases: SerieGrafico[] = CLASES_PENSION.map((c) => ({
    clave: c,
    etiqueta: ETIQUETA_CLASE[c] ?? c,
    puntos: d.numeroPorClase[c].puntos,
    color: colorDeClase(c),
  }));
  const vJubilacion = variacion(d.numeroPorClase.jubilacion.puntos);
  const vViudedad = variacion(d.numeroPorClase.viudedad.puntos);

  // Índice base 100 en el primer año común de las tres series.
  const indice = useMemo(() => {
    const brutas = [totalAfiliados, d.pensiones.puntos, d.pensionistas.puntos];
    const base = Math.max(...brutas.map((p) => extremos(p).primero.anio));
    const hasta = Math.min(...brutas.map((p) => extremos(p).ultimo.anio));
    return {
      base,
      series: [
        ['afiliados', 'Afiliados de diciembre', totalAfiliados, 'cotizaciones'],
        ['pensiones', 'Pensiones', d.pensiones.puntos, 'pensiones'],
        ['pensionistas', 'Pensionistas', d.pensionistas.puntos, 'pensiones-medio'],
      ].map(([clave, etiqueta, puntos, color]) => ({
        clave: clave as string,
        etiqueta: etiqueta as string,
        color: color as ColorSerie,
        puntos: indiceBase100(recortar(puntos as PuntoAnual[], base, hasta), base),
      })),
    };
  }, [d, totalAfiliados]);
  const finIndice = (clave: string) =>
    indice.series.find((s) => s.clave === clave)?.puntos.at(-1)?.valor ?? 0;

  const enMillones = (v: number) => formatearNumero(v / 1_000_000, { decimales: 1 });
  const puntosIndice = (clave: string) =>
    indice.series.find((s) => s.clave === clave)?.puntos ?? [];
  const titularIndice =
    finIndice('pensiones') > finIndice('afiliados') && finIndice('afiliados') > 100
      ? `Desde ${String(indice.base)}, las pensiones aumentan un ${variacionEnTexto(puntosIndice('pensiones'))} y los afiliados, un ${variacionEnTexto(puntosIndice('afiliados'))}`
      : undefined;

  // Deflactor de los euros constantes. La pensión media es un valor a 1 de diciembre, por lo que el
  // IPC de diciembre es el de referencia; el IPC medio anual queda como variante.
  const indices = deflactor === 'diciembre' ? d.ipcDiciembre : d.ipc;
  const anioBaseIpc = extremos(indices.puntos.map((p) => ({ anio: p.anio, valor: p.indice })))
    .ultimo.anio;
  const fuenteDeflactor = deflactor === 'diciembre' ? d.datoIpcDiciembre : d.datoIpc;
  const aConstantes = (puntos: readonly PuntoAnual[]): PuntoAnual[] =>
    serieAEurosConstantes(
      puntos.map((p) => ({ anio: p.anio, importe: p.valor })),
      anioBaseIpc,
      indices,
    ).map((p) => ({ anio: p.anio, valor: p.importe }));
  const mediaPorClase: SerieGrafico[] = CLASES_PENSION.map((c) => {
    const nominal = d.pensionMediaPorClase[c].puntos;
    return {
      clave: c,
      etiqueta: ETIQUETA_CLASE[c] ?? c,
      color: colorDeClase(c),
      puntos: precios === 'corrientes' ? nominal : aConstantes(nominal),
    };
  });
  const vMediaTotal = variacion(d.pensionMediaTotal.puntos);
  const vMediaConstantes = variacion(aConstantes(d.pensionMediaTotal.puntos));
  const primerAnioMedia = extremos(d.pensionMediaTotal.puntos).primero.anio;
  const ultimoAnioMedia = extremos(d.pensionMediaTotal.puntos).ultimo.anio;
  const diferenciaDeflactores = mayorDiferenciaEntreIndices(
    d.ipcDiciembre,
    d.ipc,
    primerAnioMedia,
    ultimoAnioMedia,
  );
  const etiquetaDeflactor = deflactor === 'diciembre' ? 'IPC de diciembre' : 'IPC medio anual';
  const etiquetaBase =
    deflactor === 'diciembre' ? `diciembre de ${anioBaseIpc}` : String(anioBaseIpc);
  const comparacion = compararMediaAltasBajas(
    d.altasBajas.filas,
    CLASES_PENSION.map((c) => c as string),
  );
  const nombresClases = (claves: readonly string[]) =>
    unirConY(claves.map((c) => (ETIQUETA_CLASE[c] ?? c).toLowerCase()));
  const jubilacionMedia = maximo(d.pensionMediaPorClase.jubilacion.puntos);

  return (
    <>
      <section className="seccion prosa" aria-labelledby={APARTADOS.evolucion.destino}>
        <h2 id={APARTADOS.evolucion.destino} tabIndex={-1}>
          {APARTADOS.evolucion.titulo}
        </h2>
        <p>
          Los dos extremos de la relación son, por un lado, las personas afiliadas en alta a la
          Seguridad Social y, por otro, las pensiones contributivas en vigor y las personas que las
          perciben.
        </p>
        <Collapsible titulo="Por qué hay más pensiones que pensionistas" tipo="explicacion">
          <p>
            Son magnitudes distintas: una persona puede cobrar más de una pensión, por lo que el
            número de pensiones es mayor que el de pensionistas.
          </p>
        </Collapsible>

        <GraficoSeries
          titulo="Afiliados en alta en diciembre, por régimen"
          titular={recorrido({
            sujeto: 'Los afiliados en alta',
            plural: true,
            puntos: totalAfiliados,
            valor: enMillones,
            unidad: 'millones',
          })}
          tipos={['observado']}
          ancho="completo"
          descripcion="Afiliados medios del mes de diciembre. Unidad: millones de personas afiliadas."
          series={afiliados}
          unidadEje="Millones de afiliados"
          divisorEje={1_000_000}
          incluirCero
          fuentes={[
            d.afiliados.diciembreTotal.dato,
            d.afiliados.diciembreGeneral.dato,
            d.afiliados.diciembreAutonomos.dato,
          ]}
          nota="Los regímenes mostrados no suman el total del sistema: no se representan el resto de regímenes ni los sistemas especiales."
          comoLeerlo={
            <>
              <p>
                Cada línea cuenta las personas afiliadas en alta en el mes de diciembre de cada año.
                El total del sistema pasa {deAHasta(totalAfiliados, entero)} (
                {variacionRelativa(vAfiliados.relativa ?? 0)} en el periodo).
                {caida === null
                  ? ''
                  : ` La mayor caída entre dos años de la serie va de ${entero(caida.maximo.valor)} en ${caida.maximo.anio} a ${entero(caida.minimo.valor)} en ${caida.minimo.anio}.`}
              </p>
              <p>
                Subir significa que había más personas en alta ese mes. No dice cuántas horas se
                trabajan, qué base de cotización tienen ni cuántas de ellas cotizan durante todo el
                año.
              </p>
            </>
          }
        />

        <GraficoSeries
          titulo="Pensiones contributivas y pensionistas, a diciembre"
          titular={recorrido({
            sujeto: 'Las pensiones contributivas',
            plural: true,
            puntos: d.pensiones.puntos,
            valor: enMillones,
            unidad: 'millones',
          })}
          tipos={['observado']}
          descripcion="Número de pensiones contributivas en vigor y de personas que perciben al menos una. Unidad: millones."
          series={pensionesPensionistas}
          unidadEje="Millones"
          divisorEje={1_000_000}
          decimalesEje={1}
          incluirCero
          fuentes={[d.pensiones.dato, d.pensionistas.dato]}
          nota="La serie de pensiones de la fuente difiere en decenas de unidades de la estadística mensual de diciembre en algunos años (revisión posterior de la Seguridad Social); se conserva cada cifra con su origen."
          comoLeerlo={
            <>
              <p>
                Las pensiones pasan {deAHasta(d.pensiones.puntos, entero)} y los pensionistas{' '}
                {deAHasta(d.pensionistas.puntos, entero)}:{' '}
                {variacionRelativa(vPensiones.relativa ?? 0)} y{' '}
                {variacionRelativa(vPensionistas.relativa ?? 0)}, respectivamente.
              </p>
              <p>
                La distancia entre las dos líneas son las pensiones «adicionales» de personas que
                cobran más de una. Que ambas suban refleja que las altas superan a las bajas (véase
                más abajo); la gráfica no dice por qué.
              </p>
            </>
          }
        />

        <GraficoSeries
          titulo="Pensiones contributivas en vigor por clase, a principios de diciembre"
          titular={titularCuota(
            d.numeroPorClase.jubilacion.puntos,
            clases.map((c) => c.puntos),
            'de las pensiones contributivas',
            'son de jubilación',
          )}
          tipos={['observado']}
          descripcion="Número de pensiones por clase (ambos sexos). Unidad: millones de pensiones."
          series={clases}
          unidadEje="Millones de pensiones"
          divisorEje={1_000_000}
          decimalesEje={1}
          incluirCero
          fuentes={CLASES_PENSION.map((c) => d.numeroPorClase[c].dato)}
          comoLeerlo={
            <>
              <p>
                Las pensiones de jubilación pasan{' '}
                {deAHasta(d.numeroPorClase.jubilacion.puntos, entero)} (
                {variacionRelativa(vJubilacion.relativa ?? 0)}) y las de viudedad{' '}
                {deAHasta(d.numeroPorClase.viudedad.puntos, entero)} (
                {variacionRelativa(vViudedad.relativa ?? 0)}).
              </p>
              <p>
                Cada clase tiene sus propias reglas y su propio colectivo (véase la sección «Tipos
                de pensión»). Esta gráfica cuenta pensiones, no personas: quien cobra una pensión de
                jubilación y otra de viudedad aparece en ambas líneas.
              </p>
            </>
          }
        />

        <GraficoSeries
          titulo={`Crecimiento comparado, con el año ${indice.base} como base`}
          titular={titularIndice}
          tipos={['calculo']}
          descripcion={`Índice: valor de cada año dividido por el valor de ${indice.base} y multiplicado por cien. Sin unidad.`}
          series={indice.series}
          unidadEje="Índice"
          incluirCero={false}
          decimales={1}
          fuentes={[d.afiliados.diciembreTotal.dato, d.pensiones.dato, d.pensionistas.dato]}
          nota={`Cálculo de la web (índice base cien en ${indice.base}) a partir de las series de las gráficas anteriores.`}
          comoLeerlo={
            <>
              <p>
                Con el año {indice.base} igual a cien, al final del periodo los afiliados valen{' '}
                {decimal1(finIndice('afiliados'))}, las pensiones {decimal1(finIndice('pensiones'))}{' '}
                y los pensionistas {decimal1(finIndice('pensionistas'))}.
              </p>
              <p>
                Un índice permite comparar ritmos de crecimiento aunque las magnitudes sean de
                distinto tamaño. Depende del año elegido como base y no dice nada sobre el nivel de
                cada magnitud.
              </p>
            </>
          }
        />
      </section>

      <section className="seccion prosa" aria-labelledby={APARTADOS.pensionMedia.destino}>
        <h2 id={APARTADOS.pensionMedia.destino} tabIndex={-1}>
          {APARTADOS.pensionMedia.titulo}
        </h2>
        <p>
          La pensión media es el importe mensual medio de las pensiones en vigor de cada clase a
          principios de diciembre.
        </p>
        <Collapsible titulo="Euros corrientes o constantes" tipo="metodo">
          <p>
            Se puede ver en euros de cada año (corrientes) o en euros de un año base (constantes),
            que descuentan la variación de los precios. Como el dato es un valor a principios de
            diciembre, el deflactor de referencia es el IPC de diciembre; el IPC medio anual está
            disponible como variante.
          </p>
        </Collapsible>
        <div className="hist-selector">
          <SegmentedPills
            leyenda="Precios"
            opciones={[
              { valor: 'corrientes', etiqueta: 'Euros corrientes' },
              { valor: 'constantes', etiqueta: 'Euros constantes' },
            ]}
            valor={precios}
            onCambio={setPrecios}
          />
        </div>
        {precios === 'constantes' ? (
          <div className="hist-selector">
            <SegmentedPills
              leyenda="Índice de precios para los euros constantes"
              opciones={[
                { valor: 'diciembre', etiqueta: 'IPC de diciembre' },
                { valor: 'media-anual', etiqueta: 'IPC medio anual' },
              ]}
              valor={deflactor}
              onCambio={setDeflactor}
            />
          </div>
        ) : null}
        <GraficoSeries
          titulo={
            precios === 'corrientes'
              ? 'Pensión media mensual por clase, en euros corrientes'
              : `Pensión media mensual por clase, en euros constantes de ${etiquetaBase}`
          }
          titular={recorrido({
            sujeto: 'La pensión media de jubilación',
            puntos: mediaPorClase.find((s) => s.clave === 'jubilacion')?.puntos ?? [],
            valor: entero,
            unidad: precios === 'corrientes' ? 'euros corrientes al mes' : 'euros al mes',
            cola: precios === 'corrientes' ? '' : `, en euros de ${etiquetaBase}`,
          })}
          tipos={precios === 'corrientes' ? ['observado'] : ['calculo']}
          descripcion="Pensión media de las pensiones contributivas en vigor a principios de diciembre. Unidad: euros al mes."
          series={mediaPorClase}
          unidadEje="Euros al mes"
          incluirCero={false}
          decimalesEje={0}
          decimales={2}
          fuentes={[
            ...CLASES_PENSION.map((c) => d.pensionMediaPorClase[c].dato),
            ...(precios === 'constantes' ? [fuenteDeflactor] : []),
          ]}
          nota={
            precios === 'constantes'
              ? `Euros constantes: importe × ${etiquetaDeflactor} del año base ÷ ${etiquetaDeflactor} del año del importe (cálculo de la web). El IPC de diciembre sale de la serie mensual del INE; no se usa el deflactor del consumo de los hogares.`
              : undefined
          }
          comoLeerlo={
            <>
              <p>
                La pensión media del total del sistema pasa{' '}
                {deAHasta(d.pensionMediaTotal.puntos, euros)} en euros corrientes (
                {variacionRelativa(vMediaTotal.relativa ?? 0)}) y, en euros constantes de{' '}
                {etiquetaBase} (con el {etiquetaDeflactor}),{' '}
                {variacionRelativa(vMediaConstantes.relativa ?? 0)}. La pensión media de jubilación
                alcanza su valor más alto en {jubilacionMedia.anio}, con{' '}
                {euros(jubilacionMedia.valor)}.
              </p>
              <p>
                Elegir un deflactor u otro cambia el resultado: el dato es un valor a principios de
                diciembre y el IPC medio anual promedia los doce meses del año.
                {diferenciaDeflactores === null
                  ? ''
                  : ` Entre los años de la serie, la mayor diferencia relativa entre el IPC de diciembre y el IPC medio del mismo año es la de ${diferenciaDeflactores.anio} (${puntosAPorcentaje(diferenciaDeflactores.relativa * 100)}); depende de cómo evolucionen los precios dentro de cada año, no solo de su nivel.`}
              </p>
            </>
          }
        />
        <h3 id="pension-media-advertencias">Qué es y qué no es esta pensión media</h3>
        <ul className="hist-estado-lista">
          <li>
            Es una media por pensión, no por pensionista: quien cobra más de una pensión cuenta en
            cada una de ellas.
          </li>
          <li>
            Mezcla regímenes cuyas pensiones medias tienen niveles distintos, de modo que su valor
            depende también del peso de cada régimen.
          </li>
          <li>
            No es la pensión media de las altas nuevas: esa es otra serie (véase la sección de altas
            y bajas).
          </li>
          <li>
            Tiene efecto composición: cada año entran pensiones nuevas y salen otras, y las cuantías
            de unas y otras no coinciden, de modo que la media cambia aunque ninguna pensión se
            revalorice.
            {comparacion.altasSuperior.length + comparacion.altasInferior.length === 0
              ? ''
              : ` Con los datos de altas y bajas de esta página (de ${comparacion.desde} a ${comparacion.hasta}), la pensión media de las altas es superior a la de las bajas en ${nombresClases(comparacion.altasSuperior) || 'ninguna clase'}${comparacion.altasInferior.length === 0 ? '' : ` y es inferior en ${nombresClases(comparacion.altasInferior)}`}; por eso el sentido del efecto depende de la clase.`}
          </li>
        </ul>
      </section>
    </>
  );
}
