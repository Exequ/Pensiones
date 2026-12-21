import { describe, expect, it } from 'vitest';
import { organismosCortos } from './organismos.ts';

describe('organismos con nombre corto (fase RF2)', () => {
  it('suma las denominaciones que son el mismo organismo y ordena por número de fuentes', () => {
    const r = organismosCortos([
      {
        organismo: 'Seguridad Social (Ministerio de Inclusión, Seguridad Social y Migraciones)',
        fuentes: 78,
      },
      { organismo: 'Seguridad Social', fuentes: 8 },
      { organismo: 'Boletín Oficial del Estado (BOE)', fuentes: 173 },
      { organismo: 'Comisión Europea (DG ECFIN) y Comité de Política Económica', fuentes: 10 },
    ]);
    expect(r).toEqual([
      { organismo: 'Boletín Oficial del Estado (BOE)', fuentes: 173 },
      { organismo: 'Seguridad Social', fuentes: 86 },
      { organismo: 'Comisión Europea', fuentes: 10 },
    ]);
  });
});
