/**
 * Tarjetas de las afirmaciones sobre la hucha, la financiación y el saldo del sistema. Toda cifra
 * sale de /data a través de `datos-mitos.ts`; los textos no llevan dígitos.
 */
import { desdeElMaximo, recorrido, signoComunUltimoAnio } from '../../engine/titulares';
import type { HitoGrafico } from '../historico/marcas-grafico';
import type { Columna } from '../../components/DataTable';
import {
  escalar,
  extremos,
  valorEn,
  variacion,
  type PuntoAnual,
} from '../../engine/series-historicas';
import { minimoPorValor } from '../../engine/mitos';
import { formatearPorcentaje } from '../../engine/formato';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { GraficoSeries } from '../historico/GraficoSeries';
import {
  decimal1,
  decimal2,
  entero,
  millonesEuros,
  puntosAPorcentaje,
  variacionRelativa,
} from '../historico/formatos';
import { FigureList } from '../../components/FigureList';
import { InternalLink } from '../../components/InternalLink';
import { ANCLA_PRESTAMOS_PRACTICA } from '../hucha/apartados';
import { Afirmacion, Clave, type Mito } from './Afirmacion';
import { FuentesDesplegables, TablaConFuente } from './bloques';
import { DefinicionMitos } from './DefinicionMitos';
import { LineaOcde } from './LineaOcde';
import { PalabraConNota } from './PalabraConNota';
import { PREGUNTA_DEL_USUARIO_MEI } from './textos-usuario';
import { datosMitos } from './datos-mitos';

interface TarjetaProps {
  readonly mito: Mito;
  readonly indice: number;
  readonly total: number;
}

type FilaTexto = Record<string, string | number | null>;

const TRIMESTRES = ['Primer trimestre', 'Segundo', 'Tercero', 'Cuarto'] as const;

