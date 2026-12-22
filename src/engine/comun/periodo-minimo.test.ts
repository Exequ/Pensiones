/**
 * Aviso de las pagas extraordinarias cuando falta periodo mínimo de cotización (fase RA5): solo en la
 * incapacidad permanente y en la supervivencia, y sin número de días.
 */
import { describe, expect, it } from 'vitest';
import { calcularIncapacidadPermanente } from '../incapacidad/repositorio.ts';
import { calcularOrfandad, calcularViudedad } from '../supervivencia/repositorio.ts';
import type { Causante } from '../supervivencia/tipos.ts';
import { AVISO_PAGAS_EXTRAORDINARIAS, podrianCompletarloLasPagasExtra } from './periodo-minimo.ts';

const c = (desde: string, hasta: string) => ({ desde, hasta, baseMensual: 2000 });
const CONYUGE = {
  vinculo: 'conyuge',
  nacimiento: '1976-05-01',
  fechaMatrimonio: '2005-06-01',
} as const;
const causante = (cambios: Partial<Causante>): Causante => ({
  fechaFallecimiento: '2026-03-15',
  causa: 'enfermedad-comun',
  situacion: 'alta',
  carrera: [c('2025-02', '2026-02')],
  ...cambios,
});

describe('cuándo se avisa', () => {
  it('solo si un periodo mínimo no se cumple y hay algo cotizado en él', () => {
    const q = (id: string, cumple: boolean, valor: number) => [{ id, cumple, valor }];
    expect(podrianCompletarloLasPagasExtra(q('carencia', false, 10))).toBe(true);
    expect(podrianCompletarloLasPagasExtra(q('carencia', true, 10))).toBe(false);
    expect(podrianCompletarloLasPagasExtra(q('carencia', false, 0))).toBe(false);
    expect(podrianCompletarloLasPagasExtra(q('carencia-rentas', false, 10))).toBe(false);
  });

  it('el aviso no lleva ningún número de días', () => {
    expect(AVISO_PAGAS_EXTRAORDINARIAS).not.toMatch(/\d/);
  });
});

describe('incapacidad permanente', () => {
  const avisos = (
    grado: 'parcial' | 'absoluta',
    desde: string,
    origen: 'enfermedad-comun' | 'accidente-no-laboral' = 'enfermedad-comun',
  ) =>
    calcularIncapacidadPermanente(
      [c(desde, '2026-02')],
      '1981-03-10',
      '2026-03-15',
      grado,
      origen,
      {
        baseReguladoraIT: 1500,
      },
    );

  it('parcial (1.800 días) y absoluta (art. 195.3): avisa si no se llega y no avisa si se llega', () => {
    for (const grado of ['parcial', 'absoluta'] as const) {
      const falta = avisos(grado, '2022-01');
      expect(falta.cumpleRequisitos, grado).toBe(false);
      expect(falta.avisos, grado).toContain(AVISO_PAGAS_EXTRAORDINARIAS);
      const llega = avisos(grado, '2012-01');
      expect(llega.cumpleRequisitos, grado).toBe(true);
      expect(llega.avisos, grado).not.toContain(AVISO_PAGAS_EXTRAORDINARIAS);
    }
  });

  it('en el accidente no se exige periodo mínimo: sin aviso', () => {
    expect(avisos('absoluta', '2025-06', 'accidente-no-laboral').avisos).not.toContain(
      AVISO_PAGAS_EXTRAORDINARIAS,
    );
  });
});

describe('supervivencia', () => {
  it('viudedad en alta sin los quinientos días: avisa; con ellos o por accidente, no', () => {
    const falta = calcularViudedad(causante({}), [CONYUGE]);
    expect(falta.viudedad[0]?.cumpleRequisitos).toBe(false);
    expect(falta.avisos).toContain(AVISO_PAGAS_EXTRAORDINARIAS);
    for (const k of [
      causante({ carrera: [c('2020-01', '2026-02')] }),
      causante({ causa: 'accidente-no-laboral' }),
    ]) {
      const r = calcularViudedad(k, [CONYUGE]);
      expect(r.viudedad[0]?.cumpleRequisitos).toBe(true);
      expect(r.avisos).not.toContain(AVISO_PAGAS_EXTRAORDINARIAS);
    }
  });

  it('orfandad en alta: no se exige periodo, así que no avisa; sin alta, sí', () => {
    const huerfano = [{ nacimiento: '2016-01-01' }];
    expect(calcularOrfandad(causante({}), huerfano).avisos).not.toContain(
      AVISO_PAGAS_EXTRAORDINARIAS,
    );
    expect(calcularOrfandad(causante({ situacion: 'sin-alta' }), huerfano).avisos).toContain(
      AVISO_PAGAS_EXTRAORDINARIAS,
    );
  });
});
