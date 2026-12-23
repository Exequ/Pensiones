import type { EntradaIndice } from '../../components/anclas.ts';
import { ANCLA_FINANCIERO } from './ids-financiero.ts';
import { MODELO } from './ids-datos.ts';

/**
 * Apartados de la página: el mismo texto pinta el encabezado (`<h2>`) y su entrada en el índice
 * «En esta página». Menos el primero, común a todas, cada uno es una pestaña con el mismo nombre (fase
 * UX8d): lo que el lector busca, no el modelo que lo calcula. Los `id` no cambian: los usan los enlaces.
 */
export const APARTADOS = {
  queEs: { destino: 'proy-que-es', titulo: 'Qué es una proyección de esta página' },
  demografia: { destino: 'proy-demografia', titulo: 'Población de mayores' },
  pensiones: { destino: 'proy-pensiones', titulo: 'Pensiones' },
  cotizantes: { destino: 'proy-cotizantes', titulo: 'Cotizantes' },
  financiero: { destino: ANCLA_FINANCIERO, titulo: 'Gasto y saldos' },
} as const satisfies Record<string, EntradaIndice>;

/** Partes de cada apartado: el mismo texto pinta su `<h3>` y su entrada en el índice de la pestaña. */
export const PARTES = {
  diferencias: {
    destino: 'proy-diferencias',
    titulo: 'Diferencias entre el modelo y el INE, por año',
  },
  backtest: {
    destino: 'proy-backtest',
    titulo: 'Prueba hacia atrás: el modelo frente a lo observado',
  },
  escenarios: { destino: 'proy-escenarios', titulo: 'Escenarios demográficos' },
  reparto: { destino: 'proy-reparto', titulo: 'Reparto por grupo de edad y sexo' },
  pensionesAgeing: {
    destino: 'proy-pensiones-ageing',
    titulo: 'Contraste con el Ageing Report de la Comisión Europea',
  },
  relacion: { destino: 'proy-relacion', titulo: 'Afiliados por pensión' },
  cotizantesAgeing: {
    destino: 'proy-cotizantes-ageing',
    titulo: 'Contraste con el Ageing Report de la Comisión Europea',
  },
} as const satisfies Record<string, EntradaIndice>;

/** Partes de «Gasto y saldos», en el orden de la página: la reserva del bloque diferido las pinta todas. */
export const PARTES_FINANCIERO = {
  escenarios: { destino: 'proy-fin-escenarios', titulo: 'Escenarios de sensibilidad' },
  sensibilidades: {
    destino: 'proy-fin-sensibilidades',
    titulo: 'Sensibilidades: una palanca cada vez',
  },
  gasto: { destino: 'proy-fin-gasto', titulo: 'Gasto en pensiones contributivas' },
  pension: { destino: 'proy-fin-pension', titulo: 'Pensión media' },
  calibracion: {
    destino: 'proy-fin-calibracion',
    titulo: 'Del número de pensiones al gasto: el factor de calibración',
  },
  ingresos: { destino: 'proy-fin-ingresos', titulo: 'Cotizaciones, MEI y gasto en pensiones' },
  saldos: { destino: 'proy-fin-saldos', titulo: 'Saldo contributivo y otras medidas' },
  fondo: { destino: 'proy-fin-fondo', titulo: 'Fondo de Reserva' },
  ageing: {
    destino: 'proy-fin-ageing',
    titulo: 'Contraste con el Ageing Report de la Comisión Europea',
  },
} as const satisfies Record<string, EntradaIndice>;

export type IdPestana = 'poblacion' | 'pensiones' | 'cotizantes' | 'gasto';

/** Prefijo de los `id` de las pestañas y de sus paneles. */
export const PREFIJO_PESTANAS = 'proy';

/** Pestañas, como van en la dirección (`?pestana=…`). La primera es la de entrada. */
export const VALORES_PESTANAS = ['poblacion', 'pensiones', 'cotizantes', 'gasto'] as const;

