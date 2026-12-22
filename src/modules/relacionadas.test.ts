/** Final de cada página (fase UX7): anterior y siguiente del menú, y tres relacionadas de verdad. */
import { describe, expect, it } from 'vitest';
import { RUTAS_NAVEGACION } from './navegacion';
import { finalDePagina } from './relacionadas';

describe('final de página', () => {
  it.each(RUTAS_NAVEGACION.map((e) => [e.ruta] as const))(
    '%s: tres relacionadas distintas, que no son ella ni sus vecinas',
    (ruta) => {
      const final = finalDePagina(ruta)!;
      const vecinas = [ruta, final.anterior?.ruta, final.siguiente?.ruta];
      const rutas = final.relacionadas.map((e) => e.ruta);
      expect(new Set(rutas).size).toBe(3);
      for (const r of rutas) expect(vecinas).not.toContain(r);
    },
  );

  it('las vecinas siguen el orden del menú', () => {
    RUTAS_NAVEGACION.forEach((e, i) => {
      expect(finalDePagina(e.ruta)?.anterior).toBe(RUTAS_NAVEGACION[i - 1]);
      expect(finalDePagina(e.ruta)?.siguiente).toBe(RUTAS_NAVEGACION[i + 1]);
    });
  });

  it('una ruta fuera del menú no tiene final', () => {
    expect(finalDePagina('/')).toBeUndefined();
    expect(finalDePagina('/diseno')).toBeUndefined();
  });
});
