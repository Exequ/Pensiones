/**
 * Frases «meta» (fase RL, `docs/GUIA_DE_VOZ.md`): frases con las que la web declara su propia postura
 * en lugar de informar de un dato. Ejemplos de lo que ya no se escribe: «esta web no la adopta ni la
 * discute», «no se elige ninguno como el correcto», «sin veredicto», «no valora…», «sin elegir una».
 *
 * La regla de redacción (CLAUDE.md, regla c): la neutralidad se consigue con el contenido —definiciones
 * lado a lado, «Según X, …» para las lecturas de terceros, avisos de perímetro, ruptura de serie,
 * hipótesis—, no declarándola.
 *
 * ESTE FICHERO ES EDITABLE: para añadir un patrón, añade una entrada a `PATRONES_FRASES_META` (sobre
 * texto normalizado: minúsculas, sin tildes y espacios colapsados, como `normalizarVoz`) y una
 * muestra a `scripts/frases-meta.test.ts`. Para una excepción justificada, añade una entrada a
 * `EXCEPCIONES_FRASES_META` con el fragmento exacto (normalizado) y el motivo; una excepción que ya
 * no se usa hace fallar la prueba y se retira. No se añaden excepciones para frases de postura.
 *
 * Lo que sigue permitido (y no lo marca ningún patrón): la atribución «Según X, …», los avisos que
 * evitan una mala lectura de un dato concreto («no consta…», «no equivale a…», «no son datos
 * observados», «la tabla no dice cuánto…») y la etiqueta «Pendiente de revisión».
 */
import { normalizarVoz } from './voz.ts';

export interface PatronFraseMeta {
  /** Nombre corto del patrón, tal como aparece en los fallos. */
  readonly nombre: string;
  /** Patrón sobre el texto normalizado. */
  readonly patron: RegExp;
}

const SUJETO_WEB = '(?:esta|la) (?:web|pagina|tarjeta|tabla|seccion|ficha|pestana|grafica)';
const VERBO_POSTURA =
  '(?:adopta|adoptan|discute|discuten|elige|eligen|escoge|escogen|valora|valoran|opina|opinan|concluye|recomienda|se pronuncia|defiende|juzga|dicta|corrige|concilia|supone|afirma)';

