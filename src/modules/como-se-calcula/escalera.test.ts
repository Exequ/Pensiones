/** La escalera de «Cómo se calcula» (fase UX8c): sus cifras son las que calcula el motor. */
import { describe, expect, it } from 'vitest';
import { formatearEuros } from '../../engine/formato';
import { ejemplosCalculados, ejemplosDe } from './ejemplos';
import { cifrasDeEscalon } from './escalera';
import { ESQUEMAS } from './esquemas';

describe('cifras de la escalera', () => {
  it.each(ESQUEMAS.map((e) => [e.id, e] as const))(
    '%s: cada cifra declarada existe en el motor',
    (_id, esquema) => {
      // Los límites son comunes a todas las prestaciones: vale un ejemplo de cualquiera.
      const conocidos = new Set(
        ejemplosCalculados().flatMap((e) => [...e.pasos, ...e.requisitos].map((dato) => dato.id)),
      );
      // Las que solo salen con otras modalidades, grados o situaciones que ningún ejemplo tiene.
      const sinEjemplo = new Set(['complemento-brecha']);
      for (const paso of esquema.pasos)
        for (const cifra of paso.cifras)
          expect(conocidos.has(cifra) || sinEjemplo.has(cifra), `${paso.id}: ${cifra}`).toBe(true);
    },
  );

  it.each(ESQUEMAS.map((e) => [e.id, e] as const))(
    '%s: el escalón del resultado enseña la pensión por paga del primer ejemplo',
    (_id, esquema) => {
      const ejemplo = ejemplosDe(esquema.id)[0]!;
      const resultado = esquema.pasos.filter((p) => p.concepto === 'resultado');
      expect(resultado).toHaveLength(1);
      expect(cifrasDeEscalon(resultado[0]!, ejemplo).map((c) => c.valor)).toEqual([
        `${formatearEuros(ejemplo.pensionMensual, { decimales: 2 })} al mes`,
      ]);
    },
  );
});
