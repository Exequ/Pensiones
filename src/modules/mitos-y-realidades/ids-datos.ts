/**
 * Identificadores de /data y de sus series que usa la página «Mitos y realidades». Solo
 * identificadores (algunos llevan cifras, porque así los nombra la fuente): ningún texto visible.
 */

/** Fichero de /data del Ageing Report 2024. */
export const ARCHIVO_AGEING = 'demografia/ageing-report-2024-espana.json';

/** Series del Ageing Report 2024 (`ageing-report-2024-espana`). */
export const AGEING = {
  dependenciaMayores: 'ageing-report-2024-ii-1-59',
  dependenciaEconomicaMayores: 'ageing-report-2024-ii-1-62',
  gastoPensiones: 'ageing-report-2024-ii-1-64',
  balance: 'ageing-report-2024-ii-1-74',
  apoyo: 'ageing-report-2024-ii-1-84',
} as const;

/** Datos sueltos de la disposición adicional segunda del RDL 2/2023 (`mei-reglas`). */
export const DA2 = {
  tope: 'da2-rdl-2023-tope-gasto-pct-pib',
  impacto: 'da2-rdl-2023-impacto-medidas-referencia',
  fraccion: 'da2-rdl-2023-aumento-mei-decimas-del-exceso',
} as const;

/** Series y datos de la OCDE (`ocde-espana`). */
export const OCDE = {
  edadSalidaHombres: 'elmea-hombres-z-z-y',
  edadSalidaMujeres: 'elmea-mujeres-z-z-y',
  edadActualHombres: 'crplf22-hombres-z-z-y-2024',
  gastoPublico: 'pep-no-aplica-z-z-pt-b1gq',
  gastoProyectado: 'ppep-no-aplica-z-z-pt-b1gq',
  riquezaPensiones: 'gpw100-hombres-z-z-fctr-wg-sal-g-i-inc-2024',
  pobrezaMayores: 'oaip-total-y-ge66-z-pt-pop-sex-age',
  pobrezaMayoresHombres: 'oaip-hombres-y-ge66-z-pt-pop-sex-age',
  pobrezaMayoresMujeres: 'oaip-mujeres-y-ge66-z-pt-pop-sex-age',
} as const;

/** Tasas de reposición teóricas de la OCDE (hombres; las de mujeres coinciden en /data). */
export const REPOSICION = {
  bruta: [
    { nivel: '50', id: 'gprr50-hombres-z-m-pt-earn-g-pre-ret-inc-2024' },
    { nivel: '100', id: 'gprr100-hombres-z-m-pt-earn-g-pre-ret-inc-2024' },
    { nivel: '200', id: 'gprr200-hombres-z-m-pt-earn-g-pre-ret-inc-2024' },
  ],
  neta: [
    { nivel: '50', id: 'nprr50-hombres-z-m-pt-earn-n-pre-ret-inc-2024' },
    { nivel: '100', id: 'nprr100-hombres-z-m-pt-earn-n-pre-ret-inc-2024' },
    { nivel: '200', id: 'nprr200-hombres-z-m-pt-earn-n-pre-ret-inc-2024' },
  ],
} as const;

/** Supuestos de la OCDE (`ocde-supuestos-reposicion`) que se citan como definición. */
export const SUPUESTOS_REPOSICION = [
  'ocde-pag-2025-carrera-completa',
  'ocde-pag-2025-salario-medio-definicion',
  'ocde-pag-2025-tasa-neta-definicion',
] as const;

/** Cocientes empíricos de `contraste-espana`: mismo numerador y cuatro denominadores. */
export const COCIENTES_EN_VIGOR = [
  'pension-vigor-sobre-salario-eaes',
  'pension-vigor-sobre-salario-etcl-x12',
  'pension-vigor-sobre-salario-cn-puesto',
  'pension-vigor-sobre-salario-base-media-x12',
] as const;
export const COCIENTES_ALTAS = [
  'pension-altas-sobre-salario-eaes',
  'pension-altas-sobre-salario-etcl-x12',
  'pension-altas-sobre-salario-cn-puesto',
  'pension-altas-sobre-salario-base-media-x12',
] as const;

/** Cifras y series de `contraste-espana`. */
export const CONTRASTE_MITOS = {
  gastoContributivas: 'gasto-pensiones-contributivas-sobre-pib',
  mesesCarreraCompleta: 'meses-carrera-completa-desde-22-hasta-65',
} as const;