export const PATRONES_FRASES_META: readonly PatronFraseMeta[] = [
  {
    nombre: '«la web / esta página / esta tarjeta / la tabla no adopta, discute, elige, valora…»',
    patron: new RegExp(`\\b${SUJETO_WEB} (?:no|tampoco) (?:la |lo |las |los )?${VERBO_POSTURA}\\b`),
  },
  {
    nombre: '«el gráfico / el cuadro / el catálogo / el simulador no valora, elige, recomienda…»',
    patron:
      /\b(?:el|un) (?:grafico|cuadro|catalogo|simulador) (?:no|tampoco) (?:los |las |lo |la )?(?:valora|valoran|elige|eligen|recomienda|recomiendan|opina|adopta|discute|juzga|emite|toma)\b/,
  },
  {
    nombre: '«no valora / ni valora / tampoco valora» (sin sujeto)',
    patron: /\b(?:no|ni|tampoco) valora(?:n)?\b/,
  },
  {
    nombre: '«no se adopta / discute / valora / opina / pronuncia / toma partido…»',
    patron:
      /\bno se (?:la |lo |las |los )?(?:adopta|adoptan|discute|discuten|valora|valoran|opina|pronuncia|juzga|toma partido|dicta)\b/,
  },
  {
    nombre: '«no se elige / escoge ninguno/a…» y «ni la adopta ni la discute»',
    patron:
      /\bno se (?:elige|eligen|escoge|escogen) (?:ninguno|ninguna|ninguno de|ninguna de|como)\b|\bni la adopta\b|\bni la discute\b/,
  },
  {
    nombre:
      '«sin elegir / escoger / adoptar / valorar / juzgar / opinar / recomendar / tomar partido…»',
    patron:
      /\bsin (?:elegir|escoger|adoptar|valorar|juzgar|opinar|recomendar)(?:l[aoe]s?)?\b|\bsin (?:tomar partido|dictar veredicto|concluir nada)\b/,
  },
  {
    nombre: '«sin veredicto» y «no emite veredicto»',
    patron: /\bsin veredictos?\b|\bno emite(?:n)? veredictos?\b/,
  },
  {
    nombre: '«ninguno/a como el/la correcto/a, buena…» y «como la buena»',
    patron:
      /\bninguno? como (?:el |la )?(?:correct[oa]|buen[oa])\b|\bninguna como (?:el |la )?(?:correct[oa]|buen[oa])\b|\bcomo (?:el|la) (?:correct[oa]|buen[oa])\b/,
  },
  {
    nombre: '«tomar partido» / «sin tomar partido» / «por ninguna postura»',
    patron: /\btom(?:a|ar|an|ando) partido\b|\bpor ninguna postura\b/,
  },
  {
    nombre: '«es la lectura de los autores / de ese organismo» (atribución repetida)',
    patron:
      /\b(?:es|son) (?:solo |unicamente )?la[s]? lectura[s]? de (?:los autores|ese organismo|los organismos|sus autores|la fuente)\b/,
  },
  {
    nombre: '«no es una recomendación / un consejo»',
    patron:
      /\bno (?:es|constituye|son) (?:una |un )?(?:recomendacion(?:es)?|consejo|asesoramiento)\b|\bni recomienda ninguna\b|\bno recomienda ninguna\b|\bsin recomendar ninguna\b/,
  },
  {
    nombre: '«ninguna opción se presenta como la correcta»',
    patron: /\bse presenta como (?:el|la) (?:correct[oa]|buen[oa])\b/,
  },
  {
    nombre: '«no opinamos / no valoramos / no elegimos…» (primera persona)',
    patron:
      /\bno (?:opinamos|valoramos|recomendamos|elegimos|adoptamos|discutimos|concluimos|tomamos partido)\b/,
  },
  {
    nombre: '«atribuido a ellos» (atribución que ya está en la frase)',
    patron: /\batribuid[oa]s? a (?:ellos|ellas)\b/,
  },
  {
    nombre: '«no defiende sus resultados»',
    patron: /\bno defiende(?:n)? (?:sus|los|ningun)\b/,
  },
  {
    nombre: '«sin atribuir causa» / «no atribuye la diferencia a ninguna causa»',
    patron:
      /\bsin atribuir (?:una |ninguna )?causa\b|\bno (?:les |la |lo |los |las )?atribuye\b.{0,40}\b(?:ninguna|una) causa\b/,
  },
  {
    nombre: '«esta web no ha comprobado / verificado…» (fase RT)',
    patron: /\b(?:esta|la) (?:web|pagina|tarjeta) no ha (?:comprobado|verificado)\b/,
  },
];

export interface ExcepcionFraseMeta {
  /** Fragmento normalizado (minúsculas, sin tildes) que queda exento. */
  readonly fragmento: string;
  /** Por qué no es una frase de postura de la web. */
  readonly motivo: string;
}

/**
 * Excepciones justificadas. Vacía a propósito: tras la fase RL ninguna frase del texto visible declara
 * la postura de la web. Si una cita literal de una fuente (por ejemplo, el título de una norma) usara
 * una de estas expresiones, se añade aquí con su motivo.
 */
export const EXCEPCIONES_FRASES_META: readonly ExcepcionFraseMeta[] = [];

export interface HallazgoFraseMeta {
  readonly nombre: string;
  /** Fragmento normalizado alrededor de la coincidencia. */
  readonly contexto: string;
  /** Fragmento exacto que coincide. */
  readonly coincidencia: string;
}

/** Frases «meta» que aparecen en un texto (todas las coincidencias, menos las excepciones). */
export function frasesMetaEn(
  texto: string,
  excepciones: readonly ExcepcionFraseMeta[] = EXCEPCIONES_FRASES_META,
  contextoCaracteres = 60,
): HallazgoFraseMeta[] {
  const limpio = normalizarVoz(texto);
  const hallazgos: HallazgoFraseMeta[] = [];
  for (const { nombre, patron } of PATRONES_FRASES_META) {
    const global = new RegExp(patron.source, 'g');
    for (const m of limpio.matchAll(global)) {
      const contexto = limpio.slice(
        Math.max(0, m.index - contextoCaracteres),
        m.index + m[0].length + contextoCaracteres,
      );
      if (excepciones.some((e) => contexto.includes(e.fragmento))) continue;
      hallazgos.push({ nombre, contexto, coincidencia: m[0] });
    }
  }
  return hallazgos;
}
