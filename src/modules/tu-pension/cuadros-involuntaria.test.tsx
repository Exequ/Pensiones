/**
 * Los cuadros de la voluntaria en la anticipada por causa no imputable (fase RA7): el importe, la línea
 * de aviso, los pasos y el enlace, con el formulario de la página.
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { formatearEuros } from '../../engine/formato';
import { calcularTuPension, type Dependencias } from './calcular';
import { escribirEnlace } from './enlace';
import { InterpretacionesAplicadas } from './InterpretacionesAplicadas';
import { interpretacionesQueCambian } from './interpretaciones-aplicadas';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { FORMULARIO_BASE } from './pruebas';
import { catalogoPorDefecto } from './referencias-datos';
import type { FormularioTuPension } from './tipos';

afterEach(cleanup);

const deps: Dependencias = {
  fabricaMotor: crearMotorDelRepositorio,
  leerReferencia: leerReferenciaDeRepositorio,
  catalogo: catalogoPorDefecto(),
};

const LECTURA = 'jubilacion.cuadrosVoluntariaEnInvoluntaria';
const AVISO =
  'La Seguridad Social aplica aquí los coeficientes de la jubilación voluntaria porque dan una pensión mayor. Es un criterio suyo, no una regla de la ley.';

/** Jubilación en julio de 2026, con 24 meses de anticipación y 36 años y 8 meses cotizados. */
const INVOLUNTARIA: FormularioTuPension = {
  ...FORMULARIO_BASE,
  nacimientoMes: '9',
  nacimientoAnio: '1961',
  hechoCausanteMes: '7',
  hechoCausanteAnio: '2026',
  edadAnios: '64',
  edadMeses: '10',
  modalidad: 'anticipada-involuntaria',
  mesesDemandante: '6',
  ceseCausaTasada: 'si',
  inicioMes: '11',
  inicioAnio: '1989',
  baseMensual: '3300',
  aplicarMinimos: false,
};
const SOLO_LEY = { [LECTURA]: 'solo-art-207' };

function respuesta(f: FormularioTuPension) {
  const r = calcularTuPension(f, deps);
  if (r.tipo !== 'resultado') throw new Error(`no es un resultado: ${r.tipo}`);
  return r;
}
function linea(f: FormularioTuPension): string {
  const r = respuesta(f);
  const { container } = render(
    <InterpretacionesAplicadas
      lecturas={r.lecturas}
      {...(f.modalidad ? { modalidad: f.modalidad } : {})}
    />,
  );
  return container.textContent;
}
const texto = (f: FormularioTuPension) => JSON.stringify(respuesta(f)).replace(/\s+/g, ' ');
const euros = (v: number) => formatearEuros(v, { decimales: 2 }).replace(/\s+/g, ' ');

describe('cuadros de la voluntaria en la involuntaria (fase RA7)', () => {
  it('con la pensión algo mayor que la máxima, el importe sube y sale solo la frase del aviso', () => {
    expect(texto(INVOLUNTARIA)).toContain(euros(3053.88));
    expect(linea(INVOLUNTARIA)).toBe(AVISO);
  });

  it('el desglose enseña las dos pensiones y dice que se aplica la mayor', () => {
    const t = texto(INVOLUNTARIA);
    expect(t).toContain('Se aplica la mayor');
    // La primera mención del INSS lleva su nombre completo.
    expect(t).toContain('4/2024 del Instituto Nacional de la Seguridad Social (INSS)');
    expect(t).not.toContain('Límite de la pensión máxima reducido');
  });

  it.each([
    ['por debajo de la máxima', { baseMensual: '3000' }],
    ['muy por encima de la máxima, donde gana la ley', { baseMensual: '6000' }],
    ['con menos de 35 años cotizados', { inicioAnio: '1992' }],
    ['en la anticipada voluntaria', { modalidad: 'anticipada-voluntaria' }],
  ] as const)('%s, la línea no sale y la otra lectura da lo mismo', (_, cambio) => {
    const f: FormularioTuPension = { ...INVOLUNTARIA, ...cambio };
    const filas = interpretacionesQueCambian(respuesta(f).lecturas, f.modalidad);
    expect(filas.map((x) => x.id)).not.toContain(LECTURA);
    expect(linea(f)).not.toContain(AVISO);
    cleanup();
  });

  it('con la lectura alternativa (enlace antiguo) se dice cuál se aplica y cuánto sería con la otra', () => {
    const l = linea({ ...INVOLUNTARIA, lecturas: SOLO_LEY }).replace(/\s+/g, ' ');
    expect(l).not.toContain(AVISO);
    expect(l).toContain(euros(3053.88));
  });

  it('la lectura solo se escribe en el enlace de la involuntaria', () => {
    expect(escribirEnlace({ ...INVOLUNTARIA, lecturas: SOLO_LEY })).toContain(LECTURA);
    expect(
      escribirEnlace({
        ...INVOLUNTARIA,
        modalidad: 'anticipada-voluntaria',
        lecturas: SOLO_LEY,
      }),
    ).not.toContain(LECTURA);
  });
});
