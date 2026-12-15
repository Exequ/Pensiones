/**
 * Textos de la modalidad de jubilación de «Tu pensión» (Fase RS). Sin cifras (regla a de CLAUDE.md;
 * lo comprueba un test): toda cifra que se ve sale del motor o de /data.
 */
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';

export const TEXTOS_MODALIDAD = {
  selectorTitulo: 'Modalidad de jubilación',
  selectorLeyenda: 'Modalidad',
  edadLeyenda: 'Edad de jubilación',
  edadAnios: 'Edad de jubilación: años cumplidos',
  edadMeses: 'Edad de jubilación: meses cumplidos',
  edadAyuda: 'La fecha de jubilación se obtiene de tu mes de nacimiento y de esta edad.',
  fechaResultante: 'Fecha de jubilación resultante',
  fechaSinDatos: 'Indica tu fecha de nacimiento y la edad para ver la fecha de jubilación.',
  demandanteEtiqueta: 'Meses inscrito como demandante de empleo antes de solicitarla',
  demandanteAyuda:
    'Si lo dejas vacío, el cálculo supone que se cumple el requisito y lo avisa en los avisos del cálculo.',
  ceseLeyenda: 'El cese es por una de las causas que enumera la norma',
  ceseAyuda: 'Si no lo indicas, el cálculo supone que se cumple el requisito y lo avisa.',
  ceseNoIndicado: 'No indicado',
  noCumpleTitulo: 'No se cumple',
  efectoTitulo: 'Frente a la jubilación ordinaria',
  efectoTabla: 'Pensión inicial de la jubilación elegida y de la ordinaria a la edad ordinaria',
  aplicadoTitulo: 'Qué cambia en la pensión',
  dt34Titulo: 'Salvaguarda de la disposición transitoria trigésima cuarta',
  dt34Tabla: 'Pensión mensual con cada lectura de la salvaguarda',
  graficoSeccion: 'Pensión según la edad de jubilación',
  graficoTitulo: 'Pensión mensual inicial según la edad de jubilación',
  graficoDescripcion:
    'Cada punto es una jubilación calculada con tu carrera: la ordinaria a su edad y las de la modalidad elegida.',
  graficoEjeX: 'Edad de jubilación (años)',
  graficoEjeY: 'Euros al mes',
  graficoEtiquetaElegida: 'Elegida',
  graficoEtiquetaOrdinaria: 'Ordinaria',
  graficoNota:
    'La comparación incluye la evolución de las bases y de los límites entre un año y otro.',
  sinComparacion: 'No se ha podido calcular la comparación con la jubilación ordinaria',
  lecturasTitulo: 'Lecturas que intervienen',
  lecturasIntro:
    'Lecturas abiertas con una duda de interpretación sin cerrar, o que cambian este resultado.',
  lecturasEstado: 'Estado',
  lecturasMotivo: 'Motivo del registro',
  lecturasEfecto: 'Efecto en tu resultado',
  lecturasSinEfecto: 'No cambia este resultado.',
  demoraOpcionLeyenda: 'Cómo cobrar el complemento por demora',
  demoraOpcionAyuda:
    'La elección se hace una sola vez, al pedir la pensión. Debajo del resultado se comparan las tres formas con tu carrera.',
  demoraOpciones: {
    porcentaje: 'Porcentaje adicional',
    'tanto-alzado': 'Tanto alzado',
    mixta: 'Combinada',
  },
  demoraOpcionesTitulo: 'Formas de cobrar el complemento por demora',
  demoraOpcionesTabla:
    'Pensión inicial y pago único según la forma de cobrar el complemento por demora',
  demoraOpcionesFrase:
    'Cada fila es la misma jubilación con una forma distinta de cobrar el complemento: el porcentaje adicional sube la pensión, la cantidad a tanto alzado se cobra una vez y la combinada reparte los años entre las dos.',
  demoraOpcionesElegida: 'elegida',
  demoraOpcionesNoDisponible: 'No disponible',
  demoraMixtaLectura:
    'En la combinada, la pensión de la que parte la fórmula de la cantidad a tanto alzado incluye el porcentaje adicional de la parte que se cobra como porcentaje: es una lectura propia, porque la norma no lo precisa.',
  parcialRelevoLeyenda: '¿Se accede con un contrato de relevo?',
  parcialRelevoAyuda:
    'Sin relevo hay que haber cumplido la edad ordinaria. Con relevo se puede acceder antes de la edad ordinaria, hasta el límite de anticipación que fija la norma, y se exigen una cotización mínima y una antigüedad en la empresa.',
  parcialReduccionEtiqueta: 'Reducción de la jornada de trabajo (%)',
  parcialReduccionAyuda:
    'Porcentaje en que se reduce la jornada frente a la de una persona trabajadora a tiempo completo comparable. Con relevo y una anticipación de más de dos años, es la reducción del primer año.',
  parcialAntiguedadEtiqueta: 'Antigüedad en la empresa (meses)',
  parcialAntiguedadAyuda:
    'Meses inmediatamente anteriores a la jubilación parcial en la misma empresa o en empresas de su grupo.',
  parcialDiscapacidadLeyenda:
    '¿Tienes reconocida una discapacidad igual o superior al treinta y tres por ciento?',
  parcialDiscapacidadAyuda: 'Reduce la cotización mínima que se exige con relevo.',
  parcialTitulo: 'Jubilación parcial',
  parcialEdadNota:
    'Con relevo y una anticipación de más de dos años, la reducción de jornada del primer año debe estar en el margen que fija la norma; desde el segundo año se puede modificar dentro del margen general y la pensión se recalcula en proporción.',
  activaMesesEtiqueta: 'Meses ininterrumpidos ya en jubilación activa',
  activaMesesAyuda:
    'Cada periodo completo de doce meses seguidos en jubilación activa sube el porcentaje de la pensión que se cobra. Déjalo en cero si empiezas ahora.',
  activaAutonomoLeyenda:
    '¿Trabajas por cuenta propia y has contratado a una persona trabajadora por cuenta ajena?',
  activaAutonomoAyuda:
    'Con una persona contratada, el porcentaje de la pensión que se cobra es el que fija la norma para el trabajo por cuenta propia con trabajador contratado, si los años de demora están en su margen.',
  flexibleCuentaPropiaLeyenda: '¿La actividad es por cuenta propia?',
  flexibleCuentaPropiaAyuda: 'Si no, se calcula como actividad por cuenta ajena a tiempo parcial.',
  flexibleAltaLeyenda:
    '¿Has estado de alta como persona trabajadora por cuenta propia en los tres años anteriores?',
  flexibleAltaAyuda:
    'Quien ha estado de alta en ese periodo no cumple el requisito de la jubilación flexible con actividad por cuenta propia.',
  flexibleJornadaEtiqueta: 'Jornada de la actividad por cuenta ajena (%)',
  flexibleJornadaAyuda:
    'Porcentaje de la jornada de una persona trabajadora a tiempo completo comparable. La pensión se reduce en proporción inversa a esta jornada.',
  flexibleInicioEtiqueta: 'Meses entre la jubilación y el inicio de la actividad',
  flexibleInicioAyuda:
    'Si la actividad por cuenta ajena empieza al menos seis meses después de la jubilación, se añade un porcentaje sobre la pensión que se percibía antes. Déjalo en cero si empieza en el mismo mes.',
  limitacionesModalidades: [
    'Jubilación parcial: no se verifican las condiciones del contrato de relevo ni se recalcula la pensión cuando cambia la reducción de jornada; el régimen transitorio de la industria manufacturera (disposición transitoria cuarta, apartado sexto) no se aplica.',
    'Anticipada voluntaria con el coeficiente de la involuntaria por haber cobrado el subsidio por desempleo: el simulador no pide los meses de subsidio.',
    'Jubilación activa: se calcula con la redacción vigente desde abril de 2025 del artículo de la Ley General de la Seguridad Social que la regula; no se verifican el contrato de la persona trabajadora contratada ni los supuestos de actividad en el sector público.',
    'Jubilación flexible: se calcula con el reglamento vigente, que sustituyó al anterior de la jubilación flexible; no se calcula si la actividad empieza antes de su entrada en vigor ni la jubilación flexible tras una anticipada.',
  ],
} as const;

