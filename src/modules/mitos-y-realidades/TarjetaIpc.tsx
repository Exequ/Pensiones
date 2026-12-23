/**
 * Tarjeta de la afirmación sobre la revalorización y el IPC. No muestra ningún acumulado: la serie
 * de revalorización de /data no incluye la paga por desviación de 2001 a 2010 y, si tuviera años sin
 * norma, la página los calcula y los declara. Toda cifra sale de /data
 * a través de `datos-mitos.ts`; los textos no llevan dígitos.
 */
import type { Columna } from '../../components/DataTable';
import { SourceLine } from '../../components/SourceLine';
import { unirConY } from '../../engine/formato';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { puntosAPorcentaje } from '../historico/formatos';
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

/** «de 2011 a 2012» o «2015» según el tramo. */
const textoTramo = ([desde, hasta]: readonly [number, number]): string =>
  desde === hasta ? String(desde) : `de ${desde} a ${hasta}`;

export function TarjetaIpc({ mito, indice, total }: TarjetaProps) {
  const d = datosMitos().ipc;
  const huecos = d.aniosSinRevalorizacion;
  const textoHuecos = huecos.map(textoTramo).join(' y ');
  const r = d.regla2011;
  // Años con las dos cifras desde la regla de 2011 (antes regía la paga por desviación).
  const comparables = d.filas.filter((f) => f.anio >= r.anio && f.diferenciaMedia !== null);
  const debajo = comparables.filter((f) => (f.diferenciaMedia ?? 0) < 0);
  const encima = comparables.filter((f) => (f.diferenciaMedia ?? 0) > 0);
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
      titulo: 'Revalorización aplicada',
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
          <Clave>No siempre.</Clave> Desde {r.anio}, el porcentaje general de revalorización quedó
          por debajo de la variación media anual del IPC en {debajo.length} de los{' '}
          {comparables.length} años con las dos cifras (
          {unirConY(debajo.map((f) => String(f.anio)))}) y por encima en {encima.length}.
        </>
      }
      resumen={
        <p>
          Antes de {r.anio}, la comparación no recoge la paga por desviación del IPC, que no consta
          en las fuentes consultadas.
        </p>
      }
      medible={
        <>
          <p>
            La regla vigente de la Ley General de la Seguridad Social usa otra: la media de los IPC
            interanuales de los meses que fija la regla hasta un último mes de medición (los datos
            de la regla se muestran más abajo). La regla ha cambiado a lo largo del periodo: la
            cronología de reformas está en la página «Reformas».
          </p>
          <p>
            La tarjeta da la diferencia año a año, no el acumulado de la revalorización frente al
            IPC.{' '}
            {textoHuecos === ''
              ? ''
              : `La serie no tiene porcentaje general de ${textoHuecos} (no consta la norma en las fuentes consultadas). `}
            La de {r.anio} se registra como un incremento nulo, por la suspensión de la
            revalorización de las normas de ese año, con las excepciones que se resumen más abajo.
            En los primeros años de la serie solo figura la revalorización inicial: la paga por
            desviación del IPC no consta en las fuentes consultadas, salvo el pago único ligado al
            ejercicio anterior que recoge el real decreto de {r.anio}, que la serie tampoco incluye.
          </p>
        </>
      }
    >
      <TablaConFuente
        titulo="Revalorización aplicada y variación del IPC, año a año"
        columnas={columnas}
        filas={filas}
        fuentes={[d.ipcMedia.datos[0], d.ipcDiciembre.datos[0]].flatMap((x) =>
          x === undefined ? [] : [x],
        )}
        pie="Las celdas con raya son años sin dato en los datos. Las diferencias están en puntos porcentuales y solo se calculan en los años con las dos cifras."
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

      <GraficoSeries
        titulo="Revalorización aplicada menos IPC, año a año"
        titular={
          debajo.length === 0
            ? undefined
            : `Desde ${String(r.anio)}, la revalorización queda por debajo del IPC medio en ${String(debajo.length)} de los ${String(comparables.length)} años`
        }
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
        fuentes={[d.ipcMedia.datos[0], d.ipcDiciembre.datos[0]].flatMap((x) =>
          x === undefined ? [] : [x],
        )}
        nota="Cálculo de la web: porcentaje de revalorización menos variación del IPC, solo en los años con las dos cifras. Los años sin barra son años sin dato de revalorización o de IPC; no se rellenan. La fuente de la revalorización de cada año es la norma de ese año (se despliega bajo la tabla anterior)."
        comoLeerlo={
          <>
            <p>
              Una barra positiva indica que la revalorización aplicada fue mayor que la variación
              del IPC de ese año con esa medida; una barra negativa, menor. Con una medida y con la
              otra el signo puede ser distinto en el mismo año.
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
