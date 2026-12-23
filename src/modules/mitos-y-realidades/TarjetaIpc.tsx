/**
 * Tarjeta de la afirmación sobre la revalorización y el IPC (fases MT1 y MT2): año a año y en el conjunto
 * desde la suspensión de la revalorización; antes regía otra regla, con la paga por desviación. Se usa el
 * porcentaje que queda en la pensión (serie consolidada), no la subida inicial de enero. Toda cifra sale de
 * /data a través de `datos-mitos.ts`; los textos no llevan dígitos.
 */
import type { Columna } from '../../components/DataTable';
import { SourceLine } from '../../components/SourceLine';
import type { Dato } from '../../engine/esquema-datos';
import { maximo, valorEn } from '../../engine/series-historicas';
import { enLetra, titularAcumulado, titularRevalorizacion } from '../../engine/titulares';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { entero, puntosAPorcentaje } from '../historico/formatos';
import { GraficoSeries } from '../historico/GraficoSeries';
import { Afirmacion, Clave, type Mito } from './Afirmacion';
import { FuentesDesplegables, TablaConFuente } from './bloques';
import { datosMitos } from './datos-mitos';

interface TarjetaProps {
  readonly mito: Mito;
  readonly indice: number;
  readonly total: number;
}

type FilaTexto = Record<string, string | number | null>;

