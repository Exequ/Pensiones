/**
 * De qué depende la tasa de pobreza de los mayores (fase MT2; carga diferida): tasas por edad con tres
 * escalas de equivalencia y dos umbrales, y las definiciones de las medidas de Eurostat y de la OCDE.
 */
import type { Columna } from '../../components/DataTable';
import { extremos } from '../../engine/series-historicas';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { puntosAPorcentaje } from '../historico/formatos';
import { TablaConFuente } from './bloques';
import { datosEscalas } from './datos-escalas';
import { datosMayores } from './datos-mayores';
import { datosMitos } from './datos-mitos';
import {
  ESCALAS_POBREZA,
  GRUPOS_SENSIBILIDAD,
  UMBRAL_HABITUAL,
  UMBRALES_ESCALAS,
} from './ids-datos';

type Fila = Record<string, string | number | null>;

/** Tasas por edad con tres escalas de equivalencia, al 60 y al 50 % de la mediana. */
export function TablaEscalas() {
  const d = datosEscalas();
  const { renta } = datosMayores();
  const { anio } = extremos(renta.total.puntos).ultimo;
  const clave = (escala: string, umbral: number) => `${escala}-${String(umbral)}`;
  const columnas: Columna<Fila>[] = [
    { clave: 'grupo', titulo: 'Edad' },
    ...ESCALAS_POBREZA.flatMap((e) =>
      UMBRALES_ESCALAS.map((u) => ({
        clave: clave(e.id, u),
        titulo: `${e.nombre}, ${puntosAPorcentaje(u, 0)}`,
        tipo: 'porcentaje' as const,
        decimales: 1,
      })),
    ),
  ];
  const filas: Fila[] = d.tasas.map((t) => ({
    grupo: t.grupo.charAt(0).toUpperCase() + t.grupo.slice(1),
    ...Object.fromEntries(
      t.columnas.map((c) => [clave(c.escala.id, c.umbral), c.valor / 100] as const),
    ),
  }));

  return (
    <>
      <p>
        También se mantiene con otras escalas para ajustar la renta al tamaño del hogar. Con la raíz
        cuadrada, en cambio, la tasa de las personas de {renta.grupoMasMayores} (
        {puntosAPorcentaje(d.tasa(GRUPOS_SENSIBILIDAD.masMayores, 'raiz', UMBRAL_HABITUAL))}) supera
        la de todas las edades (
        {puntosAPorcentaje(d.tasa(GRUPOS_SENSIBILIDAD.todas, 'raiz', UMBRAL_HABITUAL))}).
      </p>
      <TablaConFuente
        titulo={`Tasa de riesgo de pobreza por edad según la escala de equivalencia y el umbral, ${String(anio)}`}
        columnas={columnas}
        filas={filas}
        fuentes={d.fuenteEscalas}
        pie="Cálculo de la web con los microdatos de la encuesta. El porcentaje de cada columna es el umbral, sobre la renta mediana."
      />
      <ComoLeerlo>
        <p>
          La escala dice cuánto más necesita un hogar por cada persona que se añade. La de la OCDE
          modificada, que usan el INE y Eurostat, cuenta más a cada persona añadida que la raíz
          cuadrada, que usa la OCDE; «por persona» reparte la renta a partes iguales.
        </p>
        <p>
          La raíz cuadrada supone un gran ahorro por vivir juntos y sube la tasa de los hogares
          pequeños; el reparto por persona no supone ninguno y la baja. Según la OCDE, las personas
          mayores viven solas más a menudo.
        </p>
      </ComoLeerlo>
    </>
  );
}

/** Umbral, escala, edad y situaciones que suma cada uno de los dos indicadores. */
export function TablaMedidas() {
  const { eurostat, ocde } = datosEscalas().medidas;
  const { arope } = datosMitos().pobreza;
  const edadEurostat = /Y_GE(\d+)/.exec(arope.serie.title)?.[1];
  if (edadEurostat === undefined) throw new Error('Falta la edad del indicador de Eurostat');
  const filas: Fila[] = [
    {
      rasgo: 'Qué suma',
      eurostat: eurostat.situaciones.value,
      ocde: ocde.situaciones.value,
    },
    {
      rasgo: 'Umbral de renta, sobre la mediana',
      eurostat: puntosAPorcentaje(Number(eurostat.umbral.value), 0),
      ocde: puntosAPorcentaje(Number(ocde.umbral.value), 0),
    },
    {
      rasgo: 'Escala de equivalencia',
      eurostat: eurostat.escala.value,
      ocde: ocde.escala.value,
    },
    {
      rasgo: 'Edad',
      eurostat: `${edadEurostat} ${ocde.edad.unit}`,
      ocde: `${String(ocde.edad.value)} ${ocde.edad.unit}`,
    },
  ];
  return (
    <TablaConFuente
      titulo="En qué se diferencian los dos indicadores"
      columnas={[
        { clave: 'rasgo', titulo: 'Rasgo' },
        { clave: 'eurostat', titulo: 'Pobreza o exclusión social (AROPE, Eurostat)' },
        { clave: 'ocde', titulo: 'Pobreza de renta (OCDE)' },
      ]}
      filas={filas}
      fuentes={[
        eurostat.situaciones,
        eurostat.umbral,
        eurostat.escala,
        arope.dato,
        ocde.umbral,
        ocde.escala,
      ]}
    />
  );
}

export default TablaEscalas;
