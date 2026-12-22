/**
 * Acceso al motor y a /data desde el navegador. Este módulo (y con él los ficheros de
 * /data/parametros, vía `import.meta.glob` de Vite) solo se carga con la página «Calcula tu pensión»
 * (carga perezosa en `src/modules/paginas.ts`).
 */
import type { ConfiguracionMotor, Motor } from '../../engine/fachada';
import { leerParametroDeRepositorio } from '../../engine/jubilacion/parametros-datos';
import { motorDelRepositorio } from '../../engine/repositorio';

/** Motores ya creados, por configuración; al llegar al límite se empieza de nuevo. */
const motores = new Map<string, Motor>();
const MAXIMO_MOTORES = 64;

/**
 * Motor para una configuración. Se guarda: lo caro es leer y validar los parámetros de /data, y el
 * resultado se recalcula al tocar los datos (fase UX6). El motor no tiene estado, solo los parámetros.
 */
export function crearMotorDelRepositorio(configuracion: ConfiguracionMotor = {}): Motor {
  const clave = JSON.stringify(configuracion);
  const guardado = motores.get(clave);
  if (guardado) return guardado;
  if (motores.size >= MAXIMO_MOTORES) motores.clear();
  const motor = motorDelRepositorio(configuracion);
  motores.set(clave, motor);
  return motor;
}

/** Valor numérico de `parametros/fichero.json#id` en /data, o `undefined` si no existe. */
export function leerReferenciaDeRepositorio(referencia: string): number | undefined {
  const m = /^parametros\/([a-z0-9-]+)\.json#(.+)$/.exec(referencia);
  if (!m?.[1] || !m[2]) return undefined;
  try {
    const archivo = leerParametroDeRepositorio(m[1]) as {
      data?: readonly { id: string; value: unknown }[];
    };
    const valor = archivo.data?.find((d) => d.id === m[2])?.value;
    return typeof valor === 'number' ? valor : undefined;
  } catch {
    return undefined;
  }
}