export function TarjetaIpc({ mito, indice, total }: TarjetaProps) {
  const d = datosMitos().ipc;
  const r = d.regla2011;
  const { primera, segunda } = d.desviaciones;
  const b = d.balance;
  const anios = b.hasta - b.desde + 1;
  /** «1,5 % por debajo» o «1,5 % por encima». */
  const frenteAPrecios = (x: number) =>
    `${puntosAPorcentaje(Math.abs(x) * 100)} por ${x < 0 ? 'debajo' : 'encima'}`;
  const umbral = `${entero(Number(d.partidas.umbral.valor))} euros`;
  const partidasPosteriores = d.partidas.general.slice(1);
  // El año de más inflación enseña el desfase de la regla: la revalorización lo recoge al año siguiente.
  const masInflacion = maximo(d.ipcMedia.puntos);
  const siguiente = valorEn(d.revalorizacion.puntos, masInflacion.anio + 1);
  /** «Real Decreto-ley 8/2010»: el rango y el número de la norma salen del título del dato. */
  const normaCorta = (c: { readonly dato: { readonly source: { readonly title: string } } }) =>
    c.dato.source.title.split(',')[0] ?? '';
  const fraccion = (v: number | string) => (typeof v === 'number' ? v / 100 : null);
  const sitio = (c: { readonly ubicacion: string }) => c.ubicacion.split(';')[0] ?? '';
  const filasRegla: FilaTexto[] = [
    {
      concepto: 'Pensiones contributivas no excluidas',
      valor: 'Suspendida',
      norma: `${normaCorta(r.suspension)}, ${sitio(r.suspension)}; ${normaCorta(r.resto)}, ${sitio(r.resto)}`,
    },
    {
      concepto: 'Complementos por mínimos, no contributivas y SOVI no concurrentes',
      valor: fraccion(r.excluidas.valor),
      norma: `${normaCorta(r.excluidas)}, ${sitio(r.excluidas)}`,
    },
    {
      concepto: 'Referencia del pago único ligado al ejercicio anterior',
      valor: fraccion(r.pagoUnico.valor),
      norma: `${normaCorta(r.pagoUnico)}, ${sitio(r.pagoUnico)}`,
    },
  ];

  const norma = (c: Parameters<typeof normaCorta>[0] & Parameters<typeof sitio>[0]) =>
    `${normaCorta(c)}, ${sitio(c)}`;
  const inicial = (x: Dato) => ({
    concepto: 'Subida inicial, la de enero',
    valor: fraccion(x.value),
    norma: `${x.source.title.split(',')[0] ?? ''}, ${x.location ?? ''}`,
  });
  const filasDesviacion: FilaTexto[] = [
    { anio: String(primera.anio), ...inicial(primera.inicial) },
    {
      anio: String(primera.anio),
      concepto: 'Aumento adicional durante el año, sobre la pensión ya subida',
      valor: fraccion(primera.adicional.valor),
      norma: norma(primera.adicional),
    },
    {
      anio: String(primera.anio),
      concepto: 'Subida que queda en la pensión: el IPC medio de referencia',
      valor: fraccion(primera.compensado.valor),
      norma: norma(primera.compensado),
    },
    { anio: String(segunda.anio), ...inicial(segunda.inicial) },
    {
      anio: String(segunda.anio),
      concepto: 'Diferencia con el IPC medio, en puntos, abonada en un pago único',
      valor: fraccion(segunda.diferencia.valor),
      norma: `${norma(segunda.ley)}; ${norma(segunda.diferencia)}`,
    },
    {
      anio: String(segunda.anio),
      concepto: 'Subida que queda en la pensión: el IPC medio de referencia',
      valor: fraccion(segunda.compensado.valor),
      norma: `${norma(segunda.compensado)}; ${sitio(segunda.consolidacion)}`,
    },
  ];

  const filasPartida: FilaTexto[] = d.partidas.general.map((g, i) => ({
    desde: String(g.desde),
    general: g.diferencia,
    generalDesfase: g.diferenciaConDesfase,
    bajas: d.partidas.bajas[i]?.diferencia ?? null,
    bajasDesfase: d.partidas.bajas[i]?.diferenciaConDesfase ?? null,
  }));
  const columnaPartida = (clave: string, titulo: string): Columna<FilaTexto> => ({
    clave,
    titulo,
    tipo: 'porcentaje',
    decimales: 1,
  });

  const filas: FilaTexto[] = d.filas.map((f) => ({
    anio: String(f.anio),
    revalorizacion: f.revalorizacion === null ? null : f.revalorizacion / 100,
    ipcMedia: f.ipcMedia === null ? null : f.ipcMedia / 100,
    ipcDiciembre: f.ipcDiciembre === null ? null : f.ipcDiciembre / 100,
    diferenciaMedia: f.diferenciaMedia === null ? null : f.diferenciaMedia / 100,
    diferenciaDiciembre: f.diferenciaDiciembre === null ? null : f.diferenciaDiciembre / 100,
  }));
  const columnas: Columna<FilaTexto>[] = [
    { clave: 'anio', titulo: 'Año' },
    {
      clave: 'revalorizacion',
      titulo: 'Subida que queda en la pensión',
      tipo: 'porcentaje',
      decimales: 2,
    },
    { clave: 'ipcMedia', titulo: 'IPC medio anual', tipo: 'porcentaje', decimales: 1 },
    { clave: 'ipcDiciembre', titulo: 'IPC de diciembre', tipo: 'porcentaje', decimales: 1 },
    {
      clave: 'diferenciaMedia',
      titulo: 'Diferencia con el IPC medio',
      tipo: 'porcentaje',
      decimales: 2,
    },
    {
      clave: 'diferenciaDiciembre',
      titulo: 'Diferencia con el IPC de diciembre',
      tipo: 'porcentaje',
      decimales: 2,
    },
  ];

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[{ slug: 'como-se-calcula' }, { slug: 'reformas' }]}
      respuesta={
        <>
          <Clave>No siempre.</Clave> Desde {b.desde} la revalorización general supera al IPC medio
          en {b.encima.length} de {anios} años, pero en el conjunto queda un{' '}
          {frenteAPrecios(b.diferencia)} de los precios. Si se cuenta que la subida llega con un año
          de retraso, la diferencia es del {puntosAPorcentaje(-b.diferenciaConDesfase * 100)}. Casi
          toda viene de {r.anio}, cuando se suspendió la revalorización. Las pensiones de hasta{' '}
          {umbral} subieron más en {d.partidas.incremento.periodo} y perdieron menos.
        </>
      }
      resumen={
        <p>
          La regla actual sube las pensiones en enero con la inflación media de los{' '}
          {enLetra(Number(d.meses.valor))} meses anteriores, de diciembre a noviembre: la de{' '}
          {masInflacion.anio} ({puntosAPorcentaje(masInflacion.valor)} de IPC medio) llegó a las
          pensiones en {masInflacion.anio + 1}
          {siguiente === undefined ? '' : ` (${puntosAPorcentaje(siguiente)})`}. El resultado
          depende del año de partida:{' '}
          {partidasPosteriores
            .map((x) => `desde ${String(x.desde)}, un ${frenteAPrecios(x.diferencia)}`)
            .join('; ')}
          .
        </p>
      }
      medible={
        <>
          <p>
            La comparación principal usa la variación de la media anual del IPC. La regla vigente de
            la Ley General de la Seguridad Social usa otra medida: la media de los IPC interanuales
            de los meses que fija la propia regla. La regla ha cambiado a lo largo del periodo: la
            cronología está en la página «Reformas».
          </p>
          <p>
            El conjunto encadena el porcentaje general que quedó en la pensión cada año, sin contar
            los complementos ni las subidas mayores que tuvieron en algunos años las pensiones
            mínimas y las no contributivas. La de {r.anio} se cuenta como un incremento nulo, por la
            suspensión de la revalorización, y las de {primera.anio} y {segunda.anio}, con la
            desviación del IPC ya compensada.
          </p>
        </>
      }
    >
      <GraficoSeries
        titulo="Revalorización general menos IPC, año a año"
        titular={titularRevalorizacion(b)}
        tipos={['calculo']}
        descripcion="Diferencia en puntos porcentuales con el IPC medio anual y con el IPC de diciembre. Unidad: puntos porcentuales."
        tipo="barras-agrupadas"
        series={[
          {
            clave: 'media',
            etiqueta: 'Menos IPC medio anual',
            color: 'tinta',
            puntos: d.diferenciaMedia,
          },
          {
            clave: 'diciembre',
            etiqueta: 'Menos IPC de diciembre',
            color: 'neutro-medio',
            puntos: d.diferenciaDiciembre,
          },
        ]}
        unidadEje="Puntos porcentuales"
        decimales={2}
        decimalesEje={1}
        alto={380}
        fuentes={[
          d.revalorizacion.datos.at(-1),
          d.ipcMedia.datos[0],
          d.ipcDiciembre.datos[0],
        ].flatMap((x) => (x === undefined ? [] : [x]))}
        nota={`Las subidas de ${String(primera.anio)} y ${String(segunda.anio)} incluyen la desviación del IPC que se pagó al año siguiente.`}
        comoLeerlo={
          <>
            <p>
              Una barra positiva indica que la revalorización fue mayor que la variación del IPC de
              ese año con esa medida; una barra negativa, menor. Con una medida y con la otra el
              signo puede ser distinto en el mismo año.
            </p>
            <p>
              Las reglas de revalorización han cambiado a lo largo del periodo, de modo que los años
              no son comparables entre sí sin tener en cuenta qué regla regía en cada uno. El poder
              adquisitivo de una persona concreta depende además de su cesta de consumo y de los
              complementos que perciba.
            </p>
          </>
        }
      />

      <GraficoSeries
        titulo={`Revalorización acumulada y precios (${String(b.desde - 1)} = cien)`}
        titular={titularAcumulado(b)}
        tipos={['calculo']}
        descripcion="Porcentajes generales de revalorización encadenados e índice medio anual del IPC. Unidad: índice con base cien en el año anterior al primero."
        series={[
          {
            clave: 'precios',
            etiqueta: 'Precios (IPC medio)',
            color: 'tinta',
            puntos: b.precios,
          },
          {
            clave: 'revalorizacion',
            etiqueta: 'Revalorización',
            color: 'pensiones',
            puntos: b.revalorizacion,
          },
        ]}
        diferenciaEntre={['precios', 'revalorizacion']}
        unidadEje="Índice"
        decimales={1}
        decimalesEje={0}
        alto={360}
        fuentes={[d.revalorizacion.datos.at(-1), d.indicePrecios].flatMap((x) =>
          x === undefined ? [] : [x],
        )}
        nota="Es la pensión de quien ya la cobraba al principio y solo ha tenido la revalorización general."
        comoLeerlo={
          <>
            <p>
              Cada línea parte de cien en {b.desde - 1}. La franja entre las dos es lo que la
              revalorización ha quedado por debajo de los precios: un{' '}
              {puntosAPorcentaje(-b.diferencia * 100)} en {b.hasta}.
            </p>
            <p>
              La franja depende del año en que se mire. Se ensancha cuando la inflación sube, porque
              la revalorización la recoge al año siguiente, y se estrecha cuando baja.
            </p>
          </>
        }
      />

      <h3>Desde qué año se cuenta</h3>
      <p>
        En {d.partidas.incremento.periodo} las pensiones de hasta {umbral} al mes subieron un{' '}
        {puntosAPorcentaje(Number(d.partidas.incremento.valor), 0)} y el resto, un{' '}
        {puntosAPorcentaje(
          valorEn(d.revalorizacion.puntos, Number(d.partidas.incremento.periodo)) ?? Number.NaN,
          0,
        )}
        .
      </p>
      <TablaConFuente
        titulo={`Diferencia entre la revalorización acumulada y los precios hasta ${String(b.hasta)}, según el año de partida`}
        columnas={[
          { clave: 'desde', titulo: 'Desde' },
          columnaPartida('general', 'Pensión con la subida general'),
          columnaPartida('generalDesfase', 'La misma, con un año de retraso'),
          columnaPartida('bajas', `Pensión de hasta ${umbral} en ${d.partidas.incremento.periodo}`),
          columnaPartida('bajasDesfase', 'La misma, con un año de retraso'),
        ]}
        filas={filasPartida}
        fuentes={[
          d.revalorizacion.datos.at(-1),
          d.partidas.incremento.dato,
          d.indicePrecios,
        ].flatMap((x) => (x === undefined ? [] : [x]))}
        pie="Un porcentaje negativo indica que la pensión queda por debajo de los precios. «Con un año de retraso» compara cada subida con los precios del año anterior."
      />

      <h3>{`Las desviaciones de ${String(primera.anio)} y ${String(segunda.anio)}`}</h3>
      <p>
        En esos dos años la subida de enero quedó por debajo del IPC medio. La diferencia se abonó
        en un pago único antes de abril del año siguiente y quedó incorporada a la pensión, así que
        la subida siguiente se aplicó sobre el importe ya corregido.
      </p>
      <TablaConFuente
        titulo={`Subida inicial y subida que queda en la pensión en ${String(primera.anio)} y ${String(segunda.anio)}`}
        columnas={[
          { clave: 'anio', titulo: 'Año' },
          { clave: 'concepto', titulo: 'Concepto' },
          { clave: 'valor', titulo: 'Porcentaje', tipo: 'porcentaje', decimales: 2 },
          { clave: 'norma', titulo: 'Norma y artículo' },
        ]}
        filas={filasDesviacion}
        fuentes={[
          primera.inicial,
          primera.adicional.dato,
          primera.compensado.dato,
          segunda.inicial,
          segunda.ley.dato,
          segunda.compensado.dato,
        ]}
      />

      <h3>Año a año</h3>
      <TablaConFuente
        titulo="Revalorización general y variación del IPC, año a año"
        columnas={columnas}
        filas={filas}
        fuentes={[d.ipcMedia.datos[0], d.ipcDiciembre.datos[0]].flatMap((x) =>
          x === undefined ? [] : [x],
        )}
        pie="Las diferencias están en puntos porcentuales."
      />
      <FuentesDesplegables
        datos={d.revalorizacion.datos}
        titulo="Normas de la revalorización de cada año"
        resumen={`Ver las normas de cada año de la revalorización (${d.revalorizacion.datos.length} datos)`}
      />

      <h3>{`La regla de ${String(r.anio)} según el texto de la norma`}</h3>
      <TablaConFuente
        titulo={`Revalorización de las pensiones en ${String(r.anio)} según el texto de las normas: general nula y excepciones`}
        columnas={[
          { clave: 'concepto', titulo: 'Concepto' },
          { clave: 'valor', titulo: 'Revalorización', tipo: 'porcentaje', decimales: 1 },
          { clave: 'norma', titulo: 'Norma y artículo' },
        ]}
        filas={filasRegla}
        fuentes={[r.suspension.dato, r.excluidas.dato, r.pagoUnico.dato]}
        pie="El texto no enuncia un porcentaje para las pensiones no excluidas: «suspensión» y «mantendrán la cuantía» equivalen a un incremento nulo. El porcentaje de las excluidas figura en la exposición de motivos del real decreto y sus artículos lo desarrollan en importes «a cuenta» del IPC real."
      />

      <ComoLeerlo>
        <p>
          Regla vigente de revalorización: se promedian {String(d.meses.valor)} {d.meses.unidad} de
          IPC interanual;{' '}
          {d.ultimoMes.unidad.replace(
            /^mes del año anterior \(1-12\): /,
            'último mes de medición: ',
          )}
          ; suelo: {puntosAPorcentaje(Number(d.suelo.valor))} (
          {d.suelo.unidad.replace(/^% \(/, '').replace(/\)$/, '')}). La regla de cada año anterior
          está en la norma de ese año, no en una serie de los datos.
        </p>
      </ComoLeerlo>
      <SourceLine
        datos={[d.meses.dato, d.ultimoMes.dato, d.suelo.dato]}
        titulo="Regla vigente de revalorización"
      />
    </Afirmacion>
  );
}
