/**
 * Restos de trabajo interno en el texto de la web (fase AU1, auditoría de toda la web): nombres de
 * columnas y de ficheros, estados de una tarea («(disponible)», «pendiente de datos»), la notación del
 * código («g e IPC») y descuidos de composición (un espacio antes de una coma o de un punto).
 *
 * ESTE FICHERO ES EDITABLE: para añadir un patrón, añade una entrada a `PATRONES_TEXTO_INTERNO` y una
 * frase de muestra en `scripts/texto-interno.test.ts`. Lo aplica a cada ruta `src/app/voz-rutas.test.tsx`,
 * salvo a «Metodología», que describe el código y los datos, y al laboratorio de diseño.
 */
export interface PatronTextoInterno {
  readonly nombre: string;
  readonly patron: RegExp;
}

export const PATRONES_TEXTO_INTERNO: readonly PatronTextoInterno[] = [
  { nombre: 'nombre de columna o de fichero', patron: /\b[a-záéíóúñ\d]+_[a-záéíóúñ\d_]+\b/i },
  { nombre: 'nombre de fichero de datos', patron: /\b[\w-]+\.(?:csv|xlsx?|txt|xml|py)\b/i },
  { nombre: 'script', patron: /\bscripts?\b/i },
  {
    nombre: '«fichero de origen», «otro fichero»',
    patron: /\bficheros? de origen\b|\botro fichero\b/i,
  },
  { nombre: 'véase notes', patron: /\bnotes\b/i },
  {
    nombre: 'estado de una tarea',
    patron: /\((?:disponible|pendiente)\)|\bpendientes? de datos\b/i,
  },
  { nombre: 'primera versión', patron: /\bprimera versión\b/i },
  { nombre: 'notación del código («g e IPC», «g = »)', patron: /\bg e IPC\b|\(g\)|\bg = /u },
  { nombre: 'edad abreviada («38a6m»)', patron: /\b\d{2}a\d{1,2}m\b/ },
];

/** Un espacio antes de una coma o de un punto: queda al partir una frase con llaves en el código. */
export const ESPACIO_ANTES_DE_PUNTUACION = /[\p{L}\d)»%€]\s+[,.;:](?=\s|$)/u;

export interface HallazgoTextoInterno {
  readonly nombre: string;
  readonly contexto: string;
}

const contexto = (texto: string, indice: number): string =>
  texto.slice(Math.max(0, indice - 50), indice + 50).replace(/\s+/g, ' ');

export function textoInternoEn(texto: string): HallazgoTextoInterno[] {
  return PATRONES_TEXTO_INTERNO.flatMap(({ nombre, patron }) => {
    const m = patron.exec(texto);
    return m === null ? [] : [{ nombre, contexto: contexto(texto, m.index) }];
  });
}

/** Párrafos, elementos de lista, pies y celdas con un espacio antes de la puntuación. */
export function puntuacionSueltaEn(bloques: readonly string[]): string[] {
  return bloques.flatMap((b) => {
    const m = ESPACIO_ANTES_DE_PUNTUACION.exec(b);
    return m === null ? [] : [contexto(b, m.index)];
  });
}
