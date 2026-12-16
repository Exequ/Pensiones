/**
 * Voz impersonal (fase RV2, `docs/DECISIONES.md`, y `docs/GUIA_DE_VOZ.md`, principios 1 y 2): la web es pública. Ningún texto
 * visible habla a quien la desarrolla o la encargó, ni cuenta el proceso interno, ni justifica
 * decisiones internas en lugar de decir qué es lo que se muestra.
 *
 * Lo que marca la prueba (sobre texto normalizado con `normalizarVoz`: minúsculas, sin tildes y con
 * espacios colapsados):
 *   - el usuario de la web como autor o quien encargó algo («el usuario», «a petición», «como se pidió»…);
 *   - proceso interno («fase RM», «PR», «hilo», «coordinador», «Claude», «chat», «consulta actuarial»,
 *     «pendiente de revisar por el actuario», «nota interna», «se ha decidido», «hemos optado»…);
 *   - justificaciones defensivas («no hemos podido», «para no confundir», «conviene aclarar que»,
 *     «queremos dejar claro»).
 * Tratar de «tú» al lector («Tu pensión», «si cotizas…») sí está permitido: se dirige a cualquier visitante.
 *
 * Dónde se aplica: el texto de todas las rutas renderizadas (`src/app/voz-rutas.test.tsx`), los literales
 * de texto de `src/` y los contenidos JSON que alimentan las páginas (`scripts/meta-texto.test.ts`).
 *
 * ESTE FICHERO ES EDITABLE: para añadir un patrón, una entrada en `PATRONES_META_TEXTO` y una frase de
 * muestra en `FRASES_QUITADAS` de `scripts/meta-texto.test.ts`. Una excepción justificada (una cita
 * literal de una norma, por ejemplo) va en `EXCEPCIONES_META_TEXTO` con su motivo; una excepción que ya
 * no se usa hace fallar la prueba y se retira. Las coincidencias de páginas aún no revisadas están en
 * `EXCEPCIONES_TEMPORALES`, marcadas con la fase que las resuelve; se retiran al reescribir el texto.
 */
import { normalizarVoz } from './voz.ts';

export interface PatronMetaTexto {
  /** Nombre corto del patrón, tal como aparece en los fallos. */
  readonly nombre: string;
  /** Patrón sobre el texto normalizado. */
  readonly patron: RegExp;
}

/** Código de fase del proyecto tras «fase»: RM, RS2, R10b, RV, 5-B2, 3-C1, M7b… */
const CODIGO_FASE = '(?:r[a-z]{0,2}\\d{0,2}[a-z]?|m\\d[a-z]?|\\d-[a-z]\\d?|\\d{1,2}[a-z])';

