/**
 * De qué depende la tasa de pobreza de los mayores (fase MT2; carga diferida): las tasas por edad con tres
 * escalas de equivalencia, calculadas con los microdatos de la Encuesta de Condiciones de Vida, y el umbral,
 * la escala y la edad de las medidas de Eurostat y de la OCDE.
 */
import escalasJson from '../../../data/demografia/ine-ecv-pobreza-escalas.json';
import medidasJson from '../../../data/internacional/medidas-pobreza-mayores.json';
import { datoDeArchivo, extremos } from '../../engine/series-historicas';
import { cargarSerie, memorizar, validarArchivo } from '../historico/cargar';
import { grupoDe } from './datos-mayores';
import { ESCALAS_POBREZA, GRUPOS_ESCALAS, MEDIDAS_POBREZA, UMBRALES_ESCALAS } from './ids-datos';

export const datosEscalas = memorizar(() => {
  const escalas = validarArchivo(escalasJson);
  const medidas = validarArchivo(medidasJson);
  const tasas = GRUPOS_ESCALAS.map((grupo) => {
    const columnas = ESCALAS_POBREZA.flatMap((escala) =>
      UMBRALES_ESCALAS.map((umbral) => {
        const serie = cargarSerie(
          escalas,
          `riesgo-pobreza-${escala.id}-${String(umbral)}-${grupo}`,
        );
        return { escala, umbral, serie, valor: extremos(serie.puntos).ultimo.valor };
      }),
    );
    const [primera] = columnas;
    if (primera === undefined) throw new Error('Faltan las escalas');
    return { id: grupo, grupo: grupoDe(primera.serie), columnas };
  });
  const dato = (id: string) => datoDeArchivo(medidas, id);
  const { eurostat, ocde } = MEDIDAS_POBREZA;
  return {
    tasas,
    /** Tasa de un grupo con una escala y un umbral. */
    tasa: (
      grupo: (typeof GRUPOS_ESCALAS)[number],
      escala: (typeof ESCALAS_POBREZA)[number]['id'],
      umbral: (typeof UMBRALES_ESCALAS)[number],
    ): number => {
      const c = tasas
        .find((t) => t.id === grupo)
        ?.columnas.find((x) => x.escala.id === escala && x.umbral === umbral);
      if (c === undefined) throw new Error(`Falta la tasa de ${grupo}`);
      return c.valor;
    },
    fuenteEscalas: tasas.flatMap((t) => t.columnas.map((c) => c.serie.dato)).slice(0, 1),
    medidas: {
      eurostat: {
        situaciones: dato(eurostat.situaciones),
        umbral: dato(eurostat.umbral),
        escala: dato(eurostat.escala),
      },
      ocde: {
        situaciones: dato(ocde.situaciones),
        umbral: dato(ocde.umbral),
        escala: dato(ocde.escala),
        edad: dato(ocde.edad),
      },
    },
  };
});