export function TarjetaHucha({ mito, indice, total }: TarjetaProps) {
  const d = datosMitos().hucha;
  const valor = d.valor.puntos;
  const { primero, ultimo } = extremos(valor);
  const mayorRetirada = minimoPorValor(d.disposiciones.puntos);
  const retiradas = escalar(d.disposiciones.puntos, -1);
  const ultimoMesesEjecucion = d.mesesEjecucion.at(-1);
  const ultimoMesesCatorce = d.mesesCatorcePagas.at(-1);
  const primerAnioLiquidacion = d.mesesLiquidacion[0]?.anio;
  const mei = d.pesoMei;
  const meiUltimo = mei.anios.at(-1);
  const tr = d.transferencias;
  const p = d.prestamos;
  const primerSinRetirada = d.aniosSinDisposiciones[0];
  // Los dos momentos que explica el resumen de la tarjeta: el máximo y la llegada del MEI.
  const hitos: HitoGrafico[] = [
    {
      anio: d.maximo.anio,
      texto: `máximo, ${String(d.maximo.anio)}`,
      serie: 'valor',
      forma: 'punto',
    },
    {
      anio: mei.desde,
      texto: `desde ${String(mei.desde)}, cotización del MEI`,
      serie: 'valor',
      forma: 'linea',
    },
  ];
  const filasMei: FilaTexto[] = mei.anios.map((a) => ({
    anio: String(a.anio),
    dotaciones: a.dotaciones,
    mei: a.mei,
    peso: a.peso,
  }));
  const columnasMei: Columna<FilaTexto>[] = [
    { clave: 'anio', titulo: 'Año' },
    {
      clave: 'dotaciones',
      titulo: 'Dotaciones al Fondo (millones de euros al año)',
      tipo: 'numero',
      decimales: 0,
    },
    {
      clave: 'mei',
      titulo: 'Con cargo al MEI (millones de euros al año)',
      tipo: 'numero',
      decimales: 0,
    },
    { clave: 'peso', titulo: 'Parte del MEI', tipo: 'porcentaje', decimales: 1 },
  ];

  const filasReferencias: FilaTexto[] = [
    { referencia: 'Valor máximo de la serie', anio: String(d.maximo.anio), valor: d.maximo.valor },
    { referencia: 'Último valor de la serie', anio: String(ultimo.anio), valor: ultimo.valor },
    {
      referencia: 'Mayor retirada anual',
      anio: String(mayorRetirada.anio),
      valor: -mayorRetirada.valor,
    },
  ];
  const columnasReferencias: Columna<FilaTexto>[] = [
    { clave: 'referencia', titulo: 'Referencia' },
    { clave: 'anio', titulo: 'Año' },
    { clave: 'valor', titulo: 'Millones de euros', tipo: 'numero', decimales: 0 },
  ];

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[{ slug: 'hucha' }, { slug: 'proyecciones' }]}
      tituloDetalle="El Fondo, en meses de gasto"
      detalle={<DefinicionMitos id="fondo-en-meses-de-gasto" />}
      respuesta={
        <>
          <Clave>No está vacía, pero cubre muy poco.</Clave>{' '}
          {ultimoMesesEjecucion === undefined ? null : (
            <strong className="mito-enfasis">
              En {ultimoMesesEjecucion.anio} equivale a únicamente{' '}
              {decimal1(ultimoMesesEjecucion.valor)} meses de gasto en pensiones contributivas.
            </strong>
          )}
        </>
      }
      resumen={
        <>
          <p>
            A fin de {ultimo.anio}, el Fondo de Reserva vale {millonesEuros(ultimo.valor)}, el{' '}
            {formatearPorcentaje(ultimo.valor / d.maximo.valor, { decimales: 0 })} de su máximo (
            {millonesEuros(d.maximo.valor)} en {d.maximo.anio}).
          </p>
          <p className="mito-parrafo-con-nota">
            Desde {mei.desde} se ha vuelto a llenar sobre todo con el Mecanismo de Equidad
            Intergeneracional (MEI): una{' '}
            <PalabraConNota palabra="cotización">{PREGUNTA_DEL_USUARIO_MEI}</PalabraConNota>{' '}
            adicional en la nómina que, por ley, no genera derecho a prestaciones y se destina al
            Fondo de Reserva. Entre {mei.desde} y {mei.hasta}, el MEI aportó{' '}
            {millonesEuros(mei.mei)} de los {millonesEuros(mei.dotaciones)} de dotaciones al Fondo,
            el {formatearPorcentaje(mei.peso, { decimales: 1 })}
            {meiUltimo === undefined
              ? '.'
              : ` (el ${formatearPorcentaje(meiUltimo.peso, { decimales: 1 })} en ${String(meiUltimo.anio)}).`}
          </p>
          <p>
            El desfase entre cotizaciones y pensiones no lo cubre el Fondo, sino el Estado: en{' '}
            {tr.ultimo.anio}, las transferencias corrientes del Estado a la Seguridad Social suman{' '}
            {millonesEuros(tr.ultimo.valor)} en el año
            {tr.trimestres.length === TRIMESTRES.length
              ? '. Por trimestres, en millones de euros:'
              : '.'}
          </p>
          {tr.trimestres.length === TRIMESTRES.length ? (
            <FigureList
              etiqueta="Transferencias corrientes del Estado, por trimestre"
              cifras={tr.trimestres.map((t, j) => ({
                nombre: TRIMESTRES[j] ?? '',
                valor: t.valor,
                texto: entero(t.valor),
              }))}
            />
          ) : null}
          {primerSinRetirada === undefined ? null : (
            <p>Desde {primerSinRetirada} no se ha retirado nada del Fondo.</p>
          )}
          <p>
            El Estado también presta dinero a la Seguridad Social:{' '}
            {millonesEuros(p.anexoRecientes.importe)} entre {p.anexoRecientes.desde} y{' '}
            {p.anexoRecientes.hasta}
            {p.sinIntereses ? ', sin intereses' : ''}
            {p.plazoAnios === null
              ? ''
              : ` y a devolver en un plazo máximo de ${String(p.plazoAnios)} años cada préstamo`}
            .{' '}
            {p.devuelto === 0
              ? `A fin de ${String(p.anioDeclaracion)} no se había devuelto nada.`
              : `A fin de ${String(p.anioDeclaracion)} se habían devuelto ${millonesEuros(p.devuelto)}.`}{' '}
            <InternalLink pagina="/hucha" destino={ANCLA_PRESTAMOS_PRACTICA}>
              Qué significan en la práctica, en «La hucha»
            </InternalLink>
          </p>
        </>
      }
      medible={
        <p>
          «Vaciado» puede referirse al valor frente a su máximo, al saldo actual o a los meses de
          gasto que cubre: se muestran las tres referencias. El valor es el que publican los
          informes a las Cortes, a precio de adquisición.
        </p>
      }
    >
      <GraficoSeries
        titulo="Valor del Fondo de Reserva al cierre de cada año"
        titular={recorrido({
          sujeto: 'El Fondo de Reserva',
          puntos: desdeElMaximo(valor),
          valor: entero,
          unidad: 'millones de euros corrientes',
        })}
        tipos={['observado']}
        hitos={hitos}
        descripcion="Valor a precio de adquisición. Unidad: miles de millones de euros."
        series={[
          {
            clave: 'valor',
            etiqueta: 'Valor del Fondo',
            puntos: valor,
            color: 'fondo-reserva',
            area: true,
          },
        ]}
        unidadEje="Miles de millones de euros"
        divisorEje={1000}
        incluirCero
        fuentes={d.valor.dato}
        comoLeerlo={
          <>
            <p>
              El valor pasa de {millonesEuros(primero.valor)} en {primero.anio} a un máximo de{' '}
              {millonesEuros(d.maximo.valor)} en {d.maximo.anio} y es de{' '}
              {millonesEuros(ultimo.valor)} en {ultimo.anio}.
            </p>
            <p>Mide el valor acumulado a precio de adquisición, no a precio de mercado.</p>
          </>
        }
      />

      <GraficoSeries
        titulo="Importe retirado del Fondo de Reserva en cada año"
        titular={
          mayorRetirada.valor < 0
            ? `La mayor retirada del Fondo es de ${entero(-mayorRetirada.valor)} millones de euros corrientes, en ${String(mayorRetirada.anio)}`
            : undefined
        }
        tipos={['calculo']}
        descripcion="Disposiciones anuales, derivadas de la diferencia entre acumulados. Unidad: miles de millones de euros."
        tipo="barras-agrupadas"
        series={[
          {
            clave: 'retirada',
            etiqueta: 'Importe retirado',
            color: 'fondo-reserva',
            puntos: retiradas,
          },
        ]}
        unidadEje="Miles de millones de euros"
        divisorEje={1000}
        decimalesEje={0}
        fuentes={d.disposiciones.dato}
        nota="Cálculo de la web: cada cifra anual es la diferencia entre dos años consecutivos de las disposiciones acumuladas publicadas. Los años sin barra son años sin retirada."
        comoLeerlo={
          <p>
            La mayor retirada anual de la serie es de {millonesEuros(-mayorRetirada.valor)} en{' '}
            {mayorRetirada.anio}.
          </p>
        }
      />

      <TablaConFuente
        titulo="Dotaciones al Fondo de Reserva y parte que procede del MEI, por año"
        columnas={columnasMei}
        filas={filasMei}
        fuentes={[d.datoDotaciones, d.destinoMei.dato]}
        pie="Las dotaciones del año son la diferencia entre dos años de las dotaciones acumuladas que publican los informes a las Cortes; la parte del MEI es un cálculo de la web."
      />
      <FuentesDesplegables
        datos={[...tr.datos, ...p.datos.devuelto, ...p.datos.condiciones]}
        resumen="Fuentes de las transferencias y de los préstamos"
        titulo="Transferencias del Estado y préstamos del Estado a la Seguridad Social"
      />

      <GraficoSeries
        titulo="Meses de gasto en pensiones contributivas que equivale el valor del Fondo"
        titular={
          ultimoMesesEjecucion === undefined
            ? undefined
            : `El Fondo de Reserva equivale a ${decimal2(ultimoMesesEjecucion.valor)} meses de gasto en pensiones en ${String(ultimoMesesEjecucion.anio)}`
        }
        tipos={['calculo']}
        descripcion="Valor del Fondo entre la doceava parte del gasto anual. Unidad: meses de gasto."
        series={[
          {
            clave: 'liquidacion',
            etiqueta: 'Referencia (liquidaciones)',
            color: 'fondo-reserva',
            puntos: d.mesesLiquidacion,
          },
          {
            clave: 'ejecucion',
            etiqueta: 'Referencia (ejecución)',
            color: 'fondo-reserva',
            puntos: d.mesesEjecucion,
          },
          {
            clave: 'catorce',
            etiqueta: 'Contraste (catorce pagas)',
            color: 'neutro-medio',
            puntos: d.mesesCatorcePagas,
          },
        ]}
        unidadEje="Meses de gasto"
        decimales={2}
        decimalesEje={1}
        incluirCero
        fuentes={d.datosMeses}
        nota="Cálculo de la web, el mismo que en la página «La hucha». Liquidaciones y ejecución son dos documentos de origen y no se unen en una sola línea."
        comoLeerlo={
          <>
            <p>
              Referencia: obligaciones reconocidas de las pensiones contributivas con el complemento
              a mínimos, de las liquidaciones del presupuesto (hasta el último año con ese
              documento) y de la ejecución del presupuesto (después); son dos documentos de origen y
              no se unen en una sola línea. Contraste: pensiones en vigor por su pensión media en
              catorce pagas. Es el mismo cálculo que en la página «La hucha». La serie de gasto
              empieza en {primerAnioLiquidacion}.
            </p>
            {ultimoMesesEjecucion === undefined || ultimoMesesCatorce === undefined ? null : (
              <p>
                En {ultimoMesesEjecucion.anio}, el valor del Fondo equivale a{' '}
                {decimal2(ultimoMesesEjecucion.valor)} meses de gasto con la referencia de la
                ejecución y a {decimal2(ultimoMesesCatorce.valor)} con el contraste de catorce
                pagas.
              </p>
            )}
            <p>
              Mide cuánto tiempo del gasto actual en pensiones contributivas cubriría el valor del
              Fondo.
            </p>
          </>
        }
      />

      {d.mesesTransferencias.ultimo === undefined ? null : (
        <GraficoSeries
          titulo="Valor del Fondo de Reserva, en meses de transferencias del Estado"
          titular={`El Fondo de Reserva equivale a ${decimal2(d.mesesTransferencias.ultimo.valor)} meses de transferencias del Estado en ${String(d.mesesTransferencias.ultimo.anio)}`}
          tipos={['calculo']}
          descripcion="Valor del Fondo al cierre del año dividido entre las transferencias corrientes del Estado del mismo año. Unidad: meses de transferencias."
          series={[
            {
              clave: 'liquidacion',
              etiqueta: d.mesesTransferencias.etiquetaLiquidacion,
              color: 'fondo-reserva' as const,
              puntos: d.mesesTransferencias.liquidacion,
            },
            {
              clave: 'ejecucion',
              etiqueta: d.mesesTransferencias.etiquetaEjecucion,
              color: 'fondo-reserva' as const,
              puntos: d.mesesTransferencias.ejecucion,
            },
          ].filter((serie) => serie.puntos.length > 0)}
          unidadEje="Meses de transferencias"
          incluirCero
          decimales={2}
          decimalesEje={1}
          fuentes={d.mesesTransferencias.datos}
          nota="Cálculo de la web, el mismo que en la página «La hucha». Las transferencias son las corrientes del Estado y organismos autónomos de la liquidación del presupuesto (hasta el último año de ese tramo) y de la ejecución (desde el año de la ruptura de serie); las dos series no se unen en una sola línea."
          comoLeerlo={
            <p>
              En {d.mesesTransferencias.ultimo.anio}, el valor del Fondo equivale a{' '}
              {decimal2(d.mesesTransferencias.ultimo.valor)} meses de las transferencias corrientes
              del Estado de ese año. Compara el tamaño del Fondo con otra magnitud del sistema.
            </p>
          }
        />
      )}
      <DefinicionMitos id="fondo-en-meses-de-transferencias" />

      <TablaConFuente
        titulo="Referencias del valor y de las retiradas del Fondo"
        columnas={columnasReferencias}
        filas={filasReferencias}
        fuentes={[d.valor.dato, d.disposiciones.dato]}
      />
      <ComoLeerlo>
        <p>
          La tabla reúne las tres referencias con las que puede formularse «vaciado»: el máximo del
          valor, el último valor y la mayor retirada. Las cifras son del Fondo de Reserva, no de
          otros activos de la Seguridad Social.
        </p>
      </ComoLeerlo>
    </Afirmacion>
  );
}

