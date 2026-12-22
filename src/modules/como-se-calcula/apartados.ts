import type { EntradaIndice } from '../../components/anclas';
import type { OpcionPestana } from '../../components/Tabs';
import { DESTINO_MODALIDADES, ID_MODALIDADES, TITULO_MODALIDADES } from './anclas-modalidades';
import { ESQUEMAS, type Esquema, type IdSeccion } from './esquemas';
import { interpretacionesDe } from './interpretaciones-de';

export { DESTINO_MODALIDADES, ID_MODALIDADES, TITULO_MODALIDADES };

export const ID_TERMINOS = 'como-terminos';

/** Título del apartado de términos: el mismo texto pinta su `<h2>` y su entrada en el índice. */
export const TITULO_TERMINOS = 'Los términos de esta página';

/** Resumen de una frase del apartado de modalidades para el índice. */
export const RESUMEN_MODALIDADES =
  'Anticipada, demorada, activa, flexible y parcial: qué exige cada una, cómo se calcula y cuánto cambia la pensión al adelantar o retrasar la jubilación.';

/** `id` del encabezado de una lectura abierta de una sección, destino de los enlaces a ella. */
export const idLectura = (motor: string, lectura: string): string =>
  `como-${motor}-lectura-${lectura.replace(/\W+/g, '-').toLowerCase()}`;

/** `id` del encabezado de la tabla del efecto de adelantar o retrasar la jubilación. */
export const DESTINO_EFECTO_MESES = 'como-efecto-meses-titulo';

/** Títulos de las partes de cada prestación: el mismo texto pinta su `<h3>` y su entrada en el índice. */
export const PARTES = {
  quien: 'Quién la cobra',
  esquema: 'Cómo se calcula, paso a paso',
  parametros: 'Parámetros vigentes',
  graficos: 'La escala y los coeficientes, en gráficos',
  ejemplos: 'Ejemplos calculados con el motor',
  lecturas: 'Interpretaciones que influyen',
  'no-calcula': 'Qué queda fuera del cálculo',
} as const;

export type IdParte = keyof typeof PARTES;

/** Los gráficos son solo de la jubilación y las interpretaciones, de las prestaciones que las tienen. */
export const tieneParte = (e: Esquema, parte: IdParte): boolean =>
  parte === 'graficos'
    ? e.id === 'jubilacion'
    : parte === 'lecturas'
      ? interpretacionesDe(e.id).length > 0
      : true;

export const idParte = (e: Esquema, parte: IdParte): string => `como-${e.ancla}-${parte}`;

/** Prefijo de los `id` de las pestañas y de sus paneles. */
export const PREFIJO_PESTANAS = 'como';

/** Pestañas de la página: una por prestación. La primera es la de entrada. */
export const PESTANAS: readonly OpcionPestana<IdSeccion>[] = ESQUEMAS.map((e) => ({
  valor: e.id,
  etiqueta: e.titulo,
}));
export const VALORES_PESTANAS = ['jubilacion', 'incapacidad', 'viudedad', 'orfandad'] as const;

/** Índice de cada pestaña: las partes de su prestación y, en la jubilación, sus modalidades. */
export const INDICE_DE: Readonly<Record<IdSeccion, readonly EntradaIndice[]>> = Object.fromEntries(
  ESQUEMAS.map((e) => [
    e.id,
    [
      ...(Object.keys(PARTES) as IdParte[])
        .filter((p) => tieneParte(e, p))
        .map((p): EntradaIndice => ({ destino: idParte(e, p), titulo: PARTES[p] })),
      ...(e.id === 'jubilacion'
        ? [{ destino: DESTINO_MODALIDADES, titulo: TITULO_MODALIDADES }]
        : []),
    ],
  ]),
) as unknown as Record<IdSeccion, readonly EntradaIndice[]>;

/** Lo que no está en la pestaña elegida: los términos, comunes a todas, y las demás prestaciones. */
export const OTRAS_DE: Readonly<Record<IdSeccion, readonly EntradaIndice[]>> = Object.fromEntries(
  ESQUEMAS.map((elegida) => [
    elegida.id,
    [
      {
        destino: `${ID_TERMINOS}-titulo`,
        titulo: TITULO_TERMINOS,
        resumen: 'Qué significa cada palabra.',
      },
      ...ESQUEMAS.filter((e) => e.id !== elegida.id).flatMap((e): EntradaIndice[] => [
        { destino: `como-${e.ancla}-titulo`, titulo: e.titulo, resumen: e.resumen },
        ...(e.id === 'jubilacion'
          ? [
              {
                destino: DESTINO_MODALIDADES,
                titulo: TITULO_MODALIDADES,
                resumen: RESUMEN_MODALIDADES,
              },
            ]
          : []),
      ]),
    ],
  ]),
) as unknown as Record<IdSeccion, readonly EntradaIndice[]>;
