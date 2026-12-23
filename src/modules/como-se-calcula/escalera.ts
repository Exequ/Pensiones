/**
 * Cifras de la escalera de «Cómo se calcula» (fase UX8c): para cada escalón, lo que el motor ha
 * calculado en el ejemplo de la prestación, con el rótulo que el propio motor le da. No calcula nada.
 */
import { quitarCitas } from '../../engine/citas-normativas';
import type { EjemploCalculado } from './ejemplos';
import type { PasoEsquema } from './esquemas';

export interface CifraEscalon {
  readonly id: string;
  readonly rotulo: string;
  readonly valor: string;
}

/** Las cifras de un escalón: las de sus pasos o requisitos que aparecen en el ejemplo. */
export function cifrasDeEscalon(paso: PasoEsquema, ejemplo: EjemploCalculado): CifraEscalon[] {
  return paso.cifras.flatMap((id) => {
    const calculado = ejemplo.pasos.find((p) => p.id === id);
    const requisito = ejemplo.requisitos.find((r) => r.id === id);
    const rotulo = calculado?.titulo ?? requisito?.descripcion;
    const valor = calculado?.valor ?? requisito?.valor;
    if (rotulo === undefined || valor === undefined) return [];
    return [{ id, rotulo: quitarCitas(rotulo), valor: quitarCitas(valor) }];
  });
}
