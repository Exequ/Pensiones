/**
 * Tabla de nombres cortos de fuentes (fase RF1, `fuente-corta.ts`). Cada regla casa con el título
 * completo que consta en `/data` (`source.title`) y da lo que ve el lector: el conjunto de datos, sin
 * rótulos de tablas, hojas, gráficos ni identificadores de series. El orden importa: gana la primera
 * regla que casa. El tercer elemento, si es `true`, indica que el nombre ya incluye el organismo.
 *
 * Los nombres en inglés de los conjuntos de datos se dan en español, con la sigla entre paréntesis
 * cuando la fuente la usa. El título completo no se pierde: sigue en `/data`.
 */

export type ReglaTitulo = readonly [RegExp, string | ((m: RegExpExecArray) => string), boolean?];

/** Organismos: forma corta del campo `source.publisher`. */
export const ORGANISMOS_CORTOS: readonly (readonly [RegExp, string])[] = [
  [/^Boletín Oficial del Estado/, 'Boletín Oficial del Estado (BOE)'],
  [/^Instituto Nacional de Estadística/, 'Instituto Nacional de Estadística (INE)'],
  [/^OECD|^OCDE/, 'Organización para la Cooperación y el Desarrollo Económicos (OCDE)'],
  [/^Comisión Europea/, 'Comisión Europea'],
  [/^Eurostat/, 'Eurostat'],
  [/^Tesorería General de la Seguridad Social/, 'Tesorería General de la Seguridad Social'],
  [/^Seguridad Social \(INSS\)/, 'Seguridad Social'],
  [/^Seguridad Social/, 'Seguridad Social'],
  [
    /^Instituto Nacional de la Seguridad Social/,
    'Instituto Nacional de la Seguridad Social (INSS)',
  ],
  [/^Intervención General de la Seguridad Social/, 'Intervención General de la Seguridad Social'],
  [
    /^Intervención General de la Administración del Estado/,
    'Intervención General de la Administración del Estado (IGAE)',
  ],
  [/^Tribunal de Cuentas/, 'Tribunal de Cuentas'],
  [/^Tribunal Constitucional/, 'Tribunal Constitucional'],
  [/^Pensionsmyndigheten/, 'Agencia sueca de pensiones'],
  [/^Proyecto «Pensiones»|^Elaboración propia/, 'Elaboración propia'],
  [
    /^Instituto de Mayores y Servicios Sociales/,
    'Instituto de Mayores y Servicios Sociales (IMSERSO)',
  ],
  [/^Congressional Research Service/, 'Congressional Research Service (Estados Unidos)'],
  [/^Office of the Chief Actuary/, 'Office of the Chief Actuary (Canadá)'],
  [/^Conselho das Finanças Públicas/, 'Conselho das Finanças Públicas (Portugal)'],
  [
    /^Instituto Complutense de Análisis Económico/,
    'Instituto Complutense de Análisis Económico (ICAE)',
  ],
  [/^Ministerio de Trabajo y Economía Social/, 'Ministerio de Trabajo y Economía Social'],
  [
    /^Ministerio de Inclusión, Seguridad Social y Migraciones/,
    'Ministerio de Inclusión, Seguridad Social y Migraciones',
  ],
  [/^Fedea/, 'Fedea'],
  [/^EsadeEcPol/, 'EsadeEcPol'],
  [
    /^Centro Studi e Ricerche Itinerari Previdenziali/,
    'Centro Studi e Ricerche Itinerari Previdenziali',
  ],
  [/^Deutsche Rentenversicherung/, 'Deutsche Rentenversicherung'],
  [
    /^Istituto Nazionale della Previdenza Sociale/,
    'Istituto Nazionale della Previdenza Sociale (INPS, Italia)',
  ],
  [/^CPP Investments/, 'CPP Investments'],
  [
    /^Ministerio de Sanidad, Trabajo y Bienestar de Japón/,
    'Ministerio de Sanidad, Trabajo y Bienestar de Japón',
  ],
  [/^Finnish Centre for Pensions/, 'Finnish Centre for Pensions'],
  [
    /^Organización del Tratado del Atlántico Norte/,
    'Organización del Tratado del Atlántico Norte (OTAN)',
  ],
  [/^Banco Mundial/, 'Banco Mundial'],
  [/^Banco de España/, 'Banco de España'],
  [/^Wissenschaftliche Dienste/, 'Servicios Científicos del Bundestag'],
];

