/** Definiciones de la página «Cobrado frente a cotizado» y el `Dato` de cada referencia. */
import type { DatoRotulado } from '../../components/fuentes';
import type { DatosCobrado } from './datos-cobrado';

/** Definiciones de la página (ids estables de `src/contenido/definiciones`). */
export const DEFINICIONES_COBRADO = [
  'cobrado-frente-a-cotizado',
  'rentabilidad-implicita-tir',
  'cociente-cobrado-cotizado',
  'tipo-imputable-a-jubilacion',
] as const;

/** Da el `Dato` de cada referencia de las definiciones de la página. */
export function fuentesDefinicionCobrado(
  d: DatosCobrado,
): (referencia: string) => DatoRotulado | readonly DatoRotulado[] | undefined {
  return (referencia) => {
    const [fichero, id] = referencia.split('#');
    switch (fichero) {
      case 'proyecciones/m7-resultados.json':
        return d.datoM7;
      case 'sistema/presupuesto-ss-ejecucion.json':
        return d.datoEjecucion;
      case 'sistema/fdea-devesa-2025.json': {
        const i = [
          'fdea-altas-2023',
          'fdea-contributivo-altas-2023',
          'fdea-altas-2023-mismo-tipo',
          'fdea-contributivo-altas-2023-mismo-tipo',
          'tir-real-altas-2023',
        ].indexOf(id ?? '');
        return i < 0 ? undefined : d.devesa.datos[i];
      }
      default:
        return undefined;
    }
  };
}
