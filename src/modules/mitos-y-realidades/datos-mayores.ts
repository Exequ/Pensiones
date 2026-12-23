/**
 * Datos de la afirmación «Las personas mayores son el grupo de edad más perjudicado» (fase MT1):
 * riesgo de pobreza por grupos de edad (INE y, para los mayores por tramos, Eurostat), pensión media y
 * salario medio en términos reales (Banco de España e INE) y vivienda propia por edad (microdatos de la
 * Encuesta de Condiciones de Vida). Los cálculos están en `src/engine/`.
 */
import eurostatTramosJson from '../../../data/internacional/eurostat-pobreza-tramos-mayores.json';
import gruposJson from '../../../data/demografia/ine-ecv-pobreza-grupos-edad.json';
import mediosJson from '../../../data/sistema/pension-y-salario-medios.json';
import viviendaJson from '../../../data/demografia/ine-ecv-vivienda-propia-edad.json';
import { indiceReal } from '../../engine/mitos';
import { extremos, valorEn, type PuntoAnual } from '../../engine/series-historicas';
import { cargarSerie, memorizar, validarArchivo, type SerieCargada } from '../historico/cargar';
import { GRUPOS_POBREZA, GRUPOS_VIVIENDA, MEDIOS, TRAMOS_MAYORES } from './ids-datos';

const exigir = (puntos: readonly PuntoAnual[], anio: number): number => {
  const v = valorEn(puntos, anio);
  if (v === undefined) throw new Error(`Falta el dato de ${String(anio)}`);
  return v;
};

/** «de 30 a 44 años», «65 y más años»: el grupo de edad, tal como consta en el título de la serie. */
function grupoDe({ serie }: SerieCargada): string {
  const m = /, ([^,]+), España$/.exec(serie.title);
  if (!m?.[1]) throw new Error(`Sin grupo de edad en el título de «${serie.id}»`);
  return m[1];
}

/** Rótulo breve del grupo, que cabe en el eje de un móvil: «0–15», «30–44», «65+». */
function rotuloDeGrupo(grupo: string): string {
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
    };
  });
  const jovenes = porEdad[0];
  const adultos = porEdad[1];
  const mayoresVivienda = porEdad.at(-1);
  if (jovenes === undefined || adultos === undefined || mayoresVivienda === undefined)
    throw new Error('Faltan los grupos de edad de la vivienda');
  const encuestas = extremos(mayoresVivienda.propia.puntos);

  return {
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