export function TarjetaImpuestos({ mito, indice, total }: TarjetaProps) {
  const d = datosMitos().impuestos;
  const ultimoAnio = d.transferencias.puntos.at(-1);
  const variacionTransferencias = variacion(d.transferencias.puntos);
  const prestamo = d.prestamoMaximo;

  const aniosComunes = d.proporcionCotizaciones.map((p) => p.anio);
  const anioPeso = aniosComunes.at(-1);
  const pesoCot = anioPeso === undefined ? undefined : valorEn(d.proporcionCotizaciones, anioPeso);
  const pesoTr = anioPeso === undefined ? undefined : valorEn(d.proporcionTransferencias, anioPeso);
  const ultimoPeso =
    anioPeso === undefined || pesoCot === undefined || pesoTr === undefined
      ? undefined
      : { anio: anioPeso, cotizaciones: pesoCot, transferencias: pesoTr };
  const filasPeso: FilaTexto[] = aniosComunes.map((anio) => ({
    anio: String(anio),
    cotizaciones: valorEn(d.proporcionCotizaciones, anio) ?? null,
    transferencias: valorEn(d.proporcionTransferencias, anio) ?? null,
  }));
  const columnasPeso: Columna<FilaTexto>[] = [
    { clave: 'anio', titulo: 'Año' },
    { clave: 'cotizaciones', titulo: 'Cotizaciones sociales', tipo: 'porcentaje', decimales: 1 },
    {
      clave: 'transferencias',
      titulo: 'Transferencias corrientes del Estado',
      tipo: 'porcentaje',
      decimales: 1,
    },
  ];

  const partidas: FilaTexto[] = [
    {
      partida:
        'Transferencia prevista en el proyecto de presupuestos para cubrir gastos «impropios»',
      periodo: d.transferenciaPrevistaPge.periodo,
      importe: d.transferenciaPrevistaPge.valor,
      naturaleza: d.transferenciaPrevistaPge.notas,
    },
    ...(prestamo === undefined
      ? []
      : [
          {
            partida: 'Préstamo del Estado: importe máximo autorizable',
            periodo: prestamo.periodo,
            importe: typeof prestamo.valor === 'number' ? prestamo.valor : null,
            naturaleza: `Operación financiera, no transferencia corriente. ${prestamo.notas}`,
          },
        ]),
  ];
  const columnasPartidas: Columna<FilaTexto>[] = [
    { clave: 'partida', titulo: 'Partida' },
    { clave: 'periodo', titulo: 'Año' },
    { clave: 'importe', titulo: 'Millones de euros', tipo: 'numero', decimales: 0 },
    { clave: 'naturaleza', titulo: 'Qué es, según la fuente' },
  ];

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[{ slug: 'financiacion-y-deficit' }, { slug: 'hucha' }]}
      respuesta={
        ultimoPeso === undefined ? null : (
          <>
            <Clave>En parte.</Clave> En {ultimoPeso.anio}, las cotizaciones sociales son el{' '}
            {formatearPorcentaje(ultimoPeso.cotizaciones, { decimales: 0 })} de los ingresos no
            financieros de la Seguridad Social y las transferencias corrientes del Estado, que se
            pagan con los ingresos generales del Estado, el{' '}
            {formatearPorcentaje(ultimoPeso.transferencias, { decimales: 0 })}.
          </>
        )
      }
      resumen={
        ultimoPeso === undefined ? null : (
          <p>
            Además, el Estado presta dinero a la Seguridad Social, que lo debe devolver:{' '}
            <InternalLink pagina="/hucha" destino={ANCLA_PRESTAMOS_PRACTICA}>
              los préstamos del Estado, en «La hucha»
            </InternalLink>
            .
          </p>
        )
      }
      medible={
        <p>
          La ejecución clasifica las transferencias por origen, no por finalidad: no separa la parte
          que paga pensiones contributivas de la que paga otras prestaciones.
        </p>
      }
    >
      <GraficoSeries
        titulo="Cotizaciones sociales y transferencias corrientes del Estado"
        titular={recorrido({
          sujeto: 'Las transferencias del Estado',
          plural: true,
          puntos: d.transferencias.puntos,
          valor: entero,
          unidad: 'millones de euros corrientes',
        })}
        tipos={['observado']}
        descripcion="Derechos reconocidos en el presupuesto del Sistema de la Seguridad Social. Unidad: miles de millones de euros."
        tipo="barras-agrupadas"
        series={[
          {
            clave: 'cotizaciones',
            etiqueta: 'Cotizaciones sociales',
            color: 'cotizaciones',
            puntos: d.cotizaciones.puntos,
          },
          {
            clave: 'transferencias',
            etiqueta: 'Transferencias corrientes del Estado',
            color: 'estado',
            puntos: d.transferencias.puntos,
          },
        ]}
        unidadEje="Miles de millones de euros"
        divisorEje={1000}
        fuentes={[d.cotizaciones.dato, d.transferencias.dato]}
        nota="Las transferencias son las del Estado y organismos autónomos a la Seguridad Social, clasificadas por origen, no por finalidad."
        comoLeerlo={
          <>
            <p>
              Las transferencias corrientes del Estado pasan de{' '}
              {millonesEuros(variacionTransferencias.valorDesde)} en {variacionTransferencias.desde}{' '}
              a {millonesEuros(variacionTransferencias.valorHasta)} en{' '}
              {variacionTransferencias.hasta}
              {variacionTransferencias.relativa === null
                ? ''
                : ` (${variacionRelativa(variacionTransferencias.relativa)})`}
              .
            </p>
            <p>Mide de dónde vienen los ingresos del sistema según el origen del dinero.</p>
          </>
        }
      />

      <TablaConFuente
        titulo="Peso de cada ingreso sobre los ingresos no financieros"
        columnas={columnasPeso}
        filas={filasPeso}
        fuentes={[d.cotizaciones.dato, d.transferencias.dato, d.derechos.dato]}
        pie="Cálculo de la web: cada ingreso dividido por los derechos reconocidos por operaciones no financieras del mismo año. Solo se muestran los años en que están las tres series."
      />
      <ComoLeerlo>
        <p>
          El peso se calcula sobre todos los ingresos no financieros del sistema, no solo sobre los
          que financian pensiones contributivas. Los ingresos por cotizaciones y las transferencias
          no suman el cien por cien: el resto de ingresos queda fuera de ambas columnas.
        </p>
        <p>
          {ultimoAnio === undefined
            ? ''
            : `El último año con las tres series es ${aniosComunes.at(-1)}. `}
          Qué parte de las pensiones contributivas se paga con impuestos depende además de cómo se
          atribuyan los complementos a mínimos y las reducciones de cuotas.
        </p>
      </ComoLeerlo>

      <GraficoSeries
        titulo="Deuda de la Seguridad Social, a fin de año"
        titular={recorrido({
          sujeto: 'La deuda de la Seguridad Social',
          puntos: d.deuda.puntos,
          valor: entero,
          unidad: 'millones de euros corrientes',
        })}
        tipos={['observado']}
        descripcion="Deuda del subsector Seguridad Social según el procedimiento de déficit excesivo. Unidad: miles de millones de euros."
        series={[
          {
            clave: 'deuda',
            etiqueta: 'Deuda de la Seguridad Social',
            puntos: d.deuda.puntos,
            color: 'deuda',
            area: true,
          },
        ]}
        unidadEje="Miles de millones de euros"
        divisorEje={1000}
        decimalesEje={0}
        incluirCero
        fuentes={d.deuda.dato}
        nota="Es el mismo dato que usa la página «La hucha». Los préstamos del Estado no son transferencias: son pasivos que se devuelven."
        comoLeerlo={
          <p>
            La serie es la deuda del subsector Seguridad Social. El Banco de España atribuye su
            variación a los préstamos que el Estado concede a la Tesorería General, y la serie no
            desglosa por acreedor.
          </p>
        }
      />

      <LineaOcde con="transferencias" />

      <TablaConFuente
        titulo="Otras partidas que citan las fuentes, de naturaleza distinta"
        columnas={columnasPartidas}
        filas={partidas}
        fuentes={[
          d.transferenciaPrevistaPge.dato,
          ...(prestamo === undefined ? [] : [prestamo.dato]),
        ]}
        pie="No se suman entre sí ni a las series de ejecución: son una previsión de un proyecto de presupuestos y la autorización de una operación financiera."
      />
    </Afirmacion>
  );
}