/** Series de Eurostat (`eurostat-espana`) y filtro de la tabla `eurostat-indicadores`. */
export const EUROSTAT = {
  pobrezaMayores: 'pobreza-o-exclusion-total-y-ge65-pc',
  gastoVejezSupervivencia: 'gasto-old-srv',
  unidadPib: 'PC_GDP',
  paisEspana: 'ESP',
  paisUnion: 'EU27',
} as const;

/** Series de las pensiones mínimas y de la PNC. */
export const PENSIONES_MINIMAS = {
  /** Sufijo del id de la mínima de jubilación a los 65 sin cónyuge a cargo (`AAAA-jub65-unipersonal`). */
  sufijoJubilacion: '-jub65-unipersonal',
} as const;

/** Series de demografía. */
export const DEMOGRAFIA = {
  icfObservado: 'icf-ambas',
  icfProyectado: 'icf-proyectado',
  dependenciaIne: 'tasa-dependencia-proyectada',
  dependenciaEuropop: 'europop2025-olddep1',
  saldoMigratorio: 'saldo-exterior-ambos-publicado-emcr',
} as const;

/** Regla vigente de revalorización (`revalorizacion-regla`). */
export const REGLA_REVALORIZACION = {
  ultimoMes: '2024-ultimo-mes-medicion',
  meses: '2024-meses-medicion',
  suelo: '2024-suelo',
} as const;

/** Datos sueltos de `gastos-impropios` y préstamos del Estado. */
export const IMPROPIOS = {
  transferenciaPrevista: 'transferencia-prevista-pge-2021',
  deficitEstimado: 'deficit-estimado-2023',
} as const;

export const PRESTAMOS = { importeMaximo2021: '2021-importe-maximo' } as const;

/** Nivel de renta de la tasa de reposición de la OCDE igual al salario medio (código de la medida). */
export const NIVEL_SALARIO_MEDIO = '100';

/** Rótulo breve de cada denominador de los cocientes de `contraste-espana` (por sufijo del id). */
export const ROTULO_SALARIO: readonly { readonly sufijo: string; readonly rotulo: string }[] = [
  { sufijo: 'eaes', rotulo: 'Salario (Encuesta de Estructura Salarial)' },
  { sufijo: 'etcl-x12', rotulo: 'Coste salarial (Encuesta de Coste Laboral)' },
  { sufijo: 'cn-puesto', rotulo: 'Remuneración (Contabilidad Nacional)' },
  { sufijo: 'base-media-x12', rotulo: 'Base media de cotización' },
];

/** Series de los ficheros de pobreza por edad (fase R11): Eurostat (`eurostat-pobreza-edad`) e INE (`ine-ecv-pobreza-edad`). */
export const POBREZA_EDAD = {
  eurostatMayoresEspana: 'riesgo-pobreza-ge65-es',
  eurostatMayoresUnion: 'riesgo-pobreza-ge65-ue27',
  eurostatTotalEspana: 'riesgo-pobreza-total-es',
  eurostatTotalUnion: 'riesgo-pobreza-total-ue27',
  ineMayores: 'riesgo-pobreza-ge65-sin-alquiler',
  ineTotal: 'riesgo-pobreza-total-sin-alquiler',
  ineMayoresConAlquiler: 'riesgo-pobreza-ge65-con-alquiler',
} as const;

/** Datos del fichero `garvey-balance-actuarial` (fase R11). */
export const GARVEY = {
  articulo: 'articulo-2023',
  /** Años de las tablas de los autores; cada uno tiene su relación y su indicador. */
  anios: [2014, 2015, 2017, 2018],
  ratio: 'ratio-cotizantes-pensionistas-',
  solvencia: 'indicador-solvencia-',
  crecimientoCompromisos: 'crecimiento-compromisos',
  crecimientoActivos: 'crecimiento-activos',
  descuentoNominal: 'descuento-nominal-2018',
  descuentoReal: 'descuento-real-2018',
  /** Indicador según la subida anual de las pensiones en curso (parte del id). */
  sensibilidad: 'solvencia-2018-revalorizacion-',
  subidas: ['0-25', '0-5', '1', '2'],
  subidaPrincipal: '1',
  subidaAlternativa: '2',
  periodoSupuestos: 'periodo-y-supuestos',
  descuento: 'tipo-de-descuento',
  definicionIndicador: 'definicion-indicador-solvencia',
  criterioSolvencia: 'criterio-solvencia',
} as const;

