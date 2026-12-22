/**
 * Índice de las secciones de la web. Cada sección tiene su módulo en
 * src/modules/<slug>/. Aquí solo hay metadatos (sin componentes) para que la
 * navegación pueda importarlos sin dependencias circulares.
 *
 * Los textos describen qué contendrá cada sección: no incluyen cifras.
 */
export interface Seccion {
  /** Ruta, sin barra inicial. */
  readonly slug: string;
  /** Título completo de la página. */
  readonly titulo: string;
  /** Texto corto para la navegación. */
  readonly tituloNav: string;
  /** Descripción corta del menú: un fragmento literal de `resumen` (lo comprueba un test). */
  readonly resumenMenu: string;
  /** Frase del índice de la portada: diez palabras como máximo, sin cifras (lo comprueba un test). */
  readonly fraseIndice: string;
  /** Resumen de una frase para la entradilla. */
  readonly resumen: string;
  /** Qué cubre la sección y qué queda fuera o pendiente (se muestra al final de cada página). */
  readonly previsto: readonly string[];
}

export const SECCIONES = [
  {
    slug: 'tu-pension',
    titulo: 'Calcula tu pensión',
    tituloNav: 'Calcula tu pensión',
    fraseIndice: 'Estima tu pensión con el cálculo explicado paso a paso.',
    resumenMenu: 'Un simulador orientativo para estimar una pensión.',
    resumen:
      'Un simulador orientativo para estimar una pensión de jubilación ordinaria o de incapacidad permanente a partir de tu trayectoria, con el cálculo explicado paso a paso y los supuestos a la vista.',
    previsto: [
      'Jubilación ordinaria con una carrera simple: fecha de inicio, meses sin cotizar y base constante (disponible).',
      'Carrera por tramos y personas de ejemplo.',
      'Incapacidad permanente por enfermedad común y accidente no laboral, con el cálculo explicado (disponible).',
      'Supuestos explícitos y modificables: bases de cotización, lagunas.',
      'Comparación entre jubilación anticipada, ordinaria y demorada.',
      'Qué no tiene en cuenta el cálculo y por qué el resultado es orientativo (disponible).',
    ],
  },
  {
    slug: 'tipos-de-pension',
    titulo: 'Tipos de pensión',
    tituloNav: 'Tipos de pensión',
    fraseIndice: 'Qué prestaciones existen y quién puede cobrarlas.',
    resumenMenu: 'Qué prestaciones existen, quién puede cobrarlas.',
    resumen:
      'Qué prestaciones existen, quién puede cobrarlas, qué requisitos exige cada una, cuáles son sus cuantías mínimas y máximas vigentes y cuántas pensiones hay de cada tipo, tanto en la modalidad contributiva como en la no contributiva.',
    previsto: [
      'Una ficha por prestación: jubilación, incapacidad permanente, viudedad, orfandad, en favor de familiares y las pensiones no contributivas de jubilación y de invalidez (disponible).',
      'Requisitos principales de cada prestación, con sus artículos y el enlace al texto del BOE en «Fuentes» (disponible).',
      'Cuantías mínimas y máxima vigentes, con el importe mensual en catorce pagas como cálculo derivado (disponible).',
      'Número de pensiones en vigor y pensión media de cada tipo (disponible).',
      'Complementos por brecha de género y por maternidad: número de pensiones en vigor que los llevan e importe medio, por comunidad, provincia, sexo y número de hijos, en una fecha (disponible). La brecha de género de las pensiones de jubilación que usa la ley no se publica por año en las fuentes consultadas; se muestra la calculada con la pensión media de las altas iniciales de jubilación del último año completo (disponible).',
      'Complementos a mínimos como ficha propia, Clases Pasivas y número de pensiones por grado de incapacidad o por modalidad de jubilación: pendientes de datos.',
    ],
  },
  {
    slug: 'como-se-calcula',
    titulo: 'Cómo se calcula',
    tituloNav: 'Cómo se calcula',
    fraseIndice: 'Cómo se obtiene la cuantía, paso a paso.',
    resumenMenu: 'Cómo se obtiene la cuantía: qué entra, qué reglas se aplican y en qué orden.',
    resumen:
      'Prestación a prestación (jubilación, incapacidad permanente, viudedad y orfandad), cómo se obtiene la cuantía: qué entra, qué reglas se aplican y en qué orden, con qué parámetros y con qué lecturas dudosas, con ejemplos que calcula el motor de la web.',
    previsto: [
      'Una sección por prestación: quién la cobra, el esquema de cálculo por pasos con su norma, los parámetros vigentes con su fuente, ejemplos calculados paso a paso, las lecturas que influyen y lo que la web no calcula (disponible).',
      'Gráficos de la jubilación: escala de porcentajes por meses cotizados, coeficientes reductores de la jubilación anticipada y porcentaje adicional de la demora, con su tabla de datos (disponible).',
      'Modalidades de la jubilación (anticipada, demorada, activa, flexible y parcial): qué exige cada una, su fórmula con leyenda cuando la norma da una fórmula cerrada y una tabla del efecto de adelantar o retrasar la jubilación (disponible).',
      'Definición de los términos que se repiten: hecho causante, base reguladora, carencia, coeficientes, pensión máxima y complemento a mínimos (disponible).',
      'La revalorización anual de las pensiones en curso: no se explica en esta página (pendiente).',
      'La prestación en favor de familiares y las pensiones no contributivas: no calculadas aquí todavía.',
    ],
  },
  {
    slug: 'reformas',
    titulo: 'Reformas',
    tituloNav: 'Reformas',
    fraseIndice: 'Qué cambió cada norma y cuándo.',
    resumenMenu:
      'Cronología de las normas que han modificado los parámetros de las pensiones contributivas.',
    resumen:
      'Cronología de las normas que han modificado los parámetros de las pensiones contributivas, de las que hay texto o cita literal en las fuentes consultadas: qué cambió cada una, cuándo y sobre qué parámetro, con el texto normativo enlazado.',
    previsto: [
      'Una ficha por norma, en orden cronológico y con la misma estructura: fecha de aprobación, de publicación y de entrada en vigor, qué cambia con la cita del artículo, parámetros afectados con el valor anterior y el posterior, y calendario de aplicación con su tabla (disponible).',
      'Gráficos de los parámetros que cambian con el calendario: edad ordinaria de jubilación, periodo de cálculo de la base reguladora y cotización con la que se alcanza el cien por cien de la base reguladora, con su tabla de datos (disponible).',
      'Enlaces a «Cómo se calcula», a «Tipos de pensión» y a la página de la hucha donde se explica cada parámetro (disponible).',
      'Normas que modificaron estos parámetros y cuyo texto no consta en las fuentes consultadas: no figuran como fichas.',
      'Fecha de entrada en vigor de las normas cuyo texto o metadatos no constan en las fuentes consultadas: la ficha dice que no consta y no la calcula (pendiente de datos).',
      'Efectos estimados de cada norma según evaluaciones publicadas: fuera de esta página.',
    ],
  },
  {
    slug: 'cobrado-frente-a-cotizado',
    titulo: 'Cobrado frente a cotizado',
    tituloNav: 'Cobrado frente a cotizado',
    fraseIndice: 'Cuánto se espera cobrar por lo que se ha cotizado.',
    resumenMenu: 'Cuánto se espera cobrar de pensión por lo que se ha cotizado.',
    resumen:
      'Cuánto se espera cobrar de pensión por lo que se ha cotizado, en tres personas tipo calculadas con un modelo propio.',
    previsto: [
      'Dos ejemplos de lo cotizado para la jubilación frente a lo que se espera cobrar, como valores actuales en la fecha de jubilación, con la rentabilidad implícita (disponible).',
      'Selectores de persona tipo, sexo, viudedad, tipo de cotización, mortalidad y tipo de descuento, con el estado en la dirección de la página (disponible).',
      'La rentabilidad implícita a la jubilación como cifra principal, la vista desde el inicio de la vida laboral y el cociente entre lo cobrado y lo cotizado, con un gráfico de las seis personas tipo (disponible).',
      'El factor de equidad actuarial que publican Devesa et al. para las altas de jubilación, como referencia, con las diferencias de método (disponible).',
      'El contraste del modelo con un cálculo publicado y sus limitaciones (disponible).',
      'La comparación de la generación que empieza a cotizar ahora con la que se jubila hoy, con la legislación vigente congelada (disponible).',
      'La mortalidad publicada de los pensionistas por nivel de pensión y los historiales reales de cotización: pendientes.',
    ],
  },
  {
    slug: 'financiacion-y-deficit',
    titulo: 'Financiación y déficit',
    tituloNav: 'Financiación y déficit',
    fraseIndice: 'De dónde sale el dinero de las pensiones.',
    resumenMenu: 'De dónde sale el dinero de las pensiones.',
    resumen:
      'De dónde sale el dinero de las pensiones, cuánto aportan las cotizaciones y el Estado, y qué se entiende por déficit según la definición que se use, con las cifras publicadas y su evolución.',
    previsto: [
      'Ingresos y gastos no financieros del Sistema, en millones de euros y como porcentaje del PIB (disponible).',
      'Ingresos por cotizaciones, transferencias del Estado y organismos autónomos y resto por diferencia, en derechos reconocidos netos (disponible).',
      'Gasto en pensiones contributivas por clase, con el complemento a mínimos en una fila propia (disponible).',
      'Distintas definiciones de déficit y qué incluye cada una, lado a lado (disponible).',
      'Saldo no financiero menos las transferencias corrientes del Estado (cálculo propio) y la estimación de gastos impropios de la fuente, sin sumarla a series de ejecución (disponible).',
      'Gasto en pensiones sobre el PIB según varias medidas, con el gasto contributivo con complemento a mínimos como referencia y la variante sin complemento (disponible).',
      'Desglose de las transferencias del Estado por finalidad y gasto de Clases Pasivas: sin datos todavía.',
    ],
  },
  {
    slug: 'hucha',
    titulo: 'La «hucha» de las pensiones',
    tituloNav: 'La «hucha»',
    fraseIndice: 'Cómo se ha dotado y usado el Fondo de Reserva.',
    resumenMenu:
      'El Fondo de Reserva de la Seguridad Social: para qué se creó, cómo se ha dotado y cómo se ha usado.',
    resumen:
      'El Fondo de Reserva de la Seguridad Social: para qué se creó, cómo se ha dotado y cómo se ha usado, y cuántos meses de gasto en pensiones representa su valor.',
    previsto: [
      'Evolución del valor del Fondo de Reserva (disponible).',
      'Dotaciones y disposiciones, año a año (disponible).',
      'Meses de gasto en pensiones que equivale el Fondo: referencia con obligaciones reconocidas y complemento a mínimos, y contraste con catorce pagas (disponible).',
      'Reglas de dotación y de disposición, con el límite de desembolso por porcentaje del PIB (disponible).',
      'Su relación con el Mecanismo de Equidad Intergeneracional (disponible).',
      'De dónde procede el dinero: transferencias del Estado, préstamos del Estado y gastos impropios, con las distintas clasificaciones de las partidas (disponible).',
      'Transferencias del Estado a la Seguridad Social por año, por trimestre y acumuladas desde un año de inicio elegible (disponible; el desglose anual por finalidad y los años anteriores al primero con datos están pendientes de datos).',
      'El Fondo de Reserva medido en meses o trimestres de transferencias del Estado: año completo como medida principal y cuarto trimestre como secundaria (disponible; no hay valor del Fondo más frecuente que el anual).',
      'Dos lecturas separadas: Fondo menos deuda, y deuda más transferencias acumuladas (apoyo financiero del Estado); la suma conjunta de las tres partidas, no aditivas, solo como opción desactivada por defecto, con anotaciones sobre los préstamos (disponible; no son cifras oficiales).',
      'Contraste de la liquidación del último ejercicio con la ejecución del mismo ejercicio, con el Mecanismo de Equidad Intergeneracional frente a las dotaciones al Fondo (disponible; sin la recaudación de caja por mes, pendiente de datos).',
      'Proyecciones del Fondo y del sistema (no incluidas en esta página).',
    ],
  },
  {
    slug: 'cotizantes-y-pensionistas',
    titulo: 'Cotizantes y pensionistas',
    tituloNav: 'Cotizantes/pensionistas',
    fraseIndice: 'La relación entre quienes cotizan y quienes cobran.',
    resumenMenu: 'La relación entre quienes cotizan y quienes cobran una pensión.',
    resumen:
      'La relación entre quienes cotizan y quienes cobran una pensión, cómo se mide y qué cambia según el numerador y el denominador elegidos, con la evolución histórica y la situación actual.',
    previsto: [
      'Evolución de afiliados, pensiones y pensionistas (disponible).',
      'Relación entre afiliados y pensiones, y entre afiliados y pensionistas, con las definiciones disponibles, qué cuenta el denominador y la fecha de referencia de cada serie (disponible; la definición con cotizantes efectivos está pendiente de datos).',
      'Pensión media por clase, en euros corrientes y constantes, con el IPC de diciembre o el IPC medio anual como deflactor (disponible).',
      'Afiliados por pensión con la serie larga de las Principales Series del Ministerio de Trabajo, en un gráfico propio (disponible).',
      'Afiliados por nacionalidad, aportación de cada grupo a la variación anual y descomposición «población × tasa» (disponible; las fuentes de la página no desglosan por tipo de contrato ni por jornada).',
      'Pensiones en vigor por clase, sexo y edad, y afiliados por edad (disponible).',
      'Altas y bajas de pensiones (disponible).',
      'Efecto sustitución: pensión media de las altas frente a la de las bajas, por clase (disponible; los años anteriores a los de la fuente consultada están pendientes de datos).',
      'Proyecciones demográficas publicadas (no incluidas en esta página).',
      'Por qué la ratio por sí sola no explica la situación financiera del sistema (se explica en cada gráfico).',
    ],
  },
  {
    slug: 'proyecciones',
    titulo: 'Proyecciones',
    tituloNav: 'Proyecciones',
    fraseIndice: 'Cómo evolucionaría el sistema si la ley no cambia.',
    resumenMenu: 'Qué resulta de cuatro modelos propios, con la legislación actual congelada.',
    resumen:
      'Qué resulta de cuatro modelos propios, con la legislación actual congelada y supuestos explícitos: población, pensiones en vigor, cotizantes y bases de cotización y sistema financiero (gasto, saldos y Fondo de Reserva), junto a lo observado y a otras proyecciones publicadas. No son predicciones ni pronósticos oficiales.',
    previsto: [
      'Demografía: población de mayores y relación de dependencia frente a las proyecciones del INE, prueba hacia atrás y escenarios demográficos (disponible).',
      'Pensiones contributivas en vigor por clase, edad y sexo, con el histórico en la misma figura y el contraste con el Ageing Report (disponible).',
      'Afiliados, cotizantes del Régimen General, bases de cotización y afiliados por pensión, con el histórico y el contraste con el Ageing Report (disponible).',
      'Cómo funciona cada modelo, qué supone y qué se puede cambiar en su código (disponible).',
      'Sistema financiero: gasto en pensiones contributivas y pensión media, cotizaciones y MEI, saldo contributivo y otras medidas de saldo, Fondo de Reserva y financiación adicional, y contraste con el gasto sobre el PIB del Ageing Report (disponible).',
      'Un solo escenario económico (el de referencia): los escenarios alternativos solo existen para la demografía.',
    ],
  },
  {
    slug: 'otros-sistemas',
    titulo: 'Otros sistemas',
    tituloNav: 'Otros sistemas',
    fraseIndice: 'Cómo se organizan las pensiones en otros países.',
    resumenMenu: 'Cómo se organizan y qué miden las pensiones en otros países.',
    resumen:
      'Cómo se organizan y qué miden las pensiones en otros países, con datos de la Organización para la Cooperación y el Desarrollo Económicos (OCDE), Eurostat y la Comisión Europea y las definiciones de cada medida.',
    previsto: [
      'Gasto en pensiones sobre el PIB según la OCDE y según Eurostat, como medidas distintas mostradas lado a lado, por país y en su evolución (disponible).',
      'Edad normal de jubilación de la OCDE, actual y futura, y edad efectiva de salida del mercado laboral, con el contraste de la edad de la normativa española (disponible).',
      'Tasa de reposición teórica bruta y neta de la OCDE por país, con los supuestos del cálculo, el escenario alternativo y el contraste de España con cocientes propios (disponible).',
      'Estructura de los sistemas de los países de la muestra, con su cita en «Fuentes» y las definiciones de reparto, capitalización, cuentas nocionales y pilares (disponible).',
      'Perímetro del gasto de cada fuente, impuestos y cotizaciones de los pensionistas y fichas detalladas de Reino Unido y Estados Unidos: pendientes de datos.',
    ],
  },
  {
    slug: 'mitos-y-realidades',
    titulo: 'Mitos y realidades',
    tituloNav: 'Mitos y realidades',
    fraseIndice: 'Afirmaciones que circulan y lo que dicen los datos.',
    resumenMenu: 'Afirmaciones que circulan sobre las pensiones.',
    resumen:
      'Afirmaciones que circulan sobre las pensiones, tal como se formulan, con lo que dicen de ellas los datos y los cálculos de la web.',
    previsto: [
      'Las afirmaciones del catálogo, en su orden, cada una con su conclusión, sus datos con su fuente y un texto «Cómo leerlo» (disponible).',
      'Definiciones alternativas lado a lado y los límites de los datos (disponible).',
      'Enlaces a las páginas donde ya está cada dato: la hucha, la financiación, los cotizantes, otros sistemas y las proyecciones (disponible).',
      'Revalorización frente al IPC año a año, con la regla del año de suspensión (incremento general nulo y excepciones) que recogen los textos del BOE consultados y sin acumulado mientras la serie de revalorización tenga huecos (disponible); el acumulado queda pendiente de datos.',
      'Lo cotizado frente a lo cobrado: el cociente de las personas tipo del cálculo de la web y el de las altas de jubilación de un cálculo publicado (disponible); el del conjunto de los jubilados queda pendiente de datos: faltan los historiales de cotización.',
      'Umbrales de pobreza, perímetros del gasto de Eurostat y de la OCDE y comparación ajustada por estructura de edades: pendientes de datos.',
    ],
  },
  {
    slug: 'escala-del-gasto',
    titulo: 'Escala del gasto en pensiones',
    tituloNav: 'Escala del gasto',
    fraseIndice: 'Convierte un gasto anual en tiempo de gasto en pensiones.',
    resumenMenu:
      'Convierte un gasto anual en el tiempo de gasto en pensiones contributivas del mismo año.',
    resumen:
      'Convierte un gasto anual en el tiempo de gasto en pensiones contributivas del mismo año que tiene la misma cuantía, y expresa los saldos de la Seguridad Social como porcentaje de los ingresos por un impuesto. Es una escala de magnitud, con los perímetros y los criterios de cada cifra a la vista.',
    previsto: [
      'Las diez divisiones de la clasificación funcional del gasto de las Administraciones Públicas, por el orden de su código, como tiempo de gasto en pensiones del mismo año, en días, horas y minutos (disponible).',
      'Selector de año, limitado a los años con el gasto de las diez divisiones y el gasto en pensiones, y selector de una sola división; el estado se guarda en la dirección de la página (disponible).',
      'Un importe anual propio con su año de referencia, con el mismo cálculo y sin guardar lo escrito (disponible).',
      'El gasto en pensiones del denominador es el contributivo con complemento a mínimos de la ejecución del presupuesto de la Seguridad Social, una sola serie; la página no ofrece otra (disponible).',
      'Solo se convierten flujos anuales del mismo año: no se interpola ni se convierten saldos como la deuda o el valor de un fondo (disponible).',
      'Todas las definiciones de saldo de la Seguridad Social como porcentaje de los ingresos por cuatro categorías de impuestos, cuando el año y el criterio de registro coinciden; las que usan otro criterio figuran como no convertibles (disponible).',
      'Ingresos por impuestos con el criterio de caja de la Agencia Tributaria y con los derechos reconocidos del presupuesto del Estado, y la correspondencia de las categorías del SEC con los impuestos concretos: pendientes de datos.',
    ],
  },
  {
    slug: 'metodologia',
    titulo: 'Metodología',
    tituloNav: 'Metodología',
    fraseIndice: 'De dónde salen los datos y cómo se comprueban.',
    resumenMenu: 'De dónde salen los datos, cómo se comprueban.',
    resumen:
      'Cómo se hace esta web: de dónde salen los datos, cómo se comprueban, qué significan la confianza y la revisión de los datos, qué modelos de proyección hay y qué límites tienen, y cómo reproducir el trabajo.',
    previsto: [
      'De dónde salen los datos: fuentes, descarga, huella, fecha de descarga y confianza de cada dato, con el recuento actual (disponible).',
      'Cómo se comprueban: validaciones, pruebas de coherencia, contraste con una segunda fuente, discrepancias documentadas y casos de oro (disponible).',
      'Qué significan la confianza y la revisión actuarial, con el recuento actual, el calendario de las rondas de revisión y todas las afirmaciones pendientes (disponible).',
      'Los modelos de proyección: qué responde cada uno, qué hipótesis usa, qué fiabilidad indica y qué límites declara, sin cifras de resultados (disponible).',
      'Neutralidad y verificación: la política y las pruebas que la comprueban (disponible).',
      'Qué no hace la web y cómo reproducir el trabajo: repositorio, comandos y extracción de datos (disponible).',
      'Una definición general y escrita de cada nivel de confianza: no consta en el repositorio (pendiente).',
      'Nivel de confianza de los modelos que no tienen salidas en los datos: sin metadatos (pendiente).',
    ],
  },
] as const satisfies readonly Seccion[];

export type SlugSeccion = (typeof SECCIONES)[number]['slug'];

/** Secciones de contenido (todas salvo Metodología, que va aparte en la cabecera). */
export const SECCIONES_CONTENIDO = SECCIONES.filter((s) => s.slug !== 'metodologia');

export function buscarSeccion(slug: SlugSeccion): Seccion {
  const seccion = SECCIONES.find((s) => s.slug === slug);
  if (!seccion) throw new Error(`Sección desconocida: ${slug}`);
  return seccion;
}