export const PATRONES_META_TEXTO: readonly PatronMetaTexto[] = [
  {
    nombre: '«el usuario» (quien desarrolla o encarga la web)',
    patron:
      /\b(?:el|del|al|un) usuario\b|\b(?:idea|decision|peticion|encargo|criterio|eleccion|solicitud) (?:del|de la) (?:usuari[oa]|propiet[a]ri[oa]|duen[oa]|autor de la web)\b/,
  },
  {
    nombre: '«a petición» / «como se pidió» / «se nos pidió»',
    patron: /\ba peticion\b|\bcomo se (?:nos |le )?pidio\b|\bse (?:nos |le )?pidio\b/,
  },
  {
    nombre: '«fase XX» (nombre de fase del proyecto)',
    patron: new RegExp(`\\bfases? ${CODIGO_FASE}\\b`),
  },
  {
    nombre: '«PR» / «pull request» / «rama» / «hilo» / «coordinador»',
    patron:
      /\bprs?\b|\bpull requests?\b|\bcoordinador(?:a|es)?\b|\bhilos?\b|\bramas? de (?:trabajo|desarrollo)\b/,
  },
  {
    nombre: '«autor de la web» / «reproducción local por el autor» / «por fases»',
    patron:
      /\b(?:el |del |al )?autor de (?:la|esta) web\b|\b(?:ejecucion|reproduccion) local\b|\ben local por el autor\b|\bpublicaran por fases\b|\bse (?:publicara|publicaran) por fases\b/,
  },
  {
    nombre: '«LEEME» (fichero interno de las salidas)',
    patron: /\bleeme\b/,
  },
  {
    nombre: '«Claude» / «chat» / «sesión»',
    patron: /\bclaude\b|\bchat\b|\bsesion de trabajo\b|\bsesiones de trabajo\b/,
  },
  {
    nombre: '«consulta actuarial» / «pendiente de revisar por el actuario»',
    patron:
      /\bconsult(?:a|as|ado|ada) (?:al |a la |el |la )?actuari[oa]l?\b|\bconsulta actuarial\b|\b(?:pendiente de )?revis(?:ar|ion) por (?:el|la) actuari[oa]\b|\bpendiente de revisar\b/,
  },
  {
    nombre: '«propuesta» de redacción o de lectura / «nota interna»',
    patron:
      /\bnota interna\b|\bpropuesta (?:de|del) (?:redaccion|texto|lectura|interpretacion|actuario)\b|\bpropuesta (?:interna|pendiente)\b/,
  },
  {
    nombre: '«se ha decidido» / «hemos optado» / «hemos decidido» / «se optó por»',
    patron:
      /\bse ha (?:decidido|optado|preferido)\b|\bse decidio\b|\bhemos (?:optado|decidido|preferido|elegido|tomado la decision)\b|\bse opto por\b|\bse (?:ha )?tomado la decision\b/,
  },
  {
    nombre: '«lectura provisional» / «lectura propuesta» (trámite interno)',
    patron: /\blectura (?:provisional|propuesta)\b/,
  },
  {
    nombre: '«no hemos podido» / «no se ha podido» (justificación defensiva)',
    patron: /\bno hemos podido\b|\bno hemos conseguido\b|\bno nos ha sido posible\b/,
  },
  {
    nombre: '«para no confundir» / «conviene aclarar que» / «queremos dejar claro»',
    patron:
      /\bpara no confundir\b|\bpara evitar confusiones\b|\bconviene (?:aclarar|precisar|advertir|senalar|recordar) que\b|\bqueremos (?:dejar claro|aclarar|precisar|advertir|senalar)\b|\bquerem(?:os)? (?:que quede claro)\b|\bhay que (?:aclarar|dejar claro) que\b/,
  },
];

export interface ExcepcionMetaTexto {
  /** Fragmento normalizado (minúsculas, sin tildes) que queda exento. */
  readonly fragmento: string;
  /** Por qué el fragmento no es lenguaje de proyecto interno. */
  readonly motivo: string;
}

/**
 * Excepciones justificadas y permanentes: por ejemplo, la cita literal de una norma con «a petición».
 * Vacía hoy: ningún texto visible las necesita.
 */
export const EXCEPCIONES_META_TEXTO: readonly ExcepcionMetaTexto[] = [];

/** Excepción temporal: coincidencia de una página que aún no se ha revisado. */
export interface ExcepcionTemporalMetaTexto extends ExcepcionMetaTexto {
  /** Fase que la resuelve: «pendiente de RV2b». */
  readonly pendiente: 'RV2b';
  /**
   * Ámbito: ruta de la web («/tu-pension») o fichero de código o de contenido («src/…», «data/…»). El
   * fragmento solo se exime ahí.
   */
  readonly ambito: string;
}

/**
 * Excepciones temporales de la fase RV2a, para las páginas de la segunda mitad (RV2b). Cada una se
 * retira cuando se reescribe el texto; la prueba falla si una excepción ya no se usa.
 */
const MOTIVO =
  'Pendiente de RV2b: el texto pertenece a una página de la segunda mitad de la auditoría de voz impersonal y se reescribe allí.';

