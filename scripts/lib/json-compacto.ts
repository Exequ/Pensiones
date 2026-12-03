/**
 * Módulo JavaScript compacto para un fichero JSON de /data (fase R17a). Muchos ficheros repiten en
 * cada dato el mismo objeto `source` (título, dirección, organismo, cita…) y las mismas cadenas
 * largas. El módulo declara una sola vez cada objeto y cada cadena larga que se repite y los
 * reutiliza; el valor exportado por defecto es igual, campo a campo y en el mismo orden de claves,
 * al del fichero (lo comprueba `scripts/json-compacto.test.ts` sobre todos los ficheros de /data).
 *
 * Los objetos repetidos se comparten (misma referencia) y se congelan con `Object.freeze`: si algún
 * código intentara modificarlos, fallaría a la vista en lugar de cambiar a la vez otros datos. Los
 * vectores no se comparten nunca (el código puede ordenarlos o copiarlos).
 */

/** Longitud mínima (en caracteres de JSON) para que compense declarar aparte un valor repetido. */
const MINIMO_OBJETO = 40;
const MINIMO_CADENA = 24;

type Valor = null | boolean | number | string | Valor[] | { [clave: string]: Valor };

const esObjeto = (v: Valor): v is { [clave: string]: Valor } =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Clave de un objeto en un literal: `__proto__` se escribe calculada para que sea propiedad propia. */
const clave = (k: string): string =>
  k === '__proto__' ? `[${JSON.stringify(k)}]` : JSON.stringify(k);

/** Devuelve el código de un módulo ES cuyo `export default` reproduce el valor JSON del texto. */
export function moduloJsonCompacto(texto: string): string {
  const raiz = JSON.parse(texto) as Valor;
  const cuenta = new Map<string, number>();
  const serial = new Map<object, string>();
  const contar = (s: string): void => {
    cuenta.set(s, (cuenta.get(s) ?? 0) + 1);
  };

  const recorrer = (v: Valor): void => {
    if (typeof v === 'string') {
      const s = JSON.stringify(v);
      if (s.length >= MINIMO_CADENA) contar(s);
    } else if (Array.isArray(v)) {
      for (const x of v) recorrer(x);
    } else if (esObjeto(v)) {
      for (const x of Object.values(v)) recorrer(x);
      const s = JSON.stringify(v);
      serial.set(v, s);
      if (s.length >= MINIMO_OBJETO) contar(s);
    }
  };
  recorrer(raiz);

  const repetido = (s: string): boolean => (cuenta.get(s) ?? 0) >= 2;
  const nombres = new Map<string, string>();
  const declaraciones: string[] = [];
  const nombrar = (s: string, codigo: () => string): string => {
    const previo = nombres.get(s);
    if (previo !== undefined) return previo;
    const literal = codigo();
    const nombre = `v${nombres.size.toString(36)}`;
    nombres.set(s, nombre);
    declaraciones.push(`const ${nombre}=${literal};`);
    return nombre;
  };

  const emitir = (v: Valor, esRaiz: boolean): string => {
    if (typeof v === 'string') {
      const s = JSON.stringify(v);
      return repetido(s) ? nombrar(s, () => s) : s;
    }
    if (Array.isArray(v)) return `[${v.map((x) => emitir(x, false)).join(',')}]`;
    if (esObjeto(v)) {
      const literal = (): string =>
        `{${Object.entries(v)
          .map(([k, x]) => `${clave(k)}:${emitir(x, false)}`)
          .join(',')}}`;
      const s = serial.get(v) ?? '';
      if (!esRaiz && repetido(s)) return nombrar(s, () => `Object.freeze(${literal()})`);
      return literal();
    }
    return JSON.stringify(v);
  };
  const cuerpo = emitir(raiz, true);
  return `${declaraciones.join('\n')}\nexport default ${cuerpo};\n`;
}
