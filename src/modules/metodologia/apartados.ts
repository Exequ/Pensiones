import type { EntradaIndice } from '../../components/anclas.ts';

/** Apartado de la página: `id` de su `<section>`; el encabezado es `${id}-titulo`. */
export interface ApartadoMetodologia {
  readonly id: string;
  readonly titulo: string;
  readonly resumen: string;
}

/** Apartados de la página, en orden: el índice y las secciones comparten los identificadores. */
export const APARTADOS_INDICE: readonly ApartadoMetodologia[] = [
  {
    id: 'met-datos',
    titulo: 'De dónde salen los datos',
    resumen: 'Fuentes, descarga, fecha y confianza.',
  },
  {
    id: 'met-comprobaciones',
    titulo: 'Cómo se comprueban',
    resumen: 'Validaciones, contrastes, discrepancias y casos de oro.',
  },
  {
    id: 'met-confianza',
    titulo: 'Qué significa la confianza y la revisión actuarial',
    resumen: 'Niveles, estados y calendario de las rondas de revisión, con las pendientes.',
  },
  {
    id: 'met-lecturas',
    titulo: 'Lecturas del motor',
    resumen: 'Qué son, sus tres estados y su recuento.',
  },
  {
    id: 'met-modelos',
    titulo: 'Los modelos de proyección',
    resumen: 'Qué responde cada uno, qué supone y qué límites tiene.',
  },
  {
    id: 'met-interpretaciones',
    titulo: 'Las cajas «Interpretación»',
    resumen: 'Qué son, sus dos tipos, sus reglas y su grado de confianza.',
  },
  {
    id: 'met-neutralidad',
    titulo: 'Neutralidad y verificación',
    resumen: 'La política y las pruebas que la comprueban.',
  },
  {
    id: 'met-limites',
    titulo: 'Límites de la web',
    resumen: 'Los límites generales de los datos y los cálculos, en un solo sitio.',
  },
  {
    id: 'met-reproducir',
    titulo: 'Cómo reproducirlo',
    resumen: 'Repositorio, comandos y extracción de datos.',
  },
];

/** Título de un apartado: el mismo texto pinta su `<h2>` y su entrada en el índice. */
export function tituloApartado(id: string): string {
  const apartado = APARTADOS_INDICE.find((a) => a.id === id);
  if (!apartado) throw new Error(`Apartado desconocido: ${id}`);
  return apartado.titulo;
}

/** Entradas del índice «En esta página»: cada una lleva al encabezado de su apartado. */
export const INDICE: readonly EntradaIndice[] = APARTADOS_INDICE.map((a) => ({
  destino: `${a.id}-titulo`,
  titulo: a.titulo,
  resumen: a.resumen,
}));