/** Apartado de cada pestaña, con el resumen que lleva cuando se ofrece desde otra. */
export const APARTADO_DE: Readonly<Record<IdPestana, EntradaIndice>> = {
  poblacion: {
    ...APARTADOS.demografia,
    resumen: 'Personas mayores y su relación con las que están en edad de trabajar.',
  },
  pensiones: {
    ...APARTADOS.pensiones,
    resumen: 'Pensiones contributivas en vigor, por clase, edad y sexo.',
  },
  cotizantes: {
    ...APARTADOS.cotizantes,
    resumen: 'Afiliados, cotizantes, bases de cotización y afiliados por pensión.',
  },
  gasto: {
    ...APARTADOS.financiero,
    resumen: 'Gasto, pensión media, cotizaciones, saldos y Fondo de Reserva.',
  },
};

export const PESTANAS: readonly { readonly valor: IdPestana; readonly etiqueta: string }[] =
  VALORES_PESTANAS.map((valor) => ({
    valor,
    etiqueta: APARTADO_DE[valor].titulo,
  }));

/**
 * Índice de cada pestaña. Las tres primeras empiezan por su propio encabezado, porque sus gráficos
 * principales van justo debajo; «Gasto y saldos» empieza por su primera parte.
 */
export const INDICE_DE: Readonly<Record<IdPestana, readonly EntradaIndice[]>> = {
  poblacion: [APARTADOS.demografia, PARTES.diferencias, PARTES.backtest, PARTES.escenarios],
  pensiones: [APARTADOS.pensiones, PARTES.reparto, PARTES.pensionesAgeing],
  cotizantes: [APARTADOS.cotizantes, PARTES.relacion, PARTES.cotizantesAgeing],
  gasto: Object.values(PARTES_FINANCIERO),
};

/** Lo que no está en la pestaña elegida: la introducción, común a todas, y las demás pestañas. */
const otrasDe = (elegida: IdPestana): readonly EntradaIndice[] => [
  { ...APARTADOS.queEs, resumen: 'Qué supone un modelo y con qué escenario se ha calculado.' },
  ...VALORES_PESTANAS.filter((v) => v !== elegida).map((v) => APARTADO_DE[v]),
];
export const OTRAS_DE: Readonly<Record<IdPestana, readonly EntradaIndice[]>> = {
  poblacion: otrasDe('poblacion'),
  pensiones: otrasDe('pensiones'),
  cotizantes: otrasDe('cotizantes'),
  gasto: otrasDe('gasto'),
};

/** Modelo que calcula las cifras de cada pestaña: su nombre corto y su nombre en palabras. */
export const MODELO_DE: Readonly<
  Record<IdPestana, { readonly corto: string; readonly nombre: string }>
> = {
  poblacion: { corto: MODELO.m1, nombre: 'modelo demográfico' },
  pensiones: { corto: MODELO.m3, nombre: 'modelo de pensiones en vigor' },
  cotizantes: { corto: MODELO.m2, nombre: 'modelo de cotizantes y bases' },
  gasto: { corto: MODELO.m4, nombre: 'modelo del sistema financiero' },
};

/** Nombre del modelo de una pestaña, con el corto entre paréntesis. */
export const nombreModelo = (p: IdPestana): string =>
  `${MODELO_DE[p].nombre} (${MODELO_DE[p].corto})`;

/** `id` del desplegable que explica el modelo de una pestaña, destino del enlace que lleva su nombre. */
export const idComoFunciona = (p: IdPestana): string => `proy-funciona-${p}`;

/** Encabezado del bloque que enlaza con el sistema financiero desde «Hucha» y «Financiación y déficit». */
export function apartadoEnlaceFinanciero(origen: 'hucha' | 'financiacion'): EntradaIndice {
  return {
    destino: `enlace-financiero-${origen}`,
    titulo: 'Lo que calcula un modelo con estos mismos conceptos',
  };
}