export const EXCEPCIONES_TEMPORALES: readonly ExcepcionTemporalMetaTexto[] = [
  {
    ambito: 'src/engine/config/lecturas-por-defecto.ts',
    fragmento: 'una lectura provisional o decidid',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/engine/esquema-datos.ts',
    fragmento: 'origen.leeme',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/engine/incapacidad/calculo.ts',
    fragmento: 'acilitado el usuario; el motor',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/engine/lecturas.ts',
    fragmento: 'fase 2-a: motor de',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/engine/lecturas.ts',
    fragmento: 'fase 2-b-1: motor ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/engine/lecturas.ts',
    fragmento: 'fase 2-b-2: motor ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/engine/lecturas.ts',
    fragmento: 'fase 2-b-3: pensio',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/metodologia/SeccionInterpretaciones.tsx',
    fragmento: 'a lectura del autor de la web, actuario',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/metodologia/SeccionReproducir.tsx',
    fragmento: 'tificial (claude code, de ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/metodologia/respaldo.ts',
    fragmento: 'fase r2 «fuentes ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/metodologia/respaldo.ts',
    fragmento: 'claude.md',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/metodologia/respaldo.ts',
    fragmento: 'ada en la sesion de trabajo',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/metodologia/respaldo.ts',
    fragmento: 'fase ri «interpre',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/metodologia/respaldo.ts',
    fragmento: 'utado por claude con el co',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/tu-pension/Formulario.tsx',
    fragmento: 'supuesto del usuario.',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: 'src/modules/tu-pension/presentador.ts',
    fragmento: 'a de uno (lectura provisional: vease «s',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/tu-pension',
    fragmento: ' supuesto del usuario. el ipc f',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/tu-pension',
    fragmento: ' registro fase rs2. el art. ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/tu-pension',
    fragmento: ' registro fase rs3. el art. ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/tu-pension',
    fragmento: 'ado en la fase 2-e); apoyo s',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/tu-pension',
    fragmento: 'a de uno (lectura provisional: vease «s',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/como-se-calcula',
    fragmento: ' decision fase rs2. el rd 11',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/como-se-calcula',
    fragmento: ' decision fase rs3. la norma',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/como-se-calcula',
    fragmento: 'ado en la fase 2-e); apoyo s',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'rtalidad (fase 1b-4) tercer',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'nacional (fase 1c) tercera ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'culantes (fase 1c) tercera ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'culantes (fase 1c) posterio',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: ' parcial (fase rs2; art. 215',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'ion-sec» (fase r7): no se m',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'omatico» (fase r10b) posterio',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'jemplos» (fase r13) posterio',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'blicado» (fase r13) posterio',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'calcula» (fases rm2 y rm2b) p',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'comprobar:pr comprobac',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'a lectura del autor de la web, actuario',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'os datos. claude.md regla ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 's detalle claude.md politi',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'consta en claude.md . los ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'consta en claude.md . como',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'tificial (claude code, de ',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: ' comando. claude.md reglas',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'plemento. lectura provisional; falta el',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
  {
    ambito: '/metodologia',
    fragmento: 'ueda como lectura provisional con su al',
    pendiente: 'RV2b',
    motivo: MOTIVO,
  },
];

export interface HallazgoMetaTexto {
  readonly nombre: string;
  /** Fragmento normalizado alrededor de la coincidencia. */
  readonly contexto: string;
  /** Fragmento exacto que coincide. */
  readonly coincidencia: string;
}

/** Expresiones de lenguaje interno que aparecen en un texto (todas las coincidencias, menos las excepciones). */
export function metaTextoEn(
  texto: string,
  excepciones: readonly ExcepcionMetaTexto[] = EXCEPCIONES_META_TEXTO,
  contextoCaracteres = 60,
  usadas?: Set<ExcepcionMetaTexto>,
): HallazgoMetaTexto[] {
  const limpio = normalizarVoz(texto);
  const hallazgos: HallazgoMetaTexto[] = [];
  for (const { nombre, patron } of PATRONES_META_TEXTO) {
    const global = new RegExp(patron.source, 'g');
    for (const m of limpio.matchAll(global)) {
      const contexto = limpio.slice(
        Math.max(0, m.index - contextoCaracteres),
        m.index + m[0].length + contextoCaracteres,
      );
      const exenta = excepciones.find((e) => contexto.includes(e.fragmento));
      if (exenta) {
        usadas?.add(exenta);
        continue;
      }
      hallazgos.push({ nombre, contexto, coincidencia: m[0] });
    }
  }
  return hallazgos;
}

/** Excepciones (permanentes y temporales) que valen para un ámbito: una ruta o un fichero. */
export function excepcionesDe(ambito: string): readonly ExcepcionMetaTexto[] {
  return [
    ...EXCEPCIONES_META_TEXTO,
    ...EXCEPCIONES_TEMPORALES.filter(
      (e) => ambito === e.ambito || ambito.startsWith(`${e.ambito}/`),
    ),
  ];
}
