/**
 * Textos de la vista de los datos en una frase, los ejemplos, la línea de vida y el resultado a la vista de
 * «Calcula tu pensión» (fase UX6). Sin cifras (regla a de CLAUDE.md; lo comprueba un test): toda cifra que se
 * ve sale del formulario, del motor o de /data.
 */
export const TEXTOS_FRASE = {
  // --- Cambio de vista ---
  verFormulario: 'Ver como formulario',
  verFrase: 'Ver como frase',
  instruccion: 'Cambia las palabras subrayadas: el resultado se actualiza solo.',
  // --- Huecos de la frase mientras no se rellenan ---
  mes: 'mes',
  anio: 'año',
  sexo: 'hombre o mujer',
  grado: 'incapacidad (grado)',
  origen: 'enfermedad o accidente',
  importe: 'importe',
  numero: 'cuántos',
  // --- Opciones, tal como se leen en la frase ---
  regimenGeneral: 'Régimen General',
  regimenAutonomos: 'régimen de autónomos',
  enAlta: 'en alta',
  sinAlta: 'sin alta',
  // --- Apartados que se abren con un botón ---
  apartados: 'Más datos',
  lagunas: 'Meses sin cotizar',
  tramos: 'Carrera por tramos',
  trabajo: 'Trabajo tras el reconocimiento',
  opciones: 'Opciones del cálculo',
  ayuda: 'Qué es cada dato',
  baseInicial:
    'La base de partida es la media del Régimen General, no la tuya: cámbiala por la que figura en tu nómina.',
  baseInicialAutonomos:
    'La base de partida es la media del Régimen General, no la tuya: cámbiala por la que cotizas.',
  // --- Ejemplos ---
  ejemplosTitulo: 'Empieza con un ejemplo',
  ejemplosNota: 'Son supuestos ilustrativos, no casos reales. Al pulsar, sustituyen a tus datos.',
  // --- Línea de vida ---
  lineaTitulo: 'Tu carrera, en una línea',
  nacimiento: 'Naces',
  inicio: 'Empiezas a cotizar',
  jubilacion: 'Te jubilas',
  hechoCausante: 'Hecho causante',
  // --- Resultado a la vista ---
  resumen: 'Resumen del resultado',
  resultadoPendiente: 'Completa los datos y aquí verás tu pensión.',
  resultadoAnterior:
    'Es el resultado de los datos anteriores: completa o corrige lo que falta para actualizarlo.',
  resultadoError: 'No se ha podido calcular',
  verCompleto: 'Ver el resultado completo',
  estimacion: 'Estimación divulgativa, no un cálculo oficial.',
  anuncio: 'Resultado actualizado',
} as const;