/** Serie de `relacion-afiliados-pensiones` con la que se contrasta la de los autores (fase MT2). */
export const AFILIADOS_POR_PENSIONISTA = 'afiliados-diciembre-por-pensionista';

/** Datos del fichero `ocde-estudio-espana-2025-pensiones` (fase R11). */
export const OCDE_ESTUDIO = {
  brecha: 'brecha-gasto-cotizaciones',
  cobertura: 'cobertura-con-cotizaciones',
  transferenciasAntes: 'transferencias-tesoro-2019',
  transferenciasDespues: 'transferencias-tesoro-2024',
  figura: 'figura-financiacion-pensiones',
  advertencia: 'advertencia-prioridades',
} as const;

/**
 * Conceptos de cotización de la ejecución del presupuesto (rótulos de la fuente) que la variante de la
 * ratio necesaria resta de las cotizaciones sociales (fase RM2).
 */
export const CONCEPTOS_COTIZACION = {
  mei: 'MECANISMO DE EQUIDAD INTERGENERACIONAL',
  accidentes: 'ACCIDENTES TRABAJO ENFERMEDADES PROFESIONALES',
  ceseActividad: 'CESE ACTIVIDAD TRABAJADORES AUTÓNOMOS',
} as const;

/**
 * Filas de gasto de la ejecución del presupuesto de la Seguridad Social que entran en la brecha
 * contributiva y en el gasto no contributivo (fase RM2b). Son los rótulos de la fuente.
 */
export const CONCEPTOS_GASTO_BRECHA = {
  incapacidadTemporal: 'INCAPACIDAD TEMPORAL',
  subsidiosYOtras: 'SUMA DE SUBSIDIOS Y OTRAS PRESTACIONES',
  ceseActividad: [
    'PRESTACIÓN + CUOTAS CESE ACTIVIDAD (*)',
    'PRESTACIÓN + CUOTAS CESE ACTIVIDAD DERIVADO DANA 2024',
  ],
  totalNoContributivo: 'TOTAL',
  pensionesNoContributivasYMinimos:
    'SUMA DE PENSIONES NO CONTR. Y COMPL. A MÍNIMOS DE PENSIONES CONTR.',
} as const;

/**
 * Filas de la ejecución con las que se cubre la parte de la brecha de la Seguridad Social que no cubren
 * las transferencias del Estado (fase RM). Son los rótulos de la fuente.
 */
export const CONCEPTOS_RESTO_BRECHA = {
  pasivosFinancieros: '9. PASIVOS FINANCIEROS',
  otrosIngresosPropios: [
    '3. TASAS Y OTROS INGRESOS',
    '5. INGRESOS PATRIMONIALES',
    'SUMA DE OPERACIONES DE CAPITAL',
    '8. ACTIVOS FINANCIEROS',
  ],
  transferenciasCorrientes: '4. TRANSFERENCIAS CORRIENTES',
  transferenciasEstado: 'DEL ESTADO Y ORG.AUTÓNOMOS',
  otrasTransferenciasPagadas: 'SUMA DE OTRAS TRANSFERENCIAS CORRIENTES',
  activosFinancieros: '8. ACTIVOS FINANCIEROS',
  gastosGestion: [
    '1. GASTOS DE PERSONAL',
    '2. GASTOS CORRIENTES BIENES Y SERVICIOS',
    '3. GASTOS FINANCIEROS',
    'SUMA DE OPERACIONES DE CAPITAL',
  ],
  totalIngresos: 'TOTAL INGRESOS',
  totalGastos: 'TOTAL GASTOS',
} as const;

/** Datos de Clases Pasivas (IGAE) y de la brecha de EsadeEcPol (fase RM2b). */
export const CLASES_PASIVAS = {
  pensiones: 'pensiones-clases-pasivas-2025',
  cuota: 'cuota-derechos-pasivos-2025',
} as const;
export const ESADE = {
  brechaMillones: 'brecha-2025-millones',
  brechaPib: 'brecha-2025-pib',
  iss: 'iss-2025-millones',
  complementosGenero: 'complementos-maternidad-brecha-genero-2025-millones',
  cotizacionesClasesPasivasPib: 'cotizaciones-clases-pasivas-2025-pib',
  itOtrasGestionPib: 'it-otras-gestion-2025-pib',
  otrosIngresosPib: 'otros-ingresos-propios-2025-pib',
} as const;
export const TRLGSS_FINANCIACION = {
  noContributiva: 'no-contributiva-aportaciones-estado',
  minimos: 'naturaleza-no-contributiva-minimos',
} as const;

