/**
 * Suelo de la DT 34.ª.1 (lectura `salvaguardaDT34`; fase RA5, respuesta actuarial del 22-12-2026, punto
 * 1.1). Comprueba con los 960 coeficientes de /data por qué se aplica la lectura B: con A los cuadros
 * de la DT 34.ª.2 no se aplican nunca; con B el suelo tiene sentido aunque hoy no actúe.
 */
import { describe, expect, it } from 'vitest';
import { calcularJubilacionConParametros } from './calculo.ts';
import { crearContexto } from './contexto.ts';
import { parametrosDelRepositorio } from './parametros-datos.ts';
import type { ParametrosJubilacion } from './parametros.ts';
import type { Modalidad } from './tipos.ts';

const P = parametrosDelRepositorio();
const ESC = { ipc: 0.02 } as const;
const MAXIMA_2021 = P.pensionMaxima.valores.get(2021) ?? Number.NaN;
/** Tope de las normas de 2021: 0,50 % menos por trimestre o fracción (art. 210.3, redacción de 2015). */
const conTope = (maxima: number, meses: number) => maxima * (1 - 0.005 * Math.ceil(meses / 3));

function calculo(
  lectura: 'A' | 'B' | undefined,
  baseMensual = 20000,
  modalidad: Modalidad = 'anticipada-voluntaria',
  params: ParametrosJubilacion = P,
) {
  return calcularJubilacionConParametros(
    params,
    [{ desde: '1990-01', hasta: '2026-05', baseMensual }],
    '1963-06-01',
    '2026-06-01',
    modalidad,
    {
      escenario: ESC,
      usarOpcion25Anos: false,
      actualizarBases: true,
      // Sin el tope de las bases: la pensión supera la máxima con holgura, el caso de la respuesta.
      topeBases: false,
      ...(lectura === undefined ? {} : { lecturas: { salvaguardaDT34: lectura } }),
    },
  );
}
const tiene = (r: ReturnType<typeof calculo>) => r.pasos.some((p) => p.id === 'salvaguarda-dt34');

describe('los 960 coeficientes de la DT 34.ª.2 frente a las dos lecturas del suelo', () => {
  const casos = [...P.coeficientesVoluntariaLimite].map(([id, pct]) => {
    const [anio, , meses] = id.split('-');
    return { id, anio: Number(anio), meses: Number(meses), pct };
  });

  it('son 960: cuatro tramos, veinticuatro meses, de 2024 a 2033', () => {
    expect(casos).toHaveLength(960);
  });

  it.each([0, 0.01, 0.02, 0.03, 0.05])(
    'con un IPC de %s, el suelo de la lectura A supera a los cuadros en todos los casos y el de la B, en ninguno',
    (ipc) => {
      const ctx = crearContexto(P, { escenario: { ipc } });
      const conA: string[] = [];
      const conB: string[] = [];
      for (const { id, anio, meses, pct } of casos) {
        const cuadro = ctx.pensionMaxima(anio).valor * (1 - pct / 100);
        if (conTope(ctx.pensionMaximaSoloIPC(anio).valor, meses) > cuadro) conA.push(id);
        if (conTope(MAXIMA_2021, meses) > cuadro) conB.push(id);
      }
      expect(conA).toHaveLength(casos.length);
      expect(conB).toEqual([]);
    },
  );
});

describe('el motor con la lectura por defecto (B)', () => {
  it('2026, 24 meses y menos de 38 años y 6 meses: 3.053,88 con B y 3.218,03 con A', () => {
    const b = calculo(undefined);
    expect(b.pensionMensual).toBe(calculo('B').pensionMensual);
    // 3.359,60 × (1 − 9,10 %); el suelo es 2.707,49 × (1 − 0,50 % × 8) = 2.599,19.
    expect(b.pensionMensual).toBeCloseTo(3359.6 * (1 - 0.091), 6);
    expect(b.pensionMensual).toBeGreaterThan(conTope(MAXIMA_2021, 24));
    expect(tiene(b)).toBe(false);
    // 3.175,04 (2024) × 1,028 × 1,027 × (1 − 0,50 % × 8).
    const a = calculo('A');
    expect(a.pensionMensual).toBeCloseTo(3175.04 * 1.028 * 1.027 * 0.96, 6);
    expect(tiene(a)).toBe(true);
  });

  it('el suelo está programado: si la pensión máxima no hubiera subido desde 2021, actuaría', () => {
    const sinSubidas: ParametrosJubilacion = {
      ...P,
      pensionMaxima: {
        ...P.pensionMaxima,
        valores: new Map(
          [...P.pensionMaxima.valores].map(([a, v]) => [a, Math.min(v, MAXIMA_2021)]),
        ),
      },
    };
    const r = calculo(undefined, 20000, 'anticipada-voluntaria', sinSubidas);
    expect(r.pensionMensual).toBeCloseTo(conTope(MAXIMA_2021, 24), 6);
    const paso = r.pasos.find((p) => p.id === 'salvaguarda-dt34');
    expect(paso?.articulo).toBe('DT 34.ª.1 TRLGSS');
    expect(paso?.parametros).toContain(
      'parametros/jubilacion-anticipada-reglas.json#salvaguarda-dt34-anio-normas',
    );
    expect(paso?.parametros).toContain('parametros/pension-maxima.json#2021');
  });

  it('no afecta a la anticipada voluntaria por debajo de la máxima', () => {
    expect(calculo('A', 2500).pensionMensual).toBe(calculo('B', 2500).pensionMensual);
    expect(tiene(calculo('A', 2500))).toBe(false);
  });
});
