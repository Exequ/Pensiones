/**
 * Índice de las secciones de la web. Cada sección tiene su módulo en
 * src/modules/<slug>/. Aquí solo hay metadatos (sin componentes) para que la
 * navegación pueda importarlos sin dependencias circulares.
 *
 * Los textos describen qué contiene cada sección: no incluyen cifras.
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
  /** Qué cubre la sección y, en las frases que empiezan por «Queda fuera», qué no (al final de cada página). */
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
      'Un simulador orientativo para estimar una pensión de jubilación, incapacidad permanente, viudedad u orfandad a partir de una carrera de cotización, con el cálculo explicado paso a paso y los supuestos a la vista.',
    previsto: [
      'Jubilación en el Régimen General y en el de autónomos: ordinaria, anticipada, demorada, parcial, activa y flexible, con la comparación con la ordinaria.',
      'Incapacidad permanente, viudedad y orfandad.',
      'La carrera se escribe con una base constante o por tramos, y hay ejemplos para empezar.',
      'Qué no tiene en cuenta el cálculo y por qué el resultado es orientativo.',
      'Queda fuera: la prestación en favor de familiares y las pensiones no contributivas.',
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
      'Una ficha por prestación: jubilación, incapacidad permanente, viudedad, orfandad, en favor de familiares y las pensiones no contributivas de jubilación y de invalidez.',
      'Requisitos principales de cada prestación, con sus artículos y el enlace al texto del BOE en «Fuentes».',
      'Cuantías mínimas y máxima vigentes, con el importe mensual en catorce pagas.',
      'Número de pensiones en vigor y pensión media de cada tipo.',
      'Complementos por brecha de género y por maternidad: número de pensiones en vigor que los llevan e importe medio, por comunidad, provincia, sexo y número de hijos, en una fecha. La brecha de género de las pensiones de jubilación que usa la ley no se publica por año en las fuentes consultadas; se muestra la calculada con la pensión media de las altas iniciales de jubilación del último año completo.',
      'Queda fuera, por falta de datos: los complementos a mínimos como ficha propia, Clases Pasivas y el número de pensiones por grado de incapacidad o por modalidad de jubilación.',
    ],
  },
  {
    slug: 'como-se-calcula',
    titulo: 'Cómo se calcula',
    tituloNav: 'Cómo se calcula',
    fraseIndice: 'Cómo se obtiene la cuantía, paso a paso.',
    resumenMenu: 'Cómo se obtiene la cuantía: qué entra, qué reglas se aplican y en qué orden.',
    resumen:
      'Prestación a prestación (jubilación, incapacidad permanente, viudedad y orfandad), cómo se obtiene la cuantía: qué entra, qué reglas se aplican y en qué orden, con qué parámetros y qué interpretaciones de la norma influyen, con ejemplos calculados por la web.',
    previsto: [
      'Una sección por prestación: quién la cobra, el esquema de cálculo por pasos con su norma, los parámetros vigentes con su fuente, ejemplos calculados paso a paso, las lecturas que influyen y lo que la web no calcula.',
      'Gráficos de la jubilación: escala de porcentajes por meses cotizados, coeficientes reductores de la jubilación anticipada y porcentaje adicional de la demora, con su tabla de datos.',
      'Modalidades de la jubilación (anticipada, demorada, activa, flexible y parcial): qué exige cada una, su fórmula con leyenda cuando la norma da una fórmula cerrada y una tabla del efecto de adelantar o retrasar la jubilación.',
      'Definición de los términos que se repiten: hecho causante, base reguladora, carencia, coeficientes, pensión máxima y complemento a mínimos.',
      'Queda fuera: la revalorización anual de las pensiones en curso, la prestación en favor de familiares y las pensiones no contributivas.',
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
      'Una ficha por norma, en orden cronológico y con la misma estructura: fecha de aprobación, de publicación y de entrada en vigor, qué cambia con la cita del artículo, parámetros afectados con el valor anterior y el posterior, y calendario de aplicación con su tabla.',
      'Gráficos de los parámetros que cambian con el calendario: edad ordinaria de jubilación, periodo de cálculo de la base reguladora y cotización con la que se alcanza el cien por cien de la base reguladora, con su tabla de datos.',
      'Enlaces a «Cómo se calcula», a «Tipos de pensión» y a la página de la hucha donde se explica cada parámetro.',
      'Si la fecha de entrada en vigor de una norma no consta en las fuentes consultadas, la ficha lo dice.',
      'Queda fuera: las normas que modificaron estos parámetros y cuyo texto no consta en las fuentes consultadas, y los efectos estimados de cada norma según evaluaciones publicadas.',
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
      'Dos ejemplos de lo cotizado para la jubilación frente a lo que se espera cobrar, como valores actuales en la fecha de jubilación, con la rentabilidad implícita.',
      'Selectores de persona tipo, sexo, viudedad, tipo de cotización, mortalidad y tipo de descuento, con el estado en la dirección de la página.',
      'La rentabilidad implícita a la jubilación como cifra principal, la vista desde el inicio de la vida laboral y el cociente entre lo cobrado y lo cotizado, con un gráfico de las seis personas tipo.',
      'El factor de equidad actuarial que publican Devesa et al. para las altas de jubilación, como referencia, con las diferencias de método.',
      'El contraste del modelo con un cálculo publicado y sus limitaciones.',
      'La comparación de la generación que empieza a cotizar ahora con la que se jubila hoy, con la legislación vigente congelada.',
      'Queda fuera, por falta de datos: la mortalidad de los pensionistas por nivel de pensión y los historiales reales de cotización.',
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
      'Ingresos y gastos no financieros del Sistema, en millones de euros y como porcentaje del PIB.',
      'Ingresos por cotizaciones, transferencias del Estado y organismos autónomos y resto por diferencia, en derechos reconocidos netos.',
      'Gasto en pensiones contributivas por clase, con el complemento a mínimos en una fila propia.',
      'Distintas definiciones de déficit y qué incluye cada una, lado a lado.',
      'Saldo no financiero menos las transferencias corrientes del Estado (cálculo propio) y la estimación de gastos impropios de la fuente, sin sumarla a series de ejecución.',
      'Gasto en pensiones sobre el PIB según varias medidas, con el gasto contributivo con complemento a mínimos como referencia y la variante sin complemento.',
      'Queda fuera, por falta de datos: el desglose de las transferencias del Estado por finalidad y el gasto de Clases Pasivas.',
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
      'Evolución del valor del Fondo de Reserva, con sus dotaciones y disposiciones, año a año.',
      'Meses de gasto en pensiones que cubre el Fondo, con lo observado y la proyección del modelo financiero.',
      'Reglas de dotación y de disposición, con el límite de desembolso como porcentaje del PIB, y su relación con el Mecanismo de Equidad Intergeneracional.',
      'De dónde procede el dinero: transferencias del Estado, préstamos del Estado y gastos impropios, con las distintas clasificaciones de las partidas.',
      'Transferencias del Estado a la Seguridad Social por año, por trimestre y acumuladas desde el año que se elija, y el Fondo medido en meses o trimestres de esas transferencias.',
      'Dos lecturas separadas: Fondo menos deuda, y deuda más transferencias acumuladas. No son cifras oficiales.',
      'Contraste de la liquidación del último ejercicio con la ejecución del mismo ejercicio.',
      'Queda fuera, por falta de datos: el desglose anual de las transferencias por finalidad, los años anteriores al primero con datos y la recaudación de caja por mes.',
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
      'Evolución de afiliados, pensiones y pensionistas.',
      'Relación entre afiliados y pensiones, y entre afiliados y pensionistas, con las definiciones que hay, qué cuenta el denominador y la fecha de referencia de cada serie.',
      'Pensión media por clase, en euros corrientes y constantes, con el IPC de diciembre o el IPC medio anual como deflactor.',
      'Afiliados por pensión con la serie larga de las Principales Series del Ministerio de Trabajo, en un gráfico propio.',
      'Afiliados por nacionalidad, aportación de cada grupo a la variación anual y descomposición «población × tasa».',
      'Pensiones en vigor por clase, sexo y edad, y afiliados por edad.',
      'Altas y bajas de pensiones.',
      'Efecto sustitución: pensión media de las altas frente a la de las bajas, por clase.',
      'Queda fuera, por falta de datos: la relación con cotizantes efectivos y los afiliados por tipo de contrato o por jornada. Las proyecciones están en «Proyecciones».',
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
      'Demografía: población de mayores y relación de dependencia frente a las proyecciones del INE, prueba hacia atrás y escenarios demográficos.',
      'Pensiones contributivas en vigor por clase, edad y sexo, con el histórico en la misma figura y el contraste con el Ageing Report.',
      'Afiliados, cotizantes del Régimen General, bases de cotización y afiliados por pensión, con el histórico y el contraste con el Ageing Report.',
      'Cómo funciona cada modelo y qué supone.',
      'Sistema financiero: gasto en pensiones contributivas y pensión media, cotizaciones y MEI, saldo contributivo y otras medidas de saldo, Fondo de Reserva y financiación adicional, y contraste con el gasto sobre el PIB del Ageing Report.',
      'Escenarios económicos y sensibilidades del modelo financiero, y escenarios demográficos.',
      'Queda fuera: cualquier reforma futura, porque todas las proyecciones mantienen la legislación actual.',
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
      'Gasto en pensiones sobre el PIB según la OCDE y según Eurostat, como medidas distintas mostradas lado a lado, por país y en su evolución.',
      'Edad normal de jubilación de la OCDE, actual y futura, y edad efectiva de salida del mercado laboral, con el contraste de la edad de la normativa española.',
      'Tasa de reposición teórica bruta y neta de la OCDE por país, con los supuestos del cálculo, el escenario alternativo y el contraste de España con cocientes propios.',
      'Estructura de los sistemas de los países de la muestra, con su cita en «Fuentes» y las definiciones de reparto, capitalización, cuentas nocionales y pilares.',
      'Queda fuera, por falta de datos: los impuestos y las cotizaciones de los pensionistas y la ficha detallada de Reino Unido.',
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
      'Cada afirmación, con su respuesta, sus datos, su fuente y un texto «Cómo leerlo».',
      'Definiciones alternativas lado a lado y los límites de los datos.',
      'Enlaces a las páginas donde está cada dato.',
      'Queda fuera, por falta de datos: la relación entre lo cotizado y lo cobrado del conjunto de los jubilados, porque no hay historiales de cotización publicados, y la comparación entre países ajustada por la estructura de edades.',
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
      'Las diez divisiones de la clasificación funcional del gasto de las Administraciones Públicas, por el orden de su código, como tiempo de gasto en pensiones del mismo año, en días, horas y minutos.',
      'Selector de año, limitado a los años con el gasto de las diez divisiones y el gasto en pensiones, y selector de una sola división; el estado se guarda en la dirección de la página.',
      'Un importe anual propio con su año de referencia, con el mismo cálculo y sin guardar lo escrito.',
      'El gasto en pensiones del denominador es el contributivo con complemento a mínimos de la ejecución del presupuesto de la Seguridad Social, una sola serie; la página no ofrece otra.',
      'Solo se convierten flujos anuales del mismo año: no se interpola ni se convierten saldos como la deuda o el valor de un fondo.',
      'Todas las definiciones de saldo de la Seguridad Social como porcentaje de los ingresos por cuatro categorías de impuestos, cuando el año y el criterio de registro coinciden; las que usan otro criterio figuran como no convertibles.',
      'Queda fuera, por falta de datos: los ingresos por impuestos con el criterio de caja de la Agencia Tributaria o con los derechos reconocidos del presupuesto del Estado, y la correspondencia de las categorías del SEC con los impuestos concretos.',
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
      'De dónde salen los datos: fuentes, descarga, huella, fecha de descarga y confianza de cada dato, con el recuento actual.',
      'Cómo se comprueban: validaciones, pruebas de coherencia, contraste con una segunda fuente, discrepancias documentadas y casos de oro.',
      'Qué significan la confianza y la revisión actuarial, con el recuento actual, el calendario de las rondas de revisión y todas las afirmaciones pendientes.',
      'Los modelos de proyección: qué responde cada uno, qué hipótesis usa, qué fiabilidad indica y qué límites declara, sin cifras de resultados.',
      'Neutralidad y verificación: la política y las pruebas que la comprueban.',
      'Qué no hace la web y cómo reproducir el trabajo: repositorio, comandos y extracción de datos.',
      'Queda fuera: el nivel de confianza de los modelos que no tienen salidas publicadas.',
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
