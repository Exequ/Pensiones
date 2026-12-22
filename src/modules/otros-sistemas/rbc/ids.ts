/**
 * Qué partidas del fichero data/internacional/brecha-contributiva-paises.json forman las cotizaciones
 * y el gasto contributivo de cada país (fase RBC). Son identificadores de datos, no cifras.
 */

export interface Seleccion {
  readonly sumar: readonly string[];
  readonly restar?: readonly string[];
}

export interface PerimetroPais {
  /** Código ISO 3 (el de `paises.ts`). */
  readonly pais: string;
  readonly cotizaciones: Seleccion;
  readonly gasto: Seleccion;
  /** PIB del mismo año y moneda. */
  readonly pib: string;
}

/** Perímetro más parecido al español en cada país (España primero). */
export const PERIMETROS: readonly PerimetroPais[] = [
  {
    pais: 'ESP',
    cotizaciones: { sumar: ['es-cotizaciones-2025'] },
    gasto: { sumar: ['es-gasto-2025'] },
    pib: 'es-pib-2025',
  },
  {
    pais: 'ITA',
    cotizaciones: { sumar: ['it-cotizaciones-2024'] },
    gasto: {
      sumar: ['it-gasto-publicado-2024'],
      restar: ['it-integraciones-minimo-2024', 'it-maggiorazioni-2024'],
    },
    pib: 'it-pib-2024',
  },
  {
    pais: 'PRT',
    cotizaciones: { sumar: ['pt-ss-cotizaciones-2025', 'pt-cga-cotizaciones-2025'] },
    gasto: {
      sumar: [
        'pt-ss-pensiones-contributivas-2025',
        'pt-cga-pensiones-contributivas-2025',
        'pt-desempleo-2025',
        'pt-enfermedad-2025',
        'pt-parentalidad-2025',
        'pt-formacion-2025',
      ],
    },
    pib: 'pt-pib-2025',
  },
  {
    pais: 'DEU',
    cotizaciones: { sumar: ['de-cotizaciones-2025'] },
    gasto: { sumar: ['de-gasto-total-2025'], restar: ['de-gasto-administracion-2025'] },
    pib: 'de-pib-2025',
  },
  {
    pais: 'SWE',
    cotizaciones: { sumar: ['se-cotizaciones-2025'] },
    gasto: { sumar: ['se-gasto-2025'] },
    pib: 'se-pib-2025',
  },
];

export interface VariantePerimetro {
  readonly pais: string;
  readonly variante: string;
  readonly cotizaciones?: Seleccion;
  readonly gasto?: Seleccion;
}

/** Otras delimitaciones con las que cambia el resultado (desplegable «Qué entra en cada país»). */
export const VARIANTES: readonly VariantePerimetro[] = [
  {
    pais: 'ITA',
    variante: 'Gasto tal como lo publica la fuente, con las integraciones al mínimo',
    gasto: { sumar: ['it-gasto-publicado-2024'] },
  },
  {
    pais: 'PRT',
    variante: 'Solo pensiones en el gasto (las cotizaciones financian también desempleo y otras)',
    gasto: { sumar: ['pt-ss-pensiones-contributivas-2025', 'pt-cga-pensiones-contributivas-2025'] },
  },
  {
    pais: 'DEU',
    variante: 'Sin las cotizaciones del Estado federal por crianza de hijos',
    cotizaciones: {
      sumar: ['de-cotizaciones-2025'],
      restar: ['de-cotizacion-federal-crianza-2025'],
    },
  },
  {
    pais: 'DEU',
    variante: 'Sin la parte de la cotización sanitaria de los pensionistas en el gasto',
    gasto: {
      sumar: ['de-gasto-total-2025'],
      restar: ['de-gasto-administracion-2025', 'de-gasto-sanidad-pensionistas-2025'],
    },
  },
  {
    pais: 'SWE',
    variante: 'Sin las cotizaciones que paga el Estado',
    cotizaciones: { sumar: ['se-cotizaciones-2025'], restar: ['se-cotizacion-estatal-2025'] },
  },
];

/** Gasto en pensiones y saldo del sistema en 2022 y 2050 según el Ageing Report 2024. */
export const AGEING = (['es', 'it', 'pt', 'de', 'se'] as const).map((p) => ({
  pais: { es: 'ESP', it: 'ITA', pt: 'PRT', de: 'DEU', se: 'SWE' }[p],
  gasto2022: `ar-gasto-${p}-2022`,
  gasto2050: `ar-gasto-${p}-2050`,
  saldo2022: `ar-saldo-${p}-2022`,
  saldo2050: `ar-saldo-${p}-2050`,
}));

/** Frases del mecanismo de ajuste de cada sistema, en orden. */
export const MECANISMOS: readonly { readonly pais: string; readonly ids: readonly string[] }[] = [
  { pais: 'ESP', ids: ['mec-es-tipo', 'mec-es-clausula'] },
  { pais: 'ITA', ids: ['mec-it-tipo', 'mec-it-edad'] },
  { pais: 'PRT', ids: ['mec-pt-revalorizacion', 'mec-pt-factor', 'mec-pt-edad'] },
  { pais: 'DEU', ids: ['mec-de-equilibrio', 'mec-de-tipo'] },
  { pais: 'SWE', ids: ['mec-se-equilibrio', 'mec-se-edad'] },
];

/** Cifras que publica cada fuente con su propia delimitación (frases atribuidas). */
export const PUBLICADOS = [
  'it-saldo-publicado-2024',
  'it-integraciones-minimo-2024',
  'it-maggiorazioni-2024',
  'it-gias-funcionarios-2024',
  'it-contributo-stato-2024',
  'pt-saldo-previsional-publicado-2025',
  'pt-cga-aportacion-estado-2025',
  'de-subvencion-federal-2025',
  'de-subvencion-federal-adicional-2025',
  'de-cotizacion-federal-crianza-2025',
  'de-wd-subvenciones-2025',
  'de-wd-nbl-estricta-2025',
  'de-wd-nbl-amplia-2025',
  'se-cotizacion-estatal-2025',
  'se-cotizacion-general-compensada',
  'se-fondos-ap',
  'se-garantia-fuera',
] as const;
