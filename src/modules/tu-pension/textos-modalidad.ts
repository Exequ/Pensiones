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
  limitacionesModalidades: [
    'Jubilación parcial: el simulador no la ofrece.',
    'Demora con la cantidad a tanto alzado o con la opción mixta: el simulador calcula la demora con el porcentaje adicional.',
    'Anticipada voluntaria con el coeficiente de la involuntaria por haber cobrado el subsidio por desempleo: el simulador no pide los meses de subsidio.',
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
    'Se jubila después de la edad ordinaria habiendo seguido cotizando; la pensión suma un porcentaje adicional por cada año de demora.',
};
