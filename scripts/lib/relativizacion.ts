/**
 * Relativización vacía (fase RV, `docs/GUIA_DE_VOZ.md`, «Voz directa»): frases que niegan o
 * relativizan sin aportar información al lector («con los datos de la web no se puede comparar…»,
 * «no se puede concluir…», «no hay cifras oficiales…», «esta web no ha comprobado…», «la tarjeta no
 * contiene ninguna cifra…») y avisos de confianza genérica en cabeceras («Confianza baja: …»).
 *
 * La regla (CLAUDE.md, regla c, y regla de redacción de la fase RV): la web afirma lo que muestran sus
 * datos y sus cálculos, con frases directas. Las limitaciones se explican una vez, en «Metodología» y
 * en los desplegables de cada sección; en el texto visible solo aparecen si cambian la conclusión, en
 * una línea, y con lo que sí se sabe, no con una negación genérica.
 *
 * Dónde se aplica (lo comprueban `src/app/voz-rutas.test.tsx` y `scripts/frases-meta.test.ts`):
 *   - En el texto visible (fuera de los desplegables) de todas las páginas, salvo «Metodología».
 *   - En todo «Mitos y realidades», plegado incluido (código del módulo y catálogo de afirmaciones).
 * Dónde se permite: la página «Metodología» y el contenido plegado (desplegables) de las demás.
 *
 * ESTE FICHERO ES EDITABLE: para añadir un patrón, añade una entrada a `PATRONES_RELATIVIZACION`
 * (sobre texto normalizado con `normalizarVoz`: minúsculas, sin tildes, espacios colapsados) y una
 * frase de muestra a `FRASES_RELATIVIZACION` en `scripts/frases-meta.test.ts`.
 *
 * Lo que sigue permitido (y no lo marca ningún patrón): la atribución «Según X, …», los avisos cortos
 * que evitan una mala lectura de un dato concreto (ruptura de serie, perímetros distintos, «no son
 * datos observados», «no equivale a…»), la etiqueta «Pendiente de revisión» y la confianza de una
 * lectura de la norma («confianza media.»), que es otro concepto.
 */
import type { HallazgoFraseMeta, PatronFraseMeta } from './frases-meta.ts';
import { normalizarVoz } from './voz.ts';

const VERBO_CONCLUIR =
  '(?:concluir|comparar|calcular|estimar|saber|decir|afirmar|determinar|descomponer|reconciliar|conciliar|precisar|publicar|contrastar)';

/** Complemento de «con los datos …» que remite a lo que tiene la web (o «con estos datos» a secas). */
const DATOS_PROPIOS =
  '(?:de (?:esta|la) web|consultados|disponibles|de este proyecto|del proyecto)?';

export const PATRONES_RELATIVIZACION: readonly PatronFraseMeta[] = [
  {
    nombre: '«no se puede concluir / comparar / calcular / saber…»',
    patron: new RegExp(
      `\\bno se (?:lo |la |los |las )?(?:puede|pueden|podria|podrian) ${VERBO_CONCLUIR}\\b`,
    ),
  },
  {
    nombre: '«qué no se puede concluir» (encabezado)',
    patron: /\bque no se puede\b/,
  },
  {
    nombre: '«(los datos) no permiten concluir / comparar / decir…»',
    patron: new RegExp(`\\bno (?:lo |la |los |las )?permiten? ${VERBO_CONCLUIR}\\b`),
  },
  {
    nombre: '«con los datos de la web / consultados / disponibles» en una negación',
    patron: new RegExp(
      `\\bcon (?:los|estos) datos ${DATOS_PROPIOS}\\b(?=,? (?:no|ni)\\b)|\\b(?:no|ni) [^.;:]{0,80}\\bcon (?:los|estos) datos ${DATOS_PROPIOS}\\b`,
    ),
  },
  {
    nombre: '«no hay cifras / datos / estadísticas oficiales»',
    patron: /\bno (?:hay|existen|se publican) (?:cifras|datos|estadisticas|series) oficiales\b/,
  },
  {
    nombre: '«no es una fuente oficial» / «no son datos oficiales»',
    patron:
      /\bno (?:es|son) (?:una |un )?(?:fuente|fuentes|dato|datos|cifra|cifras|estadistica|estadisticas) oficial(?:es)?\b/,
  },
  {
    nombre: '«esta web / la página / la tarjeta no ha, no tiene, no contiene, no calcula…»',
    patron:
      /\b(?:esta|la) (?:web|pagina|tarjeta) no (?:ha|han|tiene|contiene|dispone|puede|permite|calcula|incluye|cuenta con)\b/,
  },
  {
    nombre: '«no contiene ninguna cifra»',
    patron: /\bno (?:contiene|contienen|incluye|incluyen|muestra|muestran) ninguna cifra\b/,
  },
  {
    nombre: '«no está / no hay en los datos (de la web)»',
    patron:
      /\bno (?:esta|estan|figura|figuran) en los datos\b|\bno hay en los datos\b|\bno (?:esta|estan) incorporad[oa]s? a los datos\b/,
  },
  {
    nombre: '«aviso de confianza» («Confianza baja: …»)',
    patron: /\bconfianza (?:baja|media|alta):/,
  },
];

/** Frases de relativización vacía que aparecen en un texto (todas las coincidencias). */
export function relativizacionEn(texto: string, contextoCaracteres = 60): HallazgoFraseMeta[] {
  const limpio = normalizarVoz(texto);
  const hallazgos: HallazgoFraseMeta[] = [];
  for (const { nombre, patron } of PATRONES_RELATIVIZACION) {
    const global = new RegExp(patron.source, 'g');
    for (const m of limpio.matchAll(global)) {
      const contexto = limpio.slice(
        Math.max(0, m.index - contextoCaracteres),
        m.index + m[0].length + contextoCaracteres,
      );
      hallazgos.push({ nombre, contexto, coincidencia: m[0] });
    }
  }
  return hallazgos;
}