export function TarjetaSaldo({ mito, indice, total }: TarjetaProps) {
  const d = datosMitos().saldo;
  const [mNoFin, mTotal, mSec] = d.medidas;
  const ultimoAnio = d.noFinanciero.puntos.at(-1)?.anio ?? 0;
  const enUltimo = (puntos: readonly PuntoAnual[]) => valorEn(puntos, ultimoAnio);

  const signoComun = signoComunUltimoAnio([
    d.noFinanciero.puntos,
    d.total.puntos,
    mSec?.puntos ?? [],
  ]);

  const anios = d.noFinanciero.puntos.map((p) => p.anio);
  const filasDiferencias: FilaTexto[] = anios.map((anio) => {
    const fila: FilaTexto = { anio: String(anio) };
    d.diferencias.forEach((x, i) => {
      fila[`d${i}`] = valorEn(x.puntos, anio) ?? null;
    });
    return fila;
  });
  const columnasDiferencias: Columna<FilaTexto>[] = [
    { clave: 'anio', titulo: 'Año' },
    ...d.diferencias.map((x, i) => ({
      clave: `d${i}`,
      titulo: `Saldo ${x.etiqueta}`,
      tipo: 'numero' as const,
      decimales: 0,
    })),
  ];

  const noFin = enUltimo(d.noFinanciero.puntos);
  const total_ = enUltimo(d.total.puntos);
  const sec = enUltimo(d.sec.puntos);
  const saldos = [noFin, total_, sec].filter((v): v is number => v !== undefined);
  const negativos = saldos.filter((v) => v < 0).length;
  const todasNegativas = saldos.length > 0 && negativos === saldos.length;
  const cg = d.cotGasto;
  const br = d.brecha;
  const rep = d.reparto;
  const nc = d.noContributivo;
  const es = d.esade;
  const faltan = br.brecha > 0;
  const pibAnio = br.brecha / br.brechaPib;
  const sobrePib = (v: number) => formatearPorcentaje(v / pibAnio, { decimales: 2 });
  const numeroEsade = (c: { readonly valor: number | string }) =>
    typeof c.valor === 'number' ? c.valor : Number.NaN;
  const filasCotGasto: FilaTexto[] = d.cotGastoSerie.map((x) => ({
    anio: String(x.anio),
    cotizaciones: x.cotizaciones,
    gasto: x.gasto,
    diferencia: x.diferencia,
    pib: x.diferenciaPib,
    transferencias: valorEn(d.transferencias.puntos, x.anio) ?? null,
  }));
  const columnasCotGasto: Columna<FilaTexto>[] = [
    { clave: 'anio', titulo: 'Año' },
    {
      clave: 'cotizaciones',
      titulo: 'Cotizaciones sociales (millones de euros al año)',
      tipo: 'numero',
      decimales: 0,
    },
    {
      clave: 'gasto',
      titulo: 'Pensiones contributivas con el complemento a mínimos (millones de euros al año)',
      tipo: 'numero',
      decimales: 0,
    },
    {
      clave: 'diferencia',
      titulo: 'Cotizaciones menos pensiones (millones de euros al año)',
      tipo: 'numero',
      decimales: 0,
    },
    { clave: 'pib', titulo: 'Diferencia sobre el PIB', tipo: 'porcentaje', decimales: 1 },
    {
      clave: 'transferencias',
      titulo: 'Transferencias corrientes del Estado (millones de euros al año)',
      tipo: 'numero',
      decimales: 0,
    },
  ];
  const filasBrecha: FilaTexto[] = [
    {
      partida: 'Pensiones contributivas de la Seguridad Social, sin el complemento a mínimos',
      importe: br.pensionesSeguridadSocial,
      pib: br.pensionesSeguridadSocial / pibAnio,
    },
    {
      partida: 'Pensiones de Clases Pasivas',
      importe: br.pensionesClasesPasivas,
      pib: br.pensionesClasesPasivas / pibAnio,
    },
    {
      partida: 'Incapacidad temporal',
      importe: br.incapacidadTemporal,
      pib: br.incapacidadTemporal / pibAnio,
    },
    {
      partida: 'Resto de prestaciones contributivas, sin cese de actividad',
      importe: br.restoPrestaciones,
      pib: br.restoPrestaciones / pibAnio,
    },
    { partida: 'Gasto contributivo', importe: br.gasto, pib: br.gasto / pibAnio },
    {
      partida: 'Cotizaciones de la Seguridad Social, sin MEI ni cese de actividad',
      importe: br.cotizacionesConDerecho,
      pib: br.cotizacionesConDerecho / pibAnio,
    },
    {
      partida: 'Cuota de derechos pasivos (Clases Pasivas)',
      importe: br.cuotaDerechosPasivos,
      pib: br.cuotaDerechosPasivos / pibAnio,
    },
    { partida: 'Ingresos contributivos', importe: br.ingresos, pib: br.ingresos / pibAnio },
    {
      partida: 'Brecha contributiva (gasto menos ingresos)',
      importe: br.brecha,
      pib: br.brechaPib,
    },
  ];
  const columnasBrecha: Columna<FilaTexto>[] = [
    { clave: 'partida', titulo: 'Partida' },
    { clave: 'importe', titulo: 'Millones de euros al año', tipo: 'numero', decimales: 0 },
    { clave: 'pib', titulo: 'Sobre el PIB', tipo: 'porcentaje', decimales: 2 },
  ];
  const filasReparto: FilaTexto[] = [
    {
      partida: 'Transferencias corrientes del Estado a la Seguridad Social',
      importe: rep.transferencias,
    },
    { partida: 'Gasto no contributivo de la Seguridad Social', importe: rep.gastoNoContributivo },
    {
      partida: '— de él, complemento a mínimos de las pensiones contributivas',
      importe: nc.complementoMinimos,
    },
    { partida: '— de él, pensiones no contributivas', importe: nc.pensionesNoContributivas },
    {
      partida: '— de él, ingreso mínimo vital, prestaciones familiares y otros',
      importe: nc.resto,
    },
    { partida: 'Transferencias que quedan tras el gasto no contributivo', importe: rep.restantes },
    { partida: 'Brecha de la Seguridad Social', importe: br.brechaSeguridadSocial },
    {
      partida: 'Brecha de Clases Pasivas (presupuesto del Estado)',
      importe: br.brechaClasesPasivas,
    },
  ];
  // Fase RM: cómo se cubre la parte de la brecha de la Seguridad Social que no cubren las
  // transferencias (identidad contable de la ejecución del presupuesto del mismo año).
  const rb = d.restoBrecha;
  const fondo = d.disposicionFondoUltimo;
  const sinFondo = fondo !== null && fondo.anio === br.anio && (fondo.valor ?? 0) === 0;
  const lineaRestoBrecha =
    rb.restoSinCubrir > 0
      ? `Los ${millonesEuros(rb.restoSinCubrir)} restantes los cierran el préstamo del Estado del año (${millonesEuros(rb.prestamoEstado)}) y el resto de ingresos de la Seguridad Social, neto (${millonesEuros(rb.otrosIngresosNetos)})${rb.deficitTotal > 0 ? `, más un saldo presupuestario total negativo de ${millonesEuros(rb.deficitTotal)}, que se cubre con tesorería` : ''}; con ellos se pagan también los gastos de gestión (${millonesEuros(rb.gastosGestion)}).${sinFondo ? ` El Fondo de Reserva no aportó nada en ${String(br.anio)}: recibe el MEI.` : ''}`
      : `Las transferencias que quedan tras el gasto no contributivo cubren la brecha de la Seguridad Social en ${String(br.anio)}.`;
  const filasRestoBrecha: FilaTexto[] = [
    {
      partida: 'Brecha de la Seguridad Social que no cubren las transferencias',
      importe: rb.restoSinCubrir,
    },
    { partida: 'Préstamo del Estado del año (pasivos financieros)', importe: rb.prestamoEstado },
    {
      partida:
        'Resto de ingresos, neto: tasas, ingresos patrimoniales, de capital y financieros, transferencias que no son del Estado menos las pagadas, MEI menos activos financieros y cese de actividad',
      importe: rb.otrosIngresosNetos,
    },
    {
      partida: 'Saldo presupuestario total negativo (se cubre con tesorería)',
      importe: rb.deficitTotal,
    },
    {
      partida: 'Menos gastos de gestión (personal, bienes y servicios, financieros y de capital)',
      importe: -rb.gastosGestion,
    },
  ];
  const columnasReparto: Columna<FilaTexto>[] = [
    { clave: 'partida', titulo: 'Partida' },
    { clave: 'importe', titulo: 'Millones de euros al año', tipo: 'numero', decimales: 0 },
  ];

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[
        { slug: 'financiacion-y-deficit' },
        { slug: 'escala-del-gasto' },
        { slug: 'hucha' },
        { slug: 'proyecciones' },
      ]}
      tituloDetalle="Otras medidas del déficit"
      detalle={
        <>
          <p>
            Variante de perímetro estrecho: las cotizaciones sociales de la Seguridad Social (
            {millonesEuros(cg.cotizaciones)} en {cg.anio}, MEI y cese de actividad incluidos) menos
            las pensiones contributivas con el complemento a mínimos ({millonesEuros(cg.gasto)}) dan{' '}
            {millonesEuros(cg.diferencia)} al año
            {cg.diferenciaPib === null
              ? ''
              : `, el ${formatearPorcentaje(cg.diferenciaPib, { decimales: 1 })} del PIB`}
            {d.meiUltimo.anio === cg.anio
              ? `; sin el MEI, ${millonesEuros(cg.diferencia - d.meiUltimo.valor)}.`
              : '.'}{' '}
            Deja fuera Clases Pasivas, la incapacidad temporal y el resto de prestaciones
            contributivas, y cuenta el MEI, que va al Fondo de Reserva y no paga pensiones.
          </p>
          <TablaConFuente
            titulo="Variante de perímetro estrecho: cotizaciones frente a pensiones contributivas, por año"
            columnas={columnasCotGasto}
            filas={filasCotGasto}
            fuentes={d.datosCotGasto}
            pie="Cálculo de la web: cotizaciones sociales (derechos reconocidos) menos pensiones contributivas con el complemento a mínimos (obligaciones reconocidas), de la ejecución del presupuesto de la Seguridad Social; la diferencia sobre el PIB usa el PIB del INE."
          />
          <p>
            Los datos recogen también una previsión de una fuente institucional que estimaba para{' '}
            {d.deficitEstimado2023.periodo} un déficit de{' '}
            {millonesEuros(d.deficitEstimado2023.valor)}. {d.deficitEstimado2023.notas}
          </p>
        </>
      }
      respuesta={
        <Clave>
          {faltan
            ? 'Sí: las cotizaciones no alcanzan para pagar las prestaciones contributivas.'
            : 'No: las cotizaciones alcanzan para pagar las prestaciones contributivas.'}
        </Clave>
      }
      resumen={
        <>
          <p>
            En {br.anio}, la brecha contributiva, el gasto en prestaciones contributivas menos las
            cotizaciones sin MEI ni cese de actividad, es de {millonesEuros(Math.abs(br.brecha))} al
            año, el {formatearPorcentaje(Math.abs(br.brechaPib), { decimales: 2 })} del PIB (cálculo
            de la web, con las pensiones de Clases Pasivas). Según EsadeEcPol, que la delimita de
            forma parecida, es de {millonesEuros(numeroEsade(es.brechaMillones))}, el{' '}
            {puntosAPorcentaje(numeroEsade(es.brechaPib), 2)} del PIB.
          </p>
          <p>
            Las transferencias corrientes del Estado a la Seguridad Social (
            {millonesEuros(rep.transferencias)} en {br.anio}) pagan además el gasto no contributivo,
            que la ley financia con aportaciones del Estado (
            {millonesEuros(rep.gastoNoContributivo)}: complementos a mínimos, pensiones no
            contributivas y otras prestaciones); quedan {millonesEuros(rep.restantes)} frente a la
            parte de la brecha de la Seguridad Social, {millonesEuros(br.brechaSeguridadSocial)}. La
            de Clases Pasivas ({millonesEuros(br.brechaClasesPasivas)}) la paga el Estado en su
            propio presupuesto.
          </p>
          <p>{lineaRestoBrecha}</p>
          {saldos.length === 3 ? (
            <p>
              {todasNegativas
                ? `Las tres medidas oficiales del saldo de la Seguridad Social también son negativas en ${String(ultimoAnio)}.`
                : negativos === 0
                  ? `Las tres medidas oficiales del saldo de la Seguridad Social son positivas en ${String(ultimoAnio)}.`
                  : `De las tres medidas oficiales del saldo de la Seguridad Social, ${String(negativos)} son negativas en ${String(ultimoAnio)}.`}
            </p>
          ) : null}
        </>
      }
      medible={
        <>
          <p>
            La brecha contributiva compara el gasto en prestaciones contributivas con las
            cotizaciones sin MEI ni cese de actividad, en millones de euros al año. Entra en el
            gasto: las pensiones contributivas de la Seguridad Social sin el complemento a mínimos,
            las pensiones de Clases Pasivas (programa de pensiones del presupuesto del Estado), la
            incapacidad temporal y el resto de prestaciones contributivas de la Seguridad Social
            (nacimiento y cuidado de menor, riesgo durante el embarazo y la lactancia, recargos,
            entregas únicas y otras). Entra en los ingresos: las cotizaciones sociales de la
            Seguridad Social, incluidas las de accidentes de trabajo y las de los desempleados y
            beneficiarios de prestaciones, y la cuota de derechos pasivos de los funcionarios.
          </p>
          <p>
            No entran: el complemento a mínimos ({millonesEuros(nc.complementoMinimos)}), que la ley
            clasifica como no contributivo; el MEI ({millonesEuros(d.meiUltimo.valor)}), que va al
            Fondo de Reserva y no genera derecho a prestaciones; el cese de actividad de los
            autónomos, de los dos lados (cotización de {millonesEuros(d.ceseCotizaciones)} y
            prestación de {millonesEuros(d.ceseGasto)}), porque su cotización solo financia esa
            prestación; los gastos de gestión, los demás ingresos de la Seguridad Social, las
            transferencias del Estado y los préstamos.
          </p>
          <p>
            Las dos cifras casi coinciden por diferencias que se compensan. EsadeEcPol quita además
            de los ingresos las cotizaciones sobre la parte del salario que supera la base que da la
            pensión máxima (unos {millonesEuros(numeroEsade(es.iss))}, según De la Fuente) y del
            gasto los complementos por maternidad y por brecha de género (unos{' '}
            {millonesEuros(numeroEsade(es.complementosGenero))}, estimación de EsadeEcPol, que la
            ejecución del presupuesto no separa). En cambio, suma los gastos de gestión (incapacidad
            temporal, otras prestaciones y gestión: el{' '}
            {puntosAPorcentaje(numeroEsade(es.itOtrasGestionPib), 2)} del PIB, frente al{' '}
            {sobrePib(br.incapacidadTemporal + br.restoPrestaciones)} de la web sin gestión) y otros
            ingresos propios ({puntosAPorcentaje(numeroEsade(es.otrosIngresosPib), 2)} del PIB), y
            cuenta como cotizaciones de Clases Pasivas el{' '}
            {puntosAPorcentaje(numeroEsade(es.cotizacionesClasesPasivasPib), 2)} del PIB, según la
            AIReF, frente al {sobrePib(br.cuotaDerechosPasivos)} de la cuota de derechos pasivos que
            ingresa el Estado. Su cifra parte del avance de De la Fuente; la de la web, de la
            ejecución del presupuesto a diciembre.
          </p>
          <p>Las tres medidas oficiales del saldo, en {ultimoAnio}:</p>
          <ul>
            <li>
              Saldo presupuestario no financiero: {noFin === undefined ? '—' : millonesEuros(noFin)}{' '}
              al año. Ingresos menos gastos no financieros del presupuesto de la Seguridad Social;
              cuenta como ingreso las transferencias del Estado y no los préstamos.
            </li>
            <li>
              Saldo presupuestario total: {total_ === undefined ? '—' : millonesEuros(total_)} al
              año. Añade las operaciones financieras: los préstamos del Estado cuentan como ingreso,
              por eso sale más alto que el no financiero.
            </li>
            <li>
              Capacidad o necesidad de financiación en contabilidad nacional (SEC):{' '}
              {sec === undefined ? '—' : millonesEuros(sec)} al año (
              {puntosAPorcentaje(valorEn(d.secPib.puntos, ultimoAnio) ?? 0, 1)} del PIB). Mide todo
              el subsector de fondos de la Seguridad Social con criterio de devengo, no el
              presupuesto, y no cuenta los préstamos como ingreso.
            </li>
          </ul>
        </>
      }
    >
      <TablaConFuente
        titulo={`Brecha contributiva de ${String(br.anio)}: gasto e ingresos contributivos`}
        columnas={columnasBrecha}
        filas={filasBrecha}
        fuentes={[...d.datosBrecha, ...es.fuentes]}
        pie="Cálculo de la web con la delimitación de EsadeEcPol: sin el complemento a mínimos, el MEI ni el cese de actividad. Seguridad Social: ejecución del presupuesto a diciembre; Clases Pasivas: ejecución del presupuesto del Estado (IGAE, provisional)."
      />

      <TablaConFuente
        titulo={`Transferencias del Estado, gasto no contributivo y brecha, ${String(br.anio)}`}
        columnas={columnasReparto}
        filas={filasReparto}
        fuentes={d.datosReparto}
        pie="Cálculo de la web. Las transferencias son las corrientes; los préstamos del Estado no se suman: son pasivos que se devuelven."
      />

      <TablaConFuente
        titulo={`Cómo se cubre la brecha de la Seguridad Social que no cubren las transferencias, ${String(br.anio)}`}
        columnas={columnasReparto}
        filas={filasRestoBrecha}
        fuentes={d.datosRestoBrecha}
        pie="Cálculo de la web: identidad contable de la ejecución del presupuesto de la Seguridad Social (derechos y obligaciones reconocidos). Las cuatro partidas suman el importe de la primera fila; el dinero es el mismo en una caja común, así que la tabla dice qué cierra el hueco, no qué paga cada euro."
      />

      <GraficoSeries
        titulo="Tres medidas del saldo del sistema de la Seguridad Social"
        titular={
          signoComun === undefined
            ? undefined
            : `El saldo de ${String(signoComun.anio)} es ${signoComun.signo} con las tres medidas`
        }
        tipos={['observado', 'calculo']}
        descripcion="Saldo anual por definición. Unidad: millones de euros."
        series={[
          {
            clave: 'nofin',
            etiqueta: mNoFin?.etiqueta ?? '',
            color: 'tinta',
            puntos: d.noFinanciero.puntos,
          },
          {
            clave: 'total',
            etiqueta: mTotal?.etiqueta ?? '',
            color: 'neutro-medio',
            puntos: d.total.puntos,
          },
          {
            clave: 'sec',
            etiqueta: mSec?.etiqueta ?? '',
            color: 'apagado',
            puntos: mSec?.puntos ?? [],
          },
        ]}
        unidadEje="Millones de euros"
        decimalesEje={0}
        alto={380}
        fuentes={[d.noFinanciero.dato, d.total.dato, d.sec.dato]}
        nota="Los saldos presupuestarios son los del presupuesto del Sistema de la Seguridad Social; el SEC es la capacidad o necesidad de financiación del subsector de fondos de la Seguridad Social en contabilidad nacional, con criterio de devengo. Las tres medidas tienen perímetros y criterios distintos y no están conciliadas."
        comoLeerlo={
          <>
            <p>
              Cada medida responde a una pregunta distinta: qué resulta de las operaciones no
              financieras, qué resulta al añadir las financieras y cómo queda el subsector en
              contabilidad nacional. Ninguna de las tres es el «saldo contributivo» (cotizaciones
              menos prestaciones contributivas sin transferencias).
            </p>
          </>
        }
      />

      <TablaConFuente
        titulo="Diferencia entre las medidas del saldo, año a año"
        columnas={columnasDiferencias}
        filas={filasDiferencias}
        fuentes={[d.noFinanciero.dato, d.total.dato, d.sec.dato]}
        pie="Cálculo de la web: resta, año a año, de dos de las medidas anteriores. No es una conciliación: cada diferencia mezcla el criterio de caja o devengo, el perímetro y el tratamiento de los préstamos."
      />
      <ComoLeerlo>
        <p>
          La diferencia entre dos medidas es aritmética sobre las cifras publicadas. Una diferencia
          indica que las dos medidas no miden lo mismo.
        </p>
      </ComoLeerlo>

      <LineaOcde con="brecha" />
    </Afirmacion>
  );
}