/**
 * Grupos de edad (parte del id de las series; fase MT1): los del INE que cubren toda la población, de
 * menor a mayor edad (`ine-ecv-pobreza-grupos-edad`), los dos tramos de los mayores en Eurostat
 * (`eurostat-pobreza-tramos-mayores`) y los de la vivienda (`ine-ecv-vivienda-propia-edad`). Su nombre
 * sale del título de cada serie.
 */
export const GRUPOS_POBREZA = ['menos16', 'e16-29', 'e30-44', 'e45-64', 'ge65'] as const;
export const TRAMOS_MAYORES = ['e65-74', 'ge75'] as const;
export const GRUPOS_VIVIENDA = ['e16-29', 'e30-44', 'e45-64', 'ge65'] as const;

/** Umbrales (% de la mediana) y grupos de `eurostat-pobreza-sensibilidad` (fase MT2). */
export const UMBRALES_POBREZA = [40, 50, 60, 70] as const;
export const UMBRAL_HABITUAL = 60;
export const GRUPOS_SENSIBILIDAD = {
  mayores: 'ge65',
  masMayores: 'ge75',
  todas: 'total',
  menores: 'menos18',
} as const;
export const TRAS_VIVIENDA = 'riesgo-pobreza-tras-vivienda';

/** Series de `eurostat-renta-mediana-mayores` (fase MT2). */
export const RENTA_MEDIANA = {
  todas: 'renta-mediana-total-es',
  mayores: 'renta-mediana-ge65-es',
  masMayores: 'renta-mediana-ge75-es',
} as const;

/** Escalas, umbrales y grupos de `ine-ecv-pobreza-escalas` (fase MT2). */
export const ESCALAS_POBREZA = [
  { id: 'ocde-modificada', nombre: 'OCDE modificada' },
  { id: 'raiz', nombre: 'Raíz cuadrada' },
  { id: 'por-persona', nombre: 'Por persona' },
] as const;
export const UMBRALES_ESCALAS = [60, 50] as const;
export const GRUPOS_ESCALAS = [
  'menos16',
  'e16-29',
  'e30-44',
  'e45-64',
  'ge65',
  'e65-74',
  'ge75',
  'total',
] as const;

/** Datos de `medidas-pobreza-mayores` (fase MT2), por organismo y rasgo. */
export const MEDIDAS_POBREZA = {
  eurostat: {
    situaciones: 'eurostat-situaciones',
    umbral: 'eurostat-umbral',
    escala: 'eurostat-escala',
  },
  ocde: {
    situaciones: 'ocde-situaciones',
    umbral: 'ocde-umbral',
    escala: 'ocde-escala',
    edad: 'ocde-edad',
  },
} as const;

/** Series de `pension-y-salario-medios` (fase MT1). */
export const MEDIOS = {
  pension: 'pension-media-en-vigor',
  altas: 'pension-media-altas',
  bajas: 'pension-media-bajas',
  salario: 'salario-medio',
  ipc: 'ipc-medio',
} as const;

/** Datos de `revalorizacion-2021-compensacion` (fase MT1). */
export const DESVIACION_2021 = {
  ley: 'garantia-ley-2021',
  compensado: 'ipc-medio-compensado-2021',
  diferencia: 'diferencia-2021',
  consolidacion: 'consolidacion-2022',
} as const;

/** Datos de `revalorizacion-2018-compensacion` (fase MT2). */
export const DESVIACION_2018 = {
  adicional: 'incremento-adicional-2018',
  compensado: 'ipc-medio-compensado-2018',
  pagoUnico: 'pago-unico-2018',
} as const;

/** Datos de `revalorizacion-2013-tramos` (fase MT2). */
export const TRAMOS_2013 = {
  incremento: 'incremento-hasta-umbral-2013',
  umbral: 'umbral-mensual-2013',
} as const;

/** Años desde los que se repite la comparación de la revalorización con los precios (fase MT2). */
export const PARTIDAS_REVALORIZACION = [2011, 2012, 2014] as const;