/** Normas con nombre propio (antes que el analizador general de `fuente-corta.ts`). */
export const NORMAS_CORTAS: readonly (readonly [RegExp, string])[] = [
  [/^Constitución Española/, 'Constitución Española'],
  [
    /^Orden ESS\/2098\/2014\b/,
    'Orden ESS/2098/2014, modelo de recibo individual de salarios (nómina)',
  ],
  [/^Sentencia 134\/1987/, 'Sentencia del Tribunal Constitucional 134/1987'],
  [
    /^Resolución de 20 de noviembre de 2024/,
    'Resolución de 20 de noviembre de 2024, dictamen sobre la Cuenta General del Estado de 2022',
  ],
  [
    /^Real Decreto-ley 2\/2023\b/,
    'Real Decreto-ley 2/2023, ampliación de derechos de los pensionistas y nuevo marco de sostenibilidad del sistema',
  ],
  [
    /^Real Decreto-ley 13\/2022\b/,
    'Real Decreto-ley 13/2022, nuevo sistema de cotización de los autónomos',
  ],
  [
    /^Real Decreto-ley 8\/2023\b/,
    'Real Decreto-ley 8/2023, medidas frente a las consecuencias económicas y sociales de los conflictos en Ucrania y Oriente Próximo',
  ],
  [
    /^Real Decreto-ley 1\/2020\b/,
    'Real Decreto-ley 1/2020, revalorización y mantenimiento de las pensiones y prestaciones públicas',
  ],
  [
    /^Real Decreto-ley 29\/2012\b/,
    'Real Decreto-ley 29/2012, gestión y protección social del Sistema Especial para Empleados de Hogar',
  ],
  [
    /^Real Decreto-ley 9\/2024\b/,
    'Real Decreto-ley 9/2024, medidas urgentes en materia económica, tributaria, de transporte y de Seguridad Social',
  ],
  [
    /^Real Decreto-ley 20\/2011\b/,
    'Real Decreto-ley 20/2011, medidas urgentes presupuestarias, tributarias y financieras (déficit público)',
  ],
  [
    /^Real Decreto-ley 16\/2025\b/,
    'Real Decreto-ley 16/2025, prórroga de medidas de vulnerabilidad social y medidas urgentes tributarias y de Seguridad Social',
  ],
  [
    /^Decreto 3158\/1966\b/,
    'Decreto 3158/1966, Reglamento General de las prestaciones económicas del Régimen General de la Seguridad Social',
  ],
  [
    /^Orden de 13 de febrero de 1967\b/,
    'Orden de 13 de febrero de 1967, prestaciones de muerte y supervivencia del Régimen General',
  ],
  [
    /^Decreto 1646\/1972\b/,
    'Decreto 1646/1972, prestaciones del Régimen General de la Seguridad Social',
  ],
  [
    /^Real Decreto 416\/2026\b/,
    'Real Decreto 416/2026, jubilación flexible y compatibilidad de la pensión de jubilación con el trabajo',
  ],
  [
    /^Real Decreto 1191\/2012\b/,
    'Real Decreto 1191/2012, complemento de pensión para el alquiler de vivienda de las pensiones no contributivas',
  ],
  [
    /^Real Decreto 371\/2023\b/,
    'Real Decreto 371/2023, complemento económico del artículo 210.2 de la Ley General de la Seguridad Social',
  ],
  [
    /^Real Decreto 1799\/1985\b/,
    'Real Decreto 1799/1985, aplicación de la Ley 26/1985 a las pensiones de jubilación e invalidez permanente',
  ],
  [
    /^Real Decreto-ley 8\/2010\b/,
    'Real Decreto-ley 8/2010, medidas extraordinarias para la reducción del déficit público',
  ],
  [
    /^Real Decreto 900\/2018\b/,
    'Real Decreto 900/2018, porcentaje de la pensión de viudedad para pensionistas de 65 o más años',
  ],
  [
    /^Orden de 15 de abril de 1969\b/,
    'Orden de 15 de abril de 1969, prestaciones por invalidez del Régimen General',
  ],
  [
    /^Ley 21\/2021\b/,
    'Ley 21/2021, garantía del poder adquisitivo de las pensiones y refuerzo de la sostenibilidad del sistema',
  ],
  [
    /^Real Decreto-ley 3\/2004\b/,
    'Real Decreto-ley 3/2004, regulación del salario mínimo interprofesional (SMI) y aumento de su cuantía',
  ],
  [
    /^Real Decreto-ley 1\/2008\b/,
    'Real Decreto-ley 1/2008, Indicador Público de Renta de Efectos Múltiples (IPREM) para 2008',
  ],
  [
    /^Real Decreto-ley 19\/2020\b/,
    'Real Decreto-ley 19/2020, medidas complementarias para paliar los efectos del COVID-19',
  ],
  [
    /^Ley 26\/1985\b/,
    'Ley 26/1985, racionalización de la estructura y de la acción protectora de la Seguridad Social',
  ],
  [
    /^Real Decreto-ley 5\/2013\b/,
    'Real Decreto-ley 5/2013, continuidad de la vida laboral de los trabajadores de mayor edad y envejecimiento activo',
  ],
  [
    /^Ley 23\/2013\b/,
    'Ley 23/2013, Factor de Sostenibilidad e Índice de Revalorización del Sistema de Pensiones',
  ],
  [
    /^Real Decreto-ley 3\/2021\b/,
    'Real Decreto-ley 3/2021, reducción de la brecha de género en la Seguridad Social',
  ],
  [
    /^Real Decreto-ley 11\/2024\b/,
    'Real Decreto-ley 11/2024, compatibilidad de la pensión de jubilación con el trabajo',
  ],
  [
    /^Real Decreto-ley 18\/2019\b/,
    'Real Decreto-ley 18/2019, medidas tributarias, catastrales y de Seguridad Social',
  ],
  [
    /^Real Decreto-ley 1\/2025\b/,
    'Real Decreto-ley 1/2025, medidas urgentes económicas, de transporte y de Seguridad Social',
  ],
  [
    /^Real Decreto-ley 20\/2022\b/,
    'Real Decreto-ley 20/2022, respuesta a las consecuencias de la guerra de Ucrania y medidas de vulnerabilidad',
  ],
  [
    /^Real Decreto 1131\/2002\b/,
    'Real Decreto 1131/2002, Seguridad Social de los trabajadores contratados a tiempo parcial y jubilación parcial',
  ],
  [
    /^Real Decreto 241\/2026, de 25 de marzo$/,
    'Real Decreto 241/2026, limitación de la cuantía inicial y revalorización de las pensiones para 2026',
  ],
  [
    /^Real Decreto 316\/2025, de 15 de abril$/,
    'Real Decreto 316/2025, limitación de la cuantía inicial y revalorización de las pensiones para 2025',
  ],
  [
    /^Real Decreto-ley 3\/2026\b/,
    'Real Decreto-ley 3/2026, revalorización de las pensiones públicas y otras medidas urgentes de Seguridad Social',
  ],
  [/^Real Decreto 1071\/1984\b/, 'Real Decreto 1071/1984, invalidez permanente'],
];

