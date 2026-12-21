/**
 * Siglas que, en la primera mención de una página, van con su nombre completo («Producto Interior Bruto
 * (PIB)»). Criterio del 21-12-2026: la web es pública y quien lee no tiene por qué conocer la sigla.
 * Lógica pura; la prueba que recorre las rutas es `src/app/siglas-rutas.test.tsx` y la del detector,
 * `scripts/siglas.test.ts`. Para añadir una sigla, basta una línea en `SIGLAS` (con el nombre tal
 * como se escribe antes del paréntesis).
 */

export const SIGLAS: Readonly<Record<string, string>> = {
  AIReF: 'Autoridad Independiente de Responsabilidad Fiscal',
  BOE: 'Boletín Oficial del Estado',
  COFOG: 'Clasificación de las Funciones de las Administraciones Públicas',
  ECV: 'Encuesta de Condiciones de Vida',
  IGAE: 'Intervención General de la Administración del Estado',
  IMSERSO: 'Instituto de Mayores y Servicios Sociales',
  INE: 'Instituto Nacional de Estadística',
  INSS: 'Instituto Nacional de la Seguridad Social',
  IPC: 'Índice de Precios de Consumo',
  IPREM: 'Indicador Público de Renta de Efectos Múltiples',
  IRPF: 'Impuesto sobre la Renta de las Personas Físicas',
  MEI: 'Mecanismo de Equidad Intergeneracional',
  OCDE: 'Organización para la Cooperación y el Desarrollo Económicos',
  OTAN: 'Organización del Tratado del Atlántico Norte',
  PIB: 'Producto Interior Bruto',
  RETA: 'Régimen Especial de Trabajadores Autónomos',
  SMI: 'Salario Mínimo Interprofesional',
};

export interface SiglaSinDefinir {
  readonly sigla: string;
  readonly nombre: string;
  readonly contexto: string;
}

const plano = (t: string): string => t.replace(/\s+/g, ' ');

/**
 * Siglas de `siglas` cuya primera mención en `texto` no es «Nombre completo (SIGLA)». Las siglas que no
 * aparecen no cuentan. `excepto` lista las que no se comprueban en ese texto.
 */
export function siglasSinNombreCompleto(
  texto: string,
  siglas: Readonly<Record<string, string>> = SIGLAS,
  excepto: readonly string[] = [],
): SiglaSinDefinir[] {
  const t = plano(texto);
  const fallos: SiglaSinDefinir[] = [];
  for (const [sigla, nombre] of Object.entries(siglas)) {
    if (excepto.includes(sigla)) continue;
    const m = new RegExp(`(?<![A-Za-zÁÉÍÓÚáéíóúñÑ])${sigla}(?![A-Za-zÁÉÍÓÚáéíóúñÑ])`).exec(t);
    if (m === null) continue;
    const antes = t.slice(Math.max(0, m.index - nombre.length - 2), m.index);
    const correcto =
      antes.toLowerCase() === `${nombre} (`.toLowerCase() && t[m.index + sigla.length] === ')';
    if (!correcto) {
      fallos.push({
        sigla,
        nombre,
        contexto: t.slice(Math.max(0, m.index - 60), m.index + sigla.length + 30),
      });
    }
  }
  return fallos;
}

const letra = 'A-Za-zÁÉÍÓÚáéíóúñÑ';

/**
 * Escribe «Nombre completo (SIGLA)» en la primera mención de cada sigla de una lista de textos que se
 * leen en orden (las filas de una tabla, por ejemplo). Las de `yaDefinidas` ya se definieron antes en
 * la página y no se tocan; una mención que ya lleva su nombre completo se respeta.
 */
export function definirSiglasEnOrden(
  textos: readonly string[],
  yaDefinidas: readonly string[] = [],
  siglas: Readonly<Record<string, string>> = SIGLAS,
): string[] {
  const pendientes = new Set(Object.keys(siglas).filter((s) => !yaDefinidas.includes(s)));
  return textos.map((texto) => {
    let resultado = texto;
    for (const sigla of [...pendientes]) {
      const nombre = siglas[sigla] as string;
      const m = new RegExp(`(?<![${letra}])${sigla}(?![${letra}])`).exec(resultado);
      if (m === null) continue;
      pendientes.delete(sigla);
      const antes = resultado.slice(Math.max(0, m.index - nombre.length - 2), m.index);
      if (antes.toLowerCase() === `${nombre} (`.toLowerCase()) continue;
      resultado = `${resultado.slice(0, m.index)}${nombre} (${sigla})${resultado.slice(m.index + sigla.length)}`;
    }
    return resultado;
  });
}
