/**
 * Nombres legibles de lo que en el repositorio tiene un nombre interno (fase UX9d): ficheros, carpetas
 * de datos y afirmaciones con la revisión pendiente. Los enlaces siguen apuntando al mismo fichero. Lo
 * que no esté aquí sale con un nombre general, nunca con el interno.
 */

const FICHEROS: Readonly<Record<string, string>> = {
  '.github/workflows/ci.yml': 'Integración continua',
  'CLAUDE.md': 'Reglas del proyecto',
  'README.md': 'Presentación del proyecto',
  'data/README.md': 'Formato de los datos',
  'data/proyecciones/README.md': 'Formato de las proyecciones',
  'docs/AUDITORIA_CONFIANZA.md': 'Auditoría de la confianza',
  'docs/AUDITORIA_DATOS.md': 'Auditoría de los datos',
  'docs/CONTRASTE_M5.md': 'Contraste del modelo de reposición',
  'docs/DECISIONES.md': 'Registro de decisiones',
  'docs/DECISIONES_ACTUARIALES.md': 'Decisiones actuariales',
  'docs/DESCARGAS_MANUALES.md': 'Descargas manuales',
  'docs/DISCREPANCIAS.md': 'Discrepancias entre fuentes',
  'docs/ESTADO_AJUSTES_ACTUARIALES_1.md': 'Primera parte de la revisión actuarial',
  'docs/ESTADO_AJUSTES_ACTUARIALES_3.md': 'Tercera ronda de la revisión actuarial',
  'docs/FUENTES.md': 'Registro de fuentes',
  'docs/GUIA_DE_VOZ.md': 'Guía de voz',
  'docs/INFORME_VERIFICACION.md': 'Informe de verificación',
  'docs/INTERPRETACIONES.md': 'Reglas de las interpretaciones',
  'docs/INVENTARIO_CASOS_ORO.md': 'Inventario de casos de oro',
  'docs/PENDIENTE_DATOS.md': 'Datos pendientes',
  'docs/REVISION_ACTUARIAL.md': 'Preguntas de la revisión actuarial',
  'docs/auditoria-independiente.json': 'Contraste con una segunda fuente',
  'docs/claims.json': 'Registro de afirmaciones',
  'docs/comprobacion-urls.json': 'Comprobación de direcciones',
  'docs/revision-actuarial/aplicacion-tanda3.json': 'Respuestas de la tercera ronda',
  'modelos/README.md': 'Guía de los modelos',
  'package.json': 'Definición de los comandos',
  'scripts/coherencia-sistema.test.ts': 'Pruebas de coherencia',
  'scripts/etl/comun.py': 'Código común de extracción',
  'scripts/etl/fuentes_claims.py': 'Generador del registro de afirmaciones',
  'scripts/generador-claims.test.ts': 'Prueba de reproducibilidad',
  'scripts/lib/frases-meta.ts': 'Frases sobre la postura de la web',
  'scripts/lib/interpretaciones.ts': 'Comprobación de las interpretaciones',
  'scripts/lib/politica.ts': 'Términos políticos',
  'scripts/lib/valoraciones.ts': 'Términos de valoración',
  'scripts/mitos-fase.test.ts': 'Pruebas de «Mitos y realidades»',
  'scripts/neutralidad-5a2.test.ts': 'Prueba de neutralidad de la «hucha»',
  'scripts/reformas-fase.test.ts': 'Pruebas de «Reformas»',
  'scripts/validate-data.ts': 'Validación de los datos',
  'src/app/voz-rutas.test.tsx': 'Prueba de voz de las páginas',
  'src/components/InterpretationBox.tsx': 'Caja de interpretación',
  'src/components/SourceLine.tsx': 'Desplegable de fuentes',
  'src/engine/esquema-datos.ts': 'Esquema que valida los datos',
  'src/engine/fuente-corta.ts': 'Texto corto de las fuentes',
  'src/engine/interpretaciones.ts': 'Formato de las interpretaciones',
  'src/modules/secciones.ts': 'Textos de las secciones',
};

export const nombreDeFichero = (fichero: string): string =>
  FICHEROS[fichero] ?? 'Fichero del proyecto';

const CARPETAS: Readonly<Record<string, string>> = {
  demografia: 'Demografía',
  ejemplos: 'Ejemplos',
  internacional: 'Comparación internacional',
  macro: 'Economía',
  mitos: '«Mitos y realidades»',
  normativa: 'Normativa',
  parametros: 'Parámetros de las normas',
  proyecciones: 'Proyecciones',
  sistema: 'Sistema de pensiones',
};

export const nombreDeCarpeta = (carpeta: string): string => CARPETAS[carpeta] ?? 'Otros datos';

/** Título de un modelo con su versión en palabras: «(v0)» es la preliminar. */
export const tituloDeModelo = (titulo: string): string =>
  titulo.replace(/\(v(\d+(?:\.\d+)*)\)/, (_, version: string) =>
    /^0(\.|$)/.test(version) ? '(versión preliminar)' : `(versión ${version})`,
  );

/** Ficha de una afirmación pendiente: en qué parte de la web está y de qué trata. */
export interface NombrePendiente {
  readonly titulo: string;
  readonly lugar: string;
}

