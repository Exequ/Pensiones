// @vitest-environment node
/**
 * Configuración única de las lecturas abiertas (`lecturas-por-defecto.json`): cubre exactamente
 * las lecturas del registro, sus valores son alternativas válidas, cada entrada enlaza con su
 * pregunta actuarial y las decisiones tomadas constan en docs/DECISIONES_ACTUARIALES.md.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LECTURAS_INCAPACIDAD_POR_DEFECTO } from '../src/engine/incapacidad/tipos.ts';
import { LECTURAS_POR_DEFECTO } from '../src/engine/jubilacion/tipos.ts';
import { LECTURAS_ABIERTAS, lecturaPorId, valoresPorDefecto } from '../src/engine/lecturas.ts';
import { LECTURAS_MEI_POR_DEFECTO } from '../src/engine/mei/tipos.ts';
import { LECTURAS_PNC_POR_DEFECTO } from '../src/engine/no-contributivas/tipos.ts';
import { LECTURAS_SUPERVIVENCIA_POR_DEFECTO } from '../src/engine/supervivencia/tipos.ts';
import {
  CONFIG_LECTURAS,
  entradaDeLectura,
  porDefectoDelMotor,
} from '../src/engine/config/lecturas-por-defecto.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const claims = JSON.parse(readFileSync(path.join(RAIZ, 'docs/claims.json'), 'utf8')) as {
  claims: { id: string; revisionActuarial?: string; respuestaActuarial?: string }[];
};
const registro = readFileSync(path.join(RAIZ, 'docs/DECISIONES_ACTUARIALES.md'), 'utf8');

describe('configuración única de las lecturas abiertas', () => {
  it('tiene exactamente las lecturas del registro, sin repetir ninguna', () => {
    const ids = CONFIG_LECTURAS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(LECTURAS_ABIERTAS.map((l) => l.id).sort());
  });

  it('cada valor es una alternativa de la lectura y el registro lo lee de la configuración', () => {
    for (const l of LECTURAS_ABIERTAS) {
      const e = entradaDeLectura(l.id);
      expect(l.alternativas, l.id).toContain(e.valor);
      expect(l.porDefecto, l.id).toBe(e.valor);
      expect(l.estado, l.id).toBe(e.estado);
      expect(l.fechaEstado, l.id).toBe(e.fecha);
      expect(e.pregunta, l.id).toBe(l.preguntaActuarial);
    }
    expect(valoresPorDefecto()).toEqual(
      Object.fromEntries(CONFIG_LECTURAS.map((e) => [e.id, e.valor])),
    );
  });

  it('las constantes de cada motor salen de la configuración', () => {
    expect(LECTURAS_POR_DEFECTO).toEqual(porDefectoDelMotor('jubilacion'));
    expect(LECTURAS_INCAPACIDAD_POR_DEFECTO).toEqual(porDefectoDelMotor('incapacidad'));
    expect(LECTURAS_SUPERVIVENCIA_POR_DEFECTO).toEqual(porDefectoDelMotor('supervivencia'));
    expect(LECTURAS_PNC_POR_DEFECTO).toEqual(porDefectoDelMotor('no-contributivas'));
    expect(LECTURAS_MEI_POR_DEFECTO).toEqual(porDefectoDelMotor('mei'));
  });

  it('cada entrada enlaza con una afirmación de docs/claims.json: pendiente o revisada con su respuesta actuarial (una lectura pendiente exige afirmación pendiente)', () => {
    // Desde los Ajustes actuariales 3 una afirmación puede estar revisada y seguir enlazada a una lectura
    // (la lectura conserva su estado, decidida o provisional); solo se relaja «pendiente» → «pendiente o revisada».
    const porId = new Map(claims.claims.map((c) => [c.id, c]));
    for (const e of CONFIG_LECTURAS) {
      const c = porId.get(e.pregunta);
      expect(c, `${e.id}: ${e.pregunta}`).toBeDefined();
      expect(['pendiente', 'revisada'], `${e.id}: ${e.pregunta}`).toContain(c?.revisionActuarial);
      if (e.estado === 'pendiente') expect(c?.revisionActuarial, e.id).toBe('pendiente');
      if (c?.revisionActuarial === 'revisada')
        expect(c.respuestaActuarial, `${e.id}: ${e.pregunta}`).toMatch(/^Tanda \d, parte [A-C]/);
    }
  });

  it('todas las lecturas llevan motivo, expuesto por el registro, y el recuento por estado es el de la fase RA7', () => {
    for (const l of LECTURAS_ABIERTAS) expect(l.motivo, l.id).toMatch(/\S/);
    const estados = LECTURAS_ABIERTAS.map((l) => l.estado);
    // Revisión actuarial del 14-11-2026 (Ajustes actuariales 1) y del 16-11-2026 (tanda 3: las lagunas del
    // accidente no laboral pasan de pendiente a provisional).
    // Cuarta tanda (19-11-2026): el redondeo de la edad de la carencia pasa de provisional a decidida.
    // Fase RS4 (22-12-2026): dos lecturas de los autónomos, provisionales.
    // Fase RA5 (22-12-2026): las cuatro pendientes se deciden (una) o pasan a provisionales (tres).
    // Fase RA6 (22-12-2026): la de los meses exentos de los autónomos se separa en dos, una provisional
    // (porcentaje y periodo mínimo) y otra pendiente (demora).
    // Fase RA7 (22-12-2026): los cuadros de la voluntaria en la involuntaria, provisional.
    expect(estados.filter((e) => e === 'decidida')).toHaveLength(19);
    expect(estados.filter((e) => e === 'provisional')).toHaveLength(16);
    expect(estados.filter((e) => e === 'pendiente')).toHaveLength(1);
    expect(lecturaPorId('jubilacion.interpolacionIPC')?.estado).toBe('decidida');
    expect(lecturaPorId('incapacidad.lagunasAccidenteNoLaboral')?.estado).toBe('provisional');
  });

  it('fases RA5 y RA7 (22-12-2026): valores, estados y avisos de la respuesta actuarial', () => {
    const esperado = [
      ['jubilacion.salvaguardaDT34', 'B', 'provisional', true],
      ['jubilacion.cuadrosVoluntariaEnInvoluntaria', 'mas-favorable', 'provisional', true],
      ['jubilacion.maximaEnParcial', 'antes-de-reducir', 'provisional', true],
      ['jubilacion.minimaParcial', 'siempre-mayores-de-65', 'decidida', false],
      ['jubilacion.baseActiva', 'con-complemento-demora', 'provisional', false],
      ['supervivencia.carenciaFamiliaresAccidenteNoLaboral', 'exenta', 'provisional', false],
    ] as const;
    for (const [id, valor, estado, aviso] of esperado) {
      const l = lecturaPorId(id);
      expect([l?.porDefecto, l?.estado, l?.aviso, l?.fechaEstado], id).toEqual([
        valor,
        estado,
        aviso,
        '2026-12-22',
      ]);
    }
    // Fase RA6: las de los autónomos.
    const ra6 = [
      ['jubilacion.mesesExentosPorcentaje', 'no-cuentan', 'provisional', false, 'media'],
      ['jubilacion.mesesExentosDemora', 'cotizados', 'pendiente', true, 'baja'],
      [
        'jubilacion.lagunasCeseSinTablaGeneral',
        'minima-del-regimen',
        'provisional',
        false,
        'media',
      ],
    ] as const;
    for (const [id, valor, estado, aviso, confianza] of ra6) {
      const l = lecturaPorId(id);
      expect([l?.porDefecto, l?.estado, l?.aviso], id).toEqual([valor, estado, aviso]);
      expect(entradaDeLectura(id).motivo, id).toMatch(new RegExp(`^Confianza ${confianza}\\.`));
    }
    // El aviso junto al resultado es una marca propia, no depende del estado: solo estas cinco.
    expect(LECTURAS_ABIERTAS.filter((l) => l.aviso).map((l) => l.id)).toEqual([
      'jubilacion.lagunasAnterioresAlPrimerAlta',
      'jubilacion.salvaguardaDT34',
      'jubilacion.cuadrosVoluntariaEnInvoluntaria',
      'jubilacion.maximaEnParcial',
      'jubilacion.mesesExentosDemora',
    ]);
    // El límite de rentas de la no contributiva con tercera persona se apoya en el art. 363.2.
    const pnc = lecturaPorId('no-contributivas.limiteConTerceraPersona')?.motivo ?? '';
    expect(pnc).toContain('art. 363.2');
    expect(pnc).not.toContain('363.1.d');
  });

  it('la confianza actuarial del motivo va en palabras o como porcentaje de la revisión del 14-11-2026, nunca con otra cifra', () => {
    // Fase 2-E: solo palabras. Desde el 14-11-2026 la revisión da porcentajes: «con confianza del 85 al 95 %»
    // o «del 70 %» (con espacio de no separación antes de «%»).
    const porcentaje = /confianza del \d{2}(?: al \d{2})?\u00a0%/;
    for (const e of CONFIG_LECTURAS) {
      if (e.motivo === undefined) continue;
      for (const frase of e.motivo.split(/(?<=\.)\s/)) {
        if (!/confianza/i.test(frase) || !/\d/.test(frase)) continue;
        expect(frase, `${e.id}: ${frase}`).toMatch(porcentaje);
        // Un solo bloque de cifras (el porcentaje o su intervalo) en la frase de la confianza, más la fecha de la revisión.
        expect(frase.replace(/\d{1,2}-\d{2}-\d{4}/, '').replace(porcentaje, ''), e.id).not.toMatch(
          /\d/,
        );
      }
    }
  });

  it('los valores por defecto que cambiaron: el suelo del factor (Fase 2-E, provisional) y las lagunas del accidente no laboral (14-11-2026, vuelve a sin-integrar; el 16-11-2026 pasa de pendiente a provisional sin cambiar el valor)', () => {
    expect(lecturaPorId('jubilacion.actualizacionFactorMinimo')?.estado).toBe('provisional');
    expect(entradaDeLectura('jubilacion.actualizacionFactorMinimo').valor).toBe('suelo-1');
    expect(lecturaPorId('incapacidad.lagunasAccidenteNoLaboral')?.estado).toBe('provisional');
    expect(entradaDeLectura('incapacidad.lagunasAccidenteNoLaboral').valor).toBe('sin-integrar');
  });

  it('los cambios de estado del 14-11-2026 llevan esa fecha y el valor no cambia (salvo las lagunas del accidente no laboral)', () => {
    const decididas = [
      ['jubilacion.opcion25EnUltimoDia2040', 'incluida'],
      ['jubilacion.fraccionDemora', 'desde-segundo-anio'],
      ['supervivencia.ventanaBaseReguladora', 'anterior-al-mes-previo'],
      ['jubilacion.referenciaBaseMinimaLagunas', 'mes-de-la-laguna'],
      ['jubilacion.interpolacionIPC', 'mensual-ine'],
      ['incapacidad.divisorPeriodoCorto', 'coeficiente-rd-1799-1985'],
    ] as const;
    const provisionales = [
      ['incapacidad.computoFiccion', 'meses'],
      ['incapacidad.diasCotizadosParcial', 'naturales'],
      ['supervivencia.diasCotizados', 'naturales'],
    ] as const;
    for (const [id, valor] of decididas) {
      const e = entradaDeLectura(id);
      expect([e.estado, e.valor, e.fecha], id).toEqual(['decidida', valor, '2026-11-14']);
    }
    for (const [id, valor] of provisionales) {
      const e = entradaDeLectura(id);
      expect([e.estado, e.valor, e.fecha], id).toEqual(['provisional', valor, '2026-11-14']);
    }
    // Siguen provisionales; su motivo da la confianza en palabras y la alternativa.
    for (const id of [
      'jubilacion.lagunasAnterioresAlPrimerAlta',
      'jubilacion.actualizacionFactorMinimo',
      'supervivencia.carenciaFamiliaresAccidenteNoLaboral',
      'supervivencia.comparacionCompensatoria',
      'supervivencia.reduccionLimiteConjunto',
      'no-contributivas.limiteConTerceraPersona',
    ]) {
      const e = entradaDeLectura(id);
      expect(e.estado, id).toBe('provisional');
      expect(e.motivo, id).toMatch(/^Confianza (media|baja)\./);
    }
    expect(entradaDeLectura('no-contributivas.limiteConTerceraPersona').motivo).toContain(
      'guía del IMSERSO',
    );
  });

  it('cuarta tanda (19-11-2026): el redondeo de la edad de la carencia se decide sin cambiar el valor, y cada provisional cita su norma y su alternativa', () => {
    const e = entradaDeLectura('incapacidad.redondeoEdadCarencia');
    expect([e.estado, e.valor, e.fecha]).toEqual(['decidida', 'sin-redondeo', '2026-11-19']);
    expect(e.motivo).toContain('art. 195.3');
    const provisionales = LECTURAS_ABIERTAS.filter((l) => l.estado === 'provisional');
    expect(provisionales).toHaveLength(16);
    for (const l of provisionales) {
      expect(l.motivo, l.id).toContain('Alternativa:');
      // La alternativa citada existe en el registro (es la que no es por defecto).
      expect(l.alternativas.filter((a) => a !== l.porDefecto).length, l.id).toBeGreaterThan(0);
    }
  });

  it('el registro de decisiones (docs/DECISIONES_ACTUARIALES.md) lista todas las lecturas y su estado', () => {
    for (const e of CONFIG_LECTURAS) {
      // La fila de la tabla (no el primer párrafo que cite la lectura).
      const fila = registro.split('\n').find((l) => l.startsWith(`| \`${e.id}\``));
      expect(fila, `${e.id} sin fila en docs/DECISIONES_ACTUARIALES.md`).toBeDefined();
      expect(fila, e.id).toContain(e.estado);
      expect(fila, e.id).toContain(e.fecha);
      expect(fila, e.id).toContain(`\`${e.valor}\``);
    }
  });
});
