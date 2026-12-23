import type { EntradaIndice } from '../../components/anclas';
import type { OpcionPestana } from '../../components/Tabs';

/**
 * Apartados de la página: el mismo texto pinta el encabezado (`<h2>`) y su entrada en el índice
 * «En esta página». Sin cifras.
 */
export const APARTADOS = {
  comparar: {
    destino: 'comparar',
    titulo: 'Qué países se comparan y por qué no son directamente comparables',
  },
  gasto: { destino: 'gasto', titulo: 'Gasto en pensiones sobre el PIB según cada fuente' },
  perimetro: { destino: 'perimetro', titulo: 'Qué incluye cada medida del gasto' },
  brecha: {
    destino: 'cotizaciones-y-gasto',
    titulo: '¿Cuánto del gasto en pensiones contributivas pagan las cotizaciones en otros países?',
  },
  edad: { destino: 'edad', titulo: 'Edad de jubilación' },
  reposicion: { destino: 'reposicion', titulo: 'Tasa de reposición teórica' },
  estructura: { destino: 'estructura', titulo: 'Cómo se organizan los sistemas' },
  fichas: { destino: 'fichas', titulo: 'Fichas de Suecia, Italia, Estados Unidos y Canadá' },
  principios: {
    destino: 'principios',
    titulo: 'Cinco preguntas de diseño: Suecia, Estados Unidos y España',
  },
  ajuste: { destino: 'ajuste', titulo: 'Países con mecanismo de ajuste automático' },
  fondos: { destino: 'fondos', titulo: 'Fondos colchón' },
} as const satisfies Record<string, EntradaIndice>;

/** Partes de un apartado que entran en el índice: el mismo texto pinta su `<h3>` y su entrada. */
export const PARTES = {
  edadEspana: {
    destino: 'edad-espana',
    titulo: 'España: la edad de la OCDE y la de la normativa propia',
  },
  supuestos: { destino: 'reposicion-supuestos', titulo: 'Supuestos de la OCDE a la vista' },
  sensibilidad: {
    destino: 'reposicion-sensibilidad',
    titulo: 'Cuánto cambia la tasa bruta con el escenario alternativo',
  },
  reposicionEspana: {
    destino: 'reposicion-espana',
    titulo: 'España: la tasa teórica de la OCDE y los cocientes empíricos propios',
  },
} as const satisfies Record<string, EntradaIndice>;

export type IdPestana = 'gasto' | 'edad' | 'reposicion' | 'organizacion';

/** Prefijo de los `id` de las pestañas y de sus paneles. */
export const PREFIJO_PESTANAS = 'sistemas';

/**
 * Pestañas de la página (fase UX8e): una por tema, con el nombre de su primer apartado. El selector de
 * países es común a todas y va antes. La primera es la de entrada.
 */
export const PESTANAS: readonly OpcionPestana<IdPestana>[] = [
  { valor: 'gasto', etiqueta: 'Gasto en pensiones' },
  { valor: 'edad', etiqueta: APARTADOS.edad.titulo },
  { valor: 'reposicion', etiqueta: APARTADOS.reposicion.titulo },
  { valor: 'organizacion', etiqueta: APARTADOS.estructura.titulo },
];
export const VALORES_PESTANAS = ['gasto', 'edad', 'reposicion', 'organizacion'] as const;

/** Apartados (`<h2>`) de cada pestaña, en el orden de la página. */
export const APARTADOS_DE: Readonly<Record<IdPestana, readonly EntradaIndice[]>> = {
  gasto: [APARTADOS.gasto, APARTADOS.perimetro, APARTADOS.brecha],
  edad: [APARTADOS.edad],
  reposicion: [APARTADOS.reposicion],
  organizacion: [
    APARTADOS.estructura,
    APARTADOS.fichas,
    APARTADOS.principios,
    APARTADOS.ajuste,
    APARTADOS.fondos,
  ],
};

/** Índice de cada pestaña: sus apartados y, donde solo hay uno, también sus partes. */
export const INDICE_DE: Readonly<Record<IdPestana, readonly EntradaIndice[]>> = {
  gasto: APARTADOS_DE.gasto,
  edad: [...APARTADOS_DE.edad, PARTES.edadEspana],
  reposicion: [
    ...APARTADOS_DE.reposicion,
    PARTES.supuestos,
    PARTES.sensibilidad,
    PARTES.reposicionEspana,
  ],
  organizacion: APARTADOS_DE.organizacion,
};

/** Lo que no está en la pestaña elegida: el selector de países y los apartados de las demás. */
export const OTRAS_DE: Readonly<Record<IdPestana, readonly EntradaIndice[]>> = Object.fromEntries(
  VALORES_PESTANAS.map((elegida) => [
    elegida,
    [
      APARTADOS.comparar,
      ...VALORES_PESTANAS.filter((v) => v !== elegida).flatMap((v) => APARTADOS_DE[v]),
    ],
  ]),
) as unknown as Record<IdPestana, readonly EntradaIndice[]>;
