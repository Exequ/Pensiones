/**
 * Los textos que describen las salidas de los modelos (`data/proyecciones/`) vienen de los LEEME del
 * código y usan sus nombres de columnas y su notación. Aquí se pasan a las palabras de la página; los
 * datos no cambian.
 */
const CAMBIOS: readonly (readonly [RegExp, string])[] = [
  [/\bNO la calcula\b/g, 'no la calcula'],
  [/\bUNA palanca\b/g, 'una palanca'],
  [/«otros_gastos»/g, '«Resto de gastos»'],
  [/«transferencias_y_otros» = /g, '«Otros ingresos» = '],
  [/la columna «pensiones_oct» es\b/g, 'el número de pensiones es'],
  [/«pib_proxy» es\b/g, 'el PIB del modelo es'],
  [/La columna «financiacion_adicional»/g, 'La financiación adicional'],
  [/ \(la misma que en \S+\.csv; ver \S+\.txt\)/g, ' (el mismo que en los escenarios)'],
  [/ como en m4_escenarios\.csv/g, ' como en los escenarios'],
  [/ \(véase «sensibilidades»\)/g, ''],
  [/, tal como las lee el motor/g, ''],
  [/\bcon el g y el IPC\b/g, 'con los salarios y el IPC'],
  [/\bg e IPC\b/g, 'El crecimiento de los salarios y el IPC'],
  [/\bg = /g, 'crecimiento real de los salarios = '],
];

/** El texto de un modelo, sin nombres de columnas, de ficheros ni notación del código. */
export const textoDeModelo = (texto: string): string =>
  CAMBIOS.reduce((t, [patron, cambio]) => t.replace(patron, cambio), texto);