export const TITULOS_CORTOS: readonly ReglaTitulo[] = [
  // Instituto Nacional de la Seguridad Social
  [
    /^Criterio de gestión 4\/2024\b/,
    'Criterio de gestión 4/2024, jubilación anticipada por encima de la pensión máxima',
  ],
  // Instituto Nacional de Estadística
  [
    /IPC290750\), aplicada al índice/,
    'Índice de Precios de Consumo (IPC), variación anual aplicada al índice general',
  ],
  [/IPC290750/, 'Índice de Precios de Consumo (IPC), variación anual'],
  [/^Índice de Precios de Consumo \(IPC\)/, 'Índice de Precios de Consumo (IPC), índice general'],
  [
    /^Estadística de Migraciones y Cambios de Residencia: saldos/,
    'estadística de migraciones y cambios de residencia',
  ],
  [
    /^Estadística de Migraciones y Cambios de Residencia/,
    'estadística de migraciones y cambios de residencia',
  ],
  [/^Estadística de Migraciones/, 'estadística de migraciones'],
  [/^Proyecciones de Población: tablas de mortalidad/, 'proyecciones de población, mortalidad'],
  [
    /^Proyecciones de Población: (?:flujos de )?(?:emigra|inmigra)/,
    'proyecciones de población, migraciones',
  ],
  [
    /^Proyecciones de Población: (?:indicador coyuntural|tasas de fecundidad)/,
    'proyecciones de población, fecundidad',
  ],
  [/^Proyecciones de Población: saldo migratorio/, 'proyecciones de población, saldo migratorio'],
  [
    /^Proyecciones de Población: tasa de dependencia/,
    'proyecciones de población, tasa de dependencia',
  ],
  [/^Proyecciones de Población 2026-2076/, 'proyecciones de población'],
  [/^Proyecciones de Población/, 'proyecciones de población'],
  [
    /^Población, tablas de mortalidad y defunciones/,
    'población y tablas de mortalidad (cálculo propio)',
  ],
  [
    /^Población \(tabla 59583\), tablas de mortalidad/,
    'población, tablas de mortalidad y defunciones (cálculo propio)',
  ],
  [
    /^Defunciones \(tabla 6547\), tablas de mortalidad/,
    'defunciones, tablas de mortalidad y población (cálculo propio)',
  ],
  [/^Encuesta Anual de Estructura Salarial/, 'Encuesta Anual de Estructura Salarial'],
  [/^Tablas de mortalidad: metodología/, 'tablas de mortalidad, metodología'],
  [/^Tablas de mortalidad/, 'tablas de mortalidad'],
  [/^Contabilidad Nacional Anual de España/, 'Contabilidad Nacional Anual de España'],
  [
    /^Encuesta de Condiciones de Vida: metodología/,
    'Encuesta de Condiciones de Vida (ECV), metodología',
  ],
  [
    /^Encuesta de Condiciones de Vida: tasa de riesgo/,
    'Encuesta de Condiciones de Vida (ECV), tasa de riesgo de pobreza',
  ],
  [/^Estadística Continua de Población/, 'Estadística Continua de Población'],
  [
    /^Encuesta de Condiciones de Vida: microdatos de (\d{4}) y (\d{4})/,
    (m) => `Encuesta de Condiciones de Vida (ECV), microdatos de ${m[1] ?? ''} y ${m[2] ?? ''}`,
  ],
  [
    /^Encuesta de Condiciones de Vida: microdatos de (\d{4})$/,
    (m) => `Encuesta de Condiciones de Vida (ECV), microdatos de ${m[1] ?? ''}`,
  ],
  [/^Encuesta Trimestral de Coste Laboral/, 'Encuesta Trimestral de Coste Laboral'],
  [/^Encuesta de Población Activa/, 'Encuesta de Población Activa'],
  [
    /^Indicador Coyuntural de Fecundidad|^Tasa global de fecundidad|^Tasas de fecundidad/,
    'indicadores de fecundidad',
  ],
  [/^Tasa bruta de natalidad/, 'tasa bruta de natalidad'],
  [/^Movimiento Natural de la Población/, 'Movimiento Natural de la Población, defunciones'],
  [/^Estimación del número de defunciones semanales/, 'estimación de defunciones semanales'],

  // Comisión Europea
  [
    /country fiche for (.+)$/,
    (m) => `Informe sobre el envejecimiento 2024, ficha de ${m[1] ?? 'país'}`,
  ],
  [/country fiche: Spain/i, () => 'Informe sobre el envejecimiento 2024, ficha de España'],
  [/Ageing Report.*Statistical annex/, 'Informe sobre el envejecimiento 2024'],
  [/Ageing Report/i, 'Informe sobre el envejecimiento 2024'],

  // Eurostat
  [
    /Statistics Explained, glosario: Classification of the functions of government/,
    'glosario de la clasificación de las funciones de las Administraciones Públicas (COFOG)',
  ],
  [/Statistics Explained, glosario: At-risk-of-poverty/, 'glosario, tasa de riesgo de pobreza'],
  [
    /Statistics Explained, glosario: Equivalised disposable income/,
    'glosario, renta disponible equivalente',
  ],
  [
    /Statistics Explained, glosario: General government sector|Glossary: General government sector/,
    'glosario, sector de las Administraciones Públicas',
  ],
  [/Glossary: Government debt/, 'glosario, deuda pública'],
  [
    /Statistics Explained: Government expenditure on general public services/,
    'gasto de las Administraciones Públicas en servicios públicos generales',
  ],
  [
    /General government expenditure by function \(COFOG\).*metadatos/,
    'gasto de las Administraciones Públicas por función (COFOG), metodología',
  ],
  [
    /General government expenditure by function \(COFOG\)/,
    'gasto de las Administraciones Públicas por función (COFOG)',
  ],
  [/gov_10a_taxag.*metadatos/, 'agregados de impuestos de las cuentas nacionales, metodología'],
  [/gov_10a_taxag/, 'agregados de impuestos de las cuentas nacionales'],
  [
    /gov_10a_main.*(?:metadatos|ESMS)/,
    'ingresos, gastos y principales agregados de las Administraciones Públicas, metodología',
  ],
  [/gov_10a_main/, 'ingresos, gastos y principales agregados de las Administraciones Públicas'],
  [
    /Eurostat: spr_exp_func, ilc_peps01n, lfsi_emp_a y lfsi_dwl_a/,
    'gasto social, pobreza y empleo',
  ],
  [/spr_exp_func/, 'gasto en prestaciones sociales por función'],
  [/ilc_li02/, 'tasa de riesgo de pobreza por umbral, edad y sexo'],
  [/ilc_li45/, 'riesgo de pobreza tras los gastos de vivienda'],
  [/ilc_li22b/, 'riesgo de pobreza con umbral anclado en 2008'],
  [/ilc_li22\b/, 'riesgo de pobreza con umbral anclado en 2019'],
  [/ilc_di03/, 'renta media y mediana por edad y sexo'],
  [/ilc_pnp2|glosario: Relative median income ratio/, 'cociente de renta mediana de mayores'],
  [
    /Encuesta de Condiciones de Vida: renta por persona/,
    'Encuesta de Condiciones de Vida (ECV), renta por edad',
  ],
  [
    /^Glossary: At risk of poverty or social exclusion/,
    'definición de riesgo de pobreza o exclusión social (AROPE)',
  ],
  [/^Glossary: At-risk-of-poverty rate/, 'definición de la tasa de riesgo de pobreza'],
  [/^Glossary: Equivalised disposable income/, 'definición de renta equivalente'],
  [/ilc_peps01n/, 'personas en riesgo de pobreza o exclusión social por edad y sexo'],
  [/ilc_sieusilc/, 'Encuesta de Condiciones de Vida (EU-SILC), metodología'],
  [/lfsi_dwl_a/, 'duración de la vida laboral'],
  [/lfsi_emp_a/, 'empleo y población activa por sexo y edad'],
  [/nama_10_gdp/, 'producto interior bruto y sus componentes'],
  [/proj_25ndbi/, 'proyecciones de población, balances demográficos'],
  [/proj_25nalexp/, 'proyecciones de población, esperanza de vida'],
  [/proj_25naasfr/, 'proyecciones de población, fecundidad por edad'],
  [/proj_25nanmig/, 'proyecciones de población, migración neta'],
  [/proj_25np/, 'proyecciones de población por edad y sexo'],
  [/demo_pjan/, 'población a 1 de enero por edad y sexo'],
  [/irt_lt_mcby_a/, 'tipos de interés a largo plazo'],
  [/^Defunciones (?:por edad|del año por edad)/, 'defunciones por edad y sexo'],
  [
    /^ESSPROS Manual/,
    'Sistema Europeo de Estadísticas Integradas de Protección Social (ESSPROS), manual',
  ],
  [/^European system of accounts: ESA 2010/, 'Sistema Europeo de Cuentas (SEC 2010)'],

  // OCDE
  [/Pensions at a Glance 2025/, 'Pensions at a Glance 2025'],
  [/Pensions at a Glance: flujo SDMX DSD_PAG@DF_PAG/, 'Pensions at a Glance, indicadores'],
  [
    /Pensions at a Glance: definición del flujo SDMX DSD_PAG@DF_PRR/,
    'Pensions at a Glance, tasas de reemplazo',
  ],
  [/^OECD Economic Surveys: Spain 2025/, 'Estudio económico de España 2025'],

  // Seguridad Social y ministerios
  [
    /^Estadísticas de pensiones: pensiones contributivas en vigor/,
    'estadísticas de pensiones contributivas en vigor',
  ],
  [/^Jubilación ordinaria\. Requisitos/, 'jubilación ordinaria, requisitos'],
  [
    /^Liquidación del presupuesto del Sistema de la Seguridad Social/,
    'liquidación del presupuesto del sistema',
  ],
  [
    /^Resumen Ejecución del Presupuesto de la Seguridad Social/,
    'ejecución del presupuesto del sistema',
  ],
  [
    /^Afiliados medios en alta por regímenes|^Afiliados medios totales|^PX-Web Afiliados en alta laboral|^Afiliados último día|^Notas explicativas referentes a los PX-Web/,
    'afiliados en alta laboral',
  ],
  [/^Estadística de Bases de Cotización/, 'estadística de bases de cotización'],
  [
    /^Principales Series del Ministerio de Trabajo/,
    'estadística de afiliados y pensiones contributivas',
  ],
  [/^Nota metodológica de bases de cotización/, 'bases de cotización, nota metodológica'],
  [/^Pensionistas: serie histórica/, 'serie histórica de pensionistas y pensiones'],
  [/^Altas y bajas de pensiones contributivas/, 'altas y bajas de pensiones contributivas'],
  [
    /^Pensiones contributivas en vigor con complemento por mínimos/,
    'pensiones contributivas con complemento por mínimos',
  ],
  [/^Pensiones contributivas en vigor/, 'pensiones contributivas en vigor'],
  [
    /^Pensiones contributivas del Sistema de la Seguridad Social en vigor a 1 de octubre de 2026/,
    'pensiones contributivas con complementos por brecha de género y maternidad',
  ],
  [
    /^Fondo de Reserva de la Seguridad Social/,
    'informes anuales del Fondo de Reserva a las Cortes Generales',
  ],
  [/^¿Qué gastos no contributivos financia/, 'gastos no contributivos que financia el sistema'],
  [
    /^Pensiones Contributivas del Sistema de la Seguridad Social \(PEN\)|^Principales Series: Pensiones Contributivas/,
    'estadística de pensiones contributivas',
  ],
  [
    /^Afiliación de Trabajadores al Sistema de la Seguridad Social \(AFI\)|^Principales Series: Afiliación/,
    'estadística de afiliación',
  ],
  [
    /^Boletín de Estadísticas Laborales: PEN-31/,
    'Boletín de Estadísticas Laborales, cuantías máxima y mínima de las pensiones',
  ],
  [
    /^Boletín de Estadísticas Laborales|^Anuario de Estadísticas del MITES/,
    'estadística de pensiones contributivas',
  ],
  [
    /^Anexo al informe económico-financiero a los presupuestos de la Seguridad Social de 2021/,
    'presupuestos de la Seguridad Social de 2021, bases de cotización',
  ],
  [/^Estadísticas de ejecución del presupuesto del Estado/, 'ejecución del presupuesto del Estado'],
  [
    /^Declaración sobre la Cuenta General del Estado/,
    'declaración sobre la Cuenta General del Estado de 2023',
  ],
  [
    /^Boletín Estadístico, cuadro [\d.]+: cuantía media de las pensiones en vigor/,
    'Boletín Estadístico, cuantía media de las pensiones en vigor',
  ],
  [/^Boletín Estadístico: Deuda PDE/, 'deuda de la Administración de la Seguridad Social'],
  [
    /^Guía resumen de aplicación de las pensiones no contributivas.*año (\d{4})/,
    (m) => `guía de aplicación de las pensiones no contributivas, año ${m[1] ?? ''}`,
  ],
  [
    /^Perfil del pensionista de pensiones no contributivas/,
    'perfil del pensionista de pensiones no contributivas',
  ],
  [/^Informe de evolución de las nóminas/, 'nóminas de pensiones no contributivas'],

  // Otros organismos y documentos
  [/^Orange rapport 2025/, 'Orange rapport 2025, informe anual del sistema de pensiones sueco'],
  [
    /^Social Security: Selected Findings of the 2026 Annual Report/,
    'Social Security, conclusiones del informe anual de 2026',
  ],
  [/^Actuarial Report \(32nd\)/, 'Actuarial Report on the Canada Pension Plan (32nd)'],
  [/^33rd Actuarial Report/, 'Actuarial Report on the Canada Pension Plan (33rd)'],
  [
    /^Evolução Orçamental da Segurança Social/,
    'Evolução Orçamental da Segurança Social e da CGA em 2025',
  ],
  [
    /^Garvey, A\. M\..*Public Money & Management/,
    '«Transforming the supplementary table on pension liabilities (Table 29) into an actuarial balance sheet» (2023)',
  ],
  [/^Garvey, A\. M\./, 'documento de trabajo «From “Table 29” to the actuarial balance sheet»'],
  [
    /^Una visión actuarial del sistema de pensiones/,
    'Una visión actuarial del sistema de pensiones de jubilación español',
  ],
  [
    /^Il Bilancio del Sistema Previdenziale italiano/,
    'Il Bilancio del Sistema Previdenziale italiano, XIII Rapporto',
  ],
  [/^Rentenversicherung in Zeitreihen 2026/, 'Rentenversicherung in Zeitreihen 2026'],
  [/^¿Quién paga la factura de las pensiones\?/, '¿Quién paga la factura de las pensiones?'],
  [/^Il calcolo della pensione/, 'Il calcolo della pensione'],
  [/^CPP Investments, Fiscal 2026 Annual Report/, 'informe anual del ejercicio 2026'],
  [
    /^Annual Health, Labour and Welfare Report/,
    'Annual Health, Labour and Welfare Report, sistema de pensiones',
  ],
  [/^Life expectancy coefficient/, 'Life expectancy coefficient'],
  [/^Defence Expenditure of NATO Countries/, 'gasto en defensa de los países miembros'],
  [
    /^Nicht beitragsgedeckte Leistungen/,
    'prestaciones no cubiertas por cotizaciones en el seguro de pensiones alemán',
  ],
  [
    /^Pension Reform: Issues and Prospects for Non-Financial Defined Contribution/,
    'Pension Reform: Issues and Prospects for Non-Financial Defined Contribution Schemes',
  ],
  [/^The ABCs of NDCs/, 'The ABCs of NDCs'],

  [/^Import@ss: Informe de bases de cotización/, 'informe de bases de cotización de Import@ss'],

  // Elaboración propia
  [/^M1 · /, 'modelo demográfico (M1)'],
  [/^M2 · /, 'modelo de cotizantes y bases de cotización (M2)'],
  [/^M3 · /, 'modelo de pensiones contributivas en vigor (M3)'],
  [/^M4 · /, 'modelo financiero del sistema (M4)'],
  [/^M7b · /, 'modelo de cobrado frente a cotizado, cohorte de 2001 (M7b)'],
  [/^M7 · /, 'modelo de cobrado frente a cotizado (M7)'],
  [/^Ejemplos de cálculo de la página/, 'ejemplos ilustrativos de cálculo'],
  [
    /^Perfiles ilustrativos de carrera de cotización/,
    'perfiles ilustrativos de carrera de cotización',
  ],
];