const PARAMETROS = 'Cómo se calcula';
const SUPERVIVENCIA = 'Cálculo de las pensiones de muerte y supervivencia';
const COBRADO = 'Cobrado frente a cotizado';

const PENDIENTES: Readonly<Record<string, NombrePendiente>> = {
  'demografia-triangulacion-mortalidad-ine-tablas-recalculo-censo-2021': {
    titulo: 'Años que cambiaron en las tablas de mortalidad del INE',
    lugar: 'Datos de población',
  },
  'internacional-ocde-supuestos-reposicion-ocde-pag-2025-politica-fiscal-constante': {
    titulo: 'Tasa neta de reposición de la OCDE',
    lugar: 'Comparación internacional',
  },
  'mito-mayores-en-pobreza': {
    titulo: 'Umbrales de pobreza de Eurostat y de la OCDE',
    lugar: 'Catálogo de «Mitos y realidades»',
  },
  'mito-mas-cotizantes-sistema-mas-sano': {
    titulo: 'Cotizantes por pensionista y salud del sistema',
    lugar: 'Catálogo de «Mitos y realidades»',
  },
  'param-jubilacion-anticipada-reglas': {
    titulo: 'Pensión máxima en la jubilación parcial',
    lugar: PARAMETROS,
  },
  'param-jubilacion-coeficientes-voluntaria-limite': {
    titulo: 'Anticipada voluntaria por encima de la pensión máxima',
    lugar: PARAMETROS,
  },
  'param-jubilacion-compatibilidad-reglas': {
    titulo: 'Cuantía que supera la pensión máxima en la jubilación activa',
    lugar: PARAMETROS,
  },
  'param-lagunas-integracion-brecha-genero': {
    titulo: 'Relleno de lagunas en la opción de cálculo más larga',
    lugar: PARAMETROS,
  },
  'param-pnc-reglas': {
    titulo: 'Límite de ingresos de la pensión no contributiva con ayuda de tercera persona',
    lugar: 'Cálculo de las pensiones no contributivas y del MEI',
  },
  'param-reta-jubilacion-reglas': {
    titulo: 'Demora y meses sin cotizar en la jubilación de autónomos',
    lugar: PARAMETROS,
  },
  'param-supervivencia-reglas-cuantia': {
    titulo: 'Complemento a mínimos en la viudedad de un excónyuge',
    lugar: SUPERVIVENCIA,
  },
  'param-supervivencia-reglas-limites': {
    titulo: 'Límite conjunto para hijos y hermanos de pensionistas',
    lugar: SUPERVIVENCIA,
  },
  'web-mitos-pobreza': {
    titulo: 'Indicadores de pobreza de las personas mayores',
    lugar: 'Mitos y realidades',
  },
  'web-mitos-mt1-pension-y-salario-reales': {
    titulo: 'Pensión media y salario medio, descontados los precios',
    lugar: 'Mitos y realidades',
  },
  'web-mitos-mt1-vivienda-propia': {
    titulo: 'Vivienda propia según la edad',
    lugar: 'Mitos y realidades',
  },
  'web-def-sec-sin-clases-pasivas': {
    titulo: 'Clases Pasivas en la contabilidad nacional',
    lugar: 'Definiciones (no se muestra en la web hasta tener una fuente)',
  },
  'web-r10b-mfa-paag-2021': {
    titulo: 'Países con ajuste automático de las pensiones',
    lugar: 'Otros sistemas',
  },
  'web-cobrado-ejemplos-base-media': {
    titulo: 'Ejemplos de la base media y confianza del modelo',
    lugar: COBRADO,
  },
  'web-cobrado-contraste-tema9': {
    titulo: 'Referencia pública del cálculo usado como contraste',
    lugar: COBRADO,
  },
};

/** Nombre legible de una afirmación pendiente; si no tiene, el lugar donde aparece hace de título. */
export const nombreDePendiente = (id: string, ubicacion: string): NombrePendiente => {
  const conocido = PENDIENTES[id];
  if (conocido !== undefined) return conocido;
  const lugar = textoPublico(ubicacion).replace(/\s*\([^)]*\)/g, '');
  return { titulo: 'Afirmación por revisar', lugar };
};

/** Texto de una afirmación pendiente sin nombres de fase, de ronda, de variables ni de ficheros. */
export function textoPublico(texto: string): string {
  return (
    texto
      .replace(/\(fases? [^;)]*;\s*/gi, '(')
      .replace(/\s*\(fases? [^)]*\)/gi, '')
      .replace(/\s*\(cuarta tanda\)/gi, '')
      // «(baseActiva = con-complemento, provisional)» → «(provisional)».
      .replace(/(?:lectura )?\b[a-z]+(?:[A-Z][a-z]*)+ = [a-z0-9]+(?:-[a-z0-9]+)*(?:, )?/g, '')
      // Identificadores de otra afirmación y rutas de documentos entre paréntesis.
      .replace(/\s*\((?:web|param|mito)-[a-z0-9-]+\)/g, '')
      .replace(/\s*\(docs\/[^)]*\)/g, '')
      .replace(/\s*\(\s*\)/g, '')
      .replace(/(^|\s)\/data\b/g, '$1los datos')
      .replace(/\btanda\b/g, 'ronda')
      .replace(/según el revisor/g, 'según la revisión')
      .replace(/\blectura provisional\b/gi, 'lectura de confianza baja o media')
  );
}
