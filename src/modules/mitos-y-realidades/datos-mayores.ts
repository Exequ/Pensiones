/**
 * Datos de la afirmación «Las personas mayores son el grupo de edad más perjudicado» (fases MT1 y MT2):
 * renta mediana de los mayores frente a la del conjunto (Eurostat), riesgo de pobreza por grupos de edad
 * (INE) y por umbral (Eurostat), pensión media y
 * salario medio en términos reales (Banco de España e INE) y vivienda propia por edad (microdatos de la
 * Encuesta de Condiciones de Vida). Los cálculos están en `src/engine/`.
 */
import rentaJson from '../../../data/internacional/eurostat-renta-mediana-mayores.json';
import sensibilidadJson from '../../../data/internacional/eurostat-pobreza-sensibilidad.json';
import sinPadresJson from '../../../data/demografia/ine-ecv-vivienda-propia-sin-padres.json';
import eurostatTramosJson from '../../../data/internacional/eurostat-pobreza-tramos-mayores.json';
import gruposJson from '../../../data/demografia/ine-ecv-pobreza-grupos-edad.json';
import mediosJson from '../../../data/sistema/pension-y-salario-medios.json';
import viviendaJson from '../../../data/demografia/ine-ecv-vivienda-propia-edad.json';
import { enDocePagas, indiceReal, razonAPorcentaje } from '../../engine/mitos';
import { cociente, extremos, valorEn, type PuntoAnual } from '../../engine/series-historicas';
import { cargarSerie, memorizar, validarArchivo, type SerieCargada } from '../historico/cargar';
import {
  GRUPOS_POBREZA,
  GRUPOS_SENSIBILIDAD,
  GRUPOS_VIVIENDA,
  MEDIOS,
  RENTA_MEDIANA,
  TRAS_VIVIENDA,
  TRAMOS_MAYORES,
  UMBRAL_HABITUAL,
  UMBRALES_POBREZA,
} from './ids-datos';

const exigir = (puntos: readonly PuntoAnual[], anio: number): number => {
  const v = valorEn(puntos, anio);
  if (v === undefined) throw new Error(`Falta el dato de ${String(anio)}`);
  return v;
};

/** «de 30 a 44 años», «65 y más años»: el grupo de edad, tal como consta en el título de la serie. */
export function grupoDe({ serie }: SerieCargada): string {
  const m = /, ([^,]+), España$/.exec(serie.title);
  if (!m?.[1]) throw new Error(`Sin grupo de edad en el título de «${serie.id}»`);
  return m[1];
}

/** Rótulo breve del grupo, que cabe en el eje de un móvil: «0–15», «30–44», «65+». */
export function rotuloDeGrupo(grupo: string): string {
  const [a, b] = (grupo.match(/\d+/g) ?? []).map(Number);
  if (a === undefined) throw new Error(`Grupo de edad sin edades: «${grupo}»`);
  if (b !== undefined) return [a, b].join('–');
  return grupo.startsWith('menores') ? [0, a - 1].join('–') : `${String(a)}+`;
}