/** Una frase por modalidad que aclara qué se calcula con ella (sin cifras). */
export const AYUDA_MODALIDAD: Readonly<Record<ModalidadSimulada, string>> = {
  ordinaria:
    'Se jubila a partir de la edad ordinaria, sin coeficiente reductor ni porcentaje adicional.',
  'anticipada-involuntaria':
    'Se jubila antes de la edad ordinaria tras un cese por una causa no imputable a la persona trabajadora; la pensión se reduce con un coeficiente que depende de los meses de adelanto y del tiempo cotizado.',
  'anticipada-voluntaria':
    'Se jubila antes de la edad ordinaria por decisión propia; la pensión se reduce con un coeficiente que depende de los meses de adelanto y del tiempo cotizado.',
  demorada:
    'Se jubila después de la edad ordinaria habiendo seguido cotizando; el complemento por demora se cobra como porcentaje adicional de la pensión, como cantidad a tanto alzado o de forma combinada.',
  parcial:
    'Se cobra una parte de la pensión de jubilación mientras se sigue trabajando con la jornada reducida; la pensión es proporcional a la reducción de jornada.',
  activa:
    'Se cobra un porcentaje de la pensión de jubilación mientras se trabaja; el porcentaje crece con los años completos que se retrasa la jubilación tras la edad ordinaria.',
  flexible:
    'Se compagina la pensión de jubilación con una actividad a tiempo parcial; la pensión se reduce en proporción inversa a la jornada.',
};
