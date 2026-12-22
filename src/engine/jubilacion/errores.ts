/** Errores propios del motor de jubilación. */

/** La regla existe en la ley pero el motor no la implementa (véase `LIMITACIONES`). */
export class NoImplementada extends Error {
  readonly regla: string;
  constructor(regla: string, motivo: string) {
    super(`No implementada: ${regla}. ${motivo}`);
    this.name = 'NoImplementada';
    this.regla = regla;
  }
}

/** Falta un dato de /data (o del escenario) que el cálculo necesita; nunca se inventa. */
export class DatoNoDisponible extends Error {
  constructor(mensaje: string) {
    super(`Dato no disponible: ${mensaje}`);
    this.name = 'DatoNoDisponible';
  }
}

/** Reglas de la ley que el motor no calcula, con el motivo. Se muestran en docs/MOTOR_JUBILACION.md. */
export const LIMITACIONES: readonly { readonly regla: string; readonly motivo: string }[] = [
  {
    regla: 'Hechos causantes anteriores a 2013 (escala de porcentajes por años)',
    motivo: 'La escala anterior a 2013 no se ha incorporado a los datos de la web.',
  },
  {
    regla: 'Jubilaciones anticipadas y demora con hechos causantes anteriores a 2022',
    motivo:
      'Los cuadros de coeficientes de la web son los de la Ley 21/2021 (en vigor desde 2022).',
  },
  {
    regla:
      'Jubilación anticipada por actividades penosas, discapacidad o mutualistas (arts. 206, 206 bis; DT 4.ª.2)',
    motivo:
      'Coeficientes reductores de la edad por actividad: no recogidos en los datos de la web.',
  },
  {
    regla:
      'Jubilación activa con pensión causada antes de la entrada en vigor de su redacción vigente y jubilación flexible con inicio de la actividad antes de la entrada en vigor del reglamento vigente',
    motivo:
      'Rigen redacciones anteriores (en la activa, otra cuantía de la pensión compatible; en la flexible, un reglamento hoy derogado) que no se han incorporado a los datos de la web: el motor lo avisa y no calcula.',
  },
  {
    regla:
      'Jubilación activa y flexible: evolución de la compatibilidad después del primer cálculo (revalorización, cambios de jornada, cese y recálculo de la base reguladora de la anticipada)',
    motivo:
      'El motor calcula la pensión compatible al inicio de la situación; no simula los años siguientes ni la jubilación flexible tras una anticipada, ni verifica el contrato del trabajador por cuenta ajena del autónomo ni la exclusión del sector público.',
  },
  {
    regla: 'Pensiones concurrentes, totalización internacional y prorrata temporis',
    motivo: 'Exigen datos de otras pensiones o de otros países.',
  },
  {
    regla: 'Límite de ingresos de los mínimos con cónyuge a cargo',
    motivo: 'El límite con cónyuge a cargo no consta en los datos de la web.',
  },
  {
    regla: 'Reducción de la brecha de las mínimas con el umbral de pobreza (DA 53.ª, 2027)',
    motivo:
      'Exige el umbral de pobreza de la Encuesta de Condiciones de Vida (ECV), que no figura en las fuentes consultadas. Desde 2027 las mínimas se revalorizan con el IPC del escenario.',
  },
  {
    regla:
      'Salvaguarda de la DT 34.ª.1 (no inferior a la pensión con las normas de 2021): solo con la interpretación que compara con las normas anteriores y de 2024 a 2033',
    motivo:
      'La norma no dice con qué pensión máxima se compara: una interpretación usa la máxima actualizada solo con el art. 58.2 y la otra no aplica la comparación. No se calculan los hechos causantes de 2022 y 2023.',
  },
  {
    regla:
      'Jubilación parcial con relevo en la industria manufacturera para pensiones causadas antes de 2030 (DT 4.ª.6)',
    motivo:
      'Rige la regulación anterior a la Ley 27/2011 (con otros márgenes de reducción de jornada y cotización gradual), que no se ha incorporado a los datos de la web: el motor aplica siempre la regulación vigente desde 2025.',
  },
  {
    regla:
      'Jubilación parcial: modificación de la reducción de jornada después del primer año, condiciones del contrato de relevo y pluriempleo (art. 215.2 TRLGSS; arts. 12.2 y 12.3 RD 1131/2002)',
    motivo:
      'El motor calcula la pensión inicial con la reducción indicada y los requisitos de edad, cotización, antigüedad y reducción; no verifica el contrato de relevo ni recalcula la pensión cuando cambia la jornada.',
  },
  {
    regla: 'Límite de los incrementos salariales de los dos últimos años (art. 209.2-4)',
    motivo: 'Depende del convenio colectivo aplicable.',
  },
  {
    regla:
      'Régimen Especial de Trabajadores Autónomos (RETA): jubilación parcial, activa y flexible, carreras con meses en dos regímenes, jubilaciones anteriores a la redacción vigente de sus normas y bases mínimas inferiores de la venta ambulante, los artistas y otros colectivos',
    motivo:
      'El motor calcula la jubilación ordinaria, la anticipada voluntaria y la demorada de quien solo cotizó como autónomo. La parcial depende de un desarrollo reglamentario que no existe; el resto no se ha incorporado a los datos de la web.',
  },
  {
    regla:
      'Otros regímenes especiales; bases de cotización por contingencias distintas de las comunes',
    motivo:
      'El motor modela el Régimen General y el de autónomos con una base de cotización por mes.',
  },
];
