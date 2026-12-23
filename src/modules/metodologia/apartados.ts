import type { EntradaIndice } from '../../components/anclas.ts';

/** Las dos partes de la página (fase UX9d): la primera es la de entrada. */
export const VALORES_NIVELES = ['basico', 'especialistas'] as const;
export type Nivel = (typeof VALORES_NIVELES)[number];

export const PESTANAS: readonly { readonly valor: Nivel; readonly etiqueta: string }[] = [
  { valor: 'basico', etiqueta: 'Lo básico' },
  { valor: 'especialistas', etiqueta: 'Para especialistas' },
];

/** Prefijo de los `id` de las pestañas y de sus paneles. */
export const PREFIJO_PESTANAS = 'met';

/** Apartado de la página: `id` de su `<section>`; el encabezado es `${id}-titulo`. */
export interface ApartadoMetodologia {
  readonly id: string;
  readonly nivel: Nivel;
  readonly titulo: string;
  readonly resumen: string;
}

/** Apartados de la página, en orden: el índice y las secciones comparten los identificadores. */
export const APARTADOS_INDICE: readonly ApartadoMetodologia[] = [
  {
    id: 'met-datos',
    nivel: 'basico',
    titulo: 'De dónde salen los datos',
    resumen: 'Fuentes, descarga, fecha y confianza.',
  },
  {
    id: 'met-neutralidad',
    nivel: 'basico',
    titulo: 'Neutralidad y verificación',
    resumen: 'La política y las pruebas que la comprueban.',
  },
  {
    id: 'met-limites',
    nivel: 'basico',
    titulo: 'Límites de la web',
    resumen: 'Los límites generales de los datos y los cálculos, en un solo sitio.',
  },
  {
    id: 'met-comprobaciones',
    nivel: 'especialistas',
    titulo: 'Cómo se comprueban',
    resumen: 'Validaciones, contrastes, discrepancias y casos de oro.',
  },
  {
    id: 'met-confianza',
    nivel: 'especialistas',
    titulo: 'Qué significa la confianza y la revisión actuarial',
    resumen: 'Niveles, estados y calendario de las rondas de revisión, con las pendientes.',
  },
  {
    id: 'met-modelos',
    nivel: 'especialistas',
    titulo: 'Los modelos de proyección',
    resumen: 'Qué responde cada uno, qué supone y qué límites tiene.',
  },
  {
    id: 'met-interpretaciones',
    nivel: 'especialistas',
    titulo: 'Las cajas «Interpretación»',
    resumen: 'Qué son, sus dos tipos, sus reglas y su grado de confianza.',
  },
  {
    id: 'met-reproducir',
    nivel: 'especialistas',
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

const entradaDe = (a: ApartadoMetodologia): EntradaIndice => ({
  destino: `${a.id}-titulo`,
  titulo: a.titulo,
  resumen: a.resumen,
});

/** Apartados de una parte. */
export const apartadosDe = (nivel: Nivel): readonly ApartadoMetodologia[] =>
  APARTADOS_INDICE.filter((a) => a.nivel === nivel);

/** Índice «En esta página» de cada parte: cada entrada lleva al encabezado de su apartado. */
export const INDICE_DE: Readonly<Record<Nivel, readonly EntradaIndice[]>> = {
  basico: apartadosDe('basico').map(entradaDe),
  especialistas: apartadosDe('especialistas').map(entradaDe),
};

/** Lo que no está en la parte elegida: los apartados de la otra. */
export const OTRAS_DE: Readonly<Record<Nivel, readonly EntradaIndice[]>> = {
  basico: INDICE_DE.especialistas,
  especialistas: INDICE_DE.basico,
};
