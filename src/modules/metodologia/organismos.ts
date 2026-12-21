import { organismoCorto } from '../../engine/fuente-corta.ts';

/**
 * Fuentes por organismo con su nombre corto (fase RF2): las denominaciones del registro que son el
 * mismo organismo («Seguridad Social» y «Seguridad Social (Ministerio de Inclusión…)») se suman.
 */
export function organismosCortos(
  porOrganismo: readonly { readonly organismo: string; readonly fuentes: number }[],
): { readonly organismo: string; readonly fuentes: number }[] {
  const suma = new Map<string, number>();
  for (const o of porOrganismo) {
    const nombre = organismoCorto(o.organismo);
    suma.set(nombre, (suma.get(nombre) ?? 0) + o.fuentes);
  }
  return [...suma.entries()]
    .map(([organismo, fuentes]) => ({ organismo, fuentes }))
    .sort((a, b) => b.fuentes - a.fuentes || a.organismo.localeCompare(b.organismo, 'es'));
}