export const datosMayores = memorizar(() => {
  const grupos = validarArchivo(gruposJson);
  const tramos = validarArchivo(eurostatTramosJson);
  const medios = validarArchivo(mediosJson);
  const vivienda = validarArchivo(viviendaJson);
  const renta = validarArchivo(rentaJson);
  const sensibilidad = validarArchivo(sensibilidadJson);
  const sinPadres = validarArchivo(sinPadresJson);

  // Renta mediana de los mayores en porcentaje de la de todas las edades.
  const medianaTotal = cargarSerie(renta, RENTA_MEDIANA.todas);
  const medianaMayores = cargarSerie(renta, RENTA_MEDIANA.mayores);
  const medianaMasMayores = cargarSerie(renta, RENTA_MEDIANA.masMayores);
  const relativa = (s: SerieCargada) => razonAPorcentaje(cociente(s.puntos, medianaTotal.puntos));
  const ruptura = medianaTotal.serie.points.find((x) => /^Ruptura/.test(x.notes ?? ''));
  if (ruptura === undefined) throw new Error('Falta la ruptura de la serie de renta mediana');

  /** Tasas de Eurostat del último año: los cuatro grupos, con cada umbral y tras los gastos de vivienda. */
  const tasaPorGrupo = (prefijo: string) => {
    const serie = (grupo: string) => cargarSerie(sensibilidad, `${prefijo}-${grupo}-es`);
    const { mayores: g, masMayores, todas, menores } = GRUPOS_SENSIBILIDAD;
    return {
      mayores: serie(g),
      // Eurostat no da este tramo tras los gastos de vivienda.
      masMayores: prefijo === TRAS_VIVIENDA ? undefined : serie(masMayores),
      todas: serie(todas),
      menores: serie(menores),
    };
  };

  const pobreza = GRUPOS_POBREZA.map((id) => {
    const sinAlquiler = cargarSerie(grupos, `riesgo-pobreza-${id}-sin-alquiler`);
    const grupo = grupoDe(sinAlquiler);
    return {
      grupo,
      rotulo: rotuloDeGrupo(grupo),
      sinAlquiler,
      conAlquiler: cargarSerie(grupos, `riesgo-pobreza-${id}-con-alquiler`),
    };
  });
  const mayores = pobreza.at(-1);
  if (mayores === undefined) throw new Error('Faltan los grupos');
  const { primero, ultimo } = extremos(mayores.sinAlquiler.puntos);
  const enElUltimo = pobreza.map((g) => exigir(g.sinAlquiler.puntos, ultimo.anio));
  /** Años en los que la tasa de los mayores es la más baja de los cinco grupos. */
  const aniosMasBaja = mayores.sinAlquiler.puntos.filter((p) =>
    pobreza.every((g) => g === mayores || exigir(g.sinAlquiler.puntos, p.anio) > p.valor),
  );
  const masAlta = pobreza.reduce((m, g) =>
    exigir(g.sinAlquiler.puntos, ultimo.anio) > exigir(m.sinAlquiler.puntos, ultimo.anio) ? g : m,
  );

  const pension = cargarSerie(medios, MEDIOS.pension);
  const altas = cargarSerie(medios, MEDIOS.altas);
  const bajas = cargarSerie(medios, MEDIOS.bajas);
  const salario = cargarSerie(medios, MEDIOS.salario);
  const ipc = cargarSerie(medios, MEDIOS.ipc);
  const anioBase = extremos(pension.puntos).primero.anio;

  const porEdad = GRUPOS_VIVIENDA.map((id) => {
    const propia = cargarSerie(vivienda, `vivienda-propia-${id}`);
    const grupo = grupoDe(propia);
    return {
      grupo,
      rotulo: rotuloDeGrupo(grupo),
      propia,
      conPadres: cargarSerie(vivienda, `conviven-con-padres-${id}`),
      /** La misma tasa sin contar a quienes viven con sus padres. */
      sinPadres: cargarSerie(sinPadres, `vivienda-propia-sin-padres-${id}`),
    };
  });
  const jovenes = porEdad[0];
  const adultos = porEdad[1];
  const mayoresVivienda = porEdad.at(-1);
  if (jovenes === undefined || adultos === undefined || mayoresVivienda === undefined)
    throw new Error('Faltan los grupos de edad de la vivienda');
  const encuestas = extremos(mayoresVivienda.propia.puntos);

  return {
    renta: {
      total: medianaTotal,
      mayores: medianaMayores,
      grupo: grupoDe(medianaMayores),
      grupoMasMayores: grupoDe(medianaMasMayores),
      masMayores: medianaMasMayores,
      relativaMayores: relativa(medianaMayores),
      relativaMasMayores: relativa(medianaMasMayores),
      anioRuptura: Number(ruptura.period),
    },
    sensibilidad: {
      porUmbral: UMBRALES_POBREZA.map((umbral) => ({
        umbral,
        tasas: tasaPorGrupo(`riesgo-pobreza-${String(umbral)}`),
      })),
      habitual: tasaPorGrupo(`riesgo-pobreza-${String(UMBRAL_HABITUAL)}`),
      trasVivienda: tasaPorGrupo(TRAS_VIVIENDA),
    },
    pobreza: {
      grupos: pobreza,
      anios: [primero.anio, ultimo.anio] as const,
      mayores,
      masAlta: { ...masAlta, valor: exigir(masAlta.sinAlquiler.puntos, ultimo.anio) },
      enElUltimo,
      aniosMasBaja: aniosMasBaja.map((p) => p.anio),
      total: cargarSerie(grupos, 'riesgo-pobreza-total-sin-alquiler'),
      totalConAlquiler: cargarSerie(grupos, 'riesgo-pobreza-total-con-alquiler'),
      /** Eurostat: los dos tramos de los mayores y todas las edades. */
      tramos: TRAMOS_MAYORES.map((id) => {
        const s = cargarSerie(tramos, `riesgo-pobreza-${id}-es`);
        return { grupo: grupoDe(s), ...extremos(s.puntos).ultimo, dato: s.dato };
      }),
      totalEurostat: cargarSerie(tramos, 'riesgo-pobreza-total-es'),
    },
    reales: {
      anioBase,
      /** Pensión media del último año repartida en doce meses, como el salario. */
      pensionEnDocePagas: enDocePagas(extremos(pension.puntos).ultimo.valor),
      pension,
      altas,
      bajas,
      salario,
      ipc,
      indicePension: indiceReal(pension.puntos, ipc.puntos, anioBase),
      indiceSalario: indiceReal(salario.puntos, ipc.puntos, anioBase),
    },
    vivienda: {
      grupos: porEdad,
      anios: [encuestas.primero.anio, encuestas.ultimo.anio] as const,
      jovenes,
      adultos,
      mayores: mayoresVivienda,
    },
  };
});
