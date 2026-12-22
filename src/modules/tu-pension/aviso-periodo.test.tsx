/**
 * Aviso de las pagas extraordinarias (fase RA5): cuando la incapacidad o la supervivencia no se reconocen
 * por falta de periodo cotizado, el resultado dice que los días por pagas extraordinarias también cuentan.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AVISO_PAGAS_EXTRAORDINARIAS } from '../../engine/comun/periodo-minimo';
import { calcularTuPension, type Dependencias } from './calcular';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { FORMULARIO_BASE, FORMULARIO_INCAPACIDAD, FORMULARIO_VIUDEDAD } from './pruebas';
import { catalogoPorDefecto } from './referencias-datos';
import { Resultado } from './Resultado';
import type { FormularioTuPension } from './tipos';

const deps: Dependencias = {
  fabricaMotor: crearMotorDelRepositorio,
  leerReferencia: leerReferenciaDeRepositorio,
  catalogo: catalogoPorDefecto(),
};

function modelo(f: FormularioTuPension) {
  const r = calcularTuPension(f, deps);
  if (r.tipo !== 'resultado') throw new Error(`no es un resultado: ${r.tipo}`);
  return r.modelo;
}

describe('aviso de las pagas extraordinarias', () => {
  it.each([
    ['incapacidad permanente', { ...FORMULARIO_INCAPACIDAD, inicioMes: '1', inicioAnio: '2025' }],
    ['viudedad', { ...FORMULARIO_VIUDEDAD, inicioMes: '2', inicioAnio: '2025' }],
  ])('%s sin periodo suficiente: una sola vez, junto al resultado', (_, f) => {
    const m = modelo(f);
    expect(m.estado).toBe('no-causa-derecho');
    expect(m.avisoPeriodo).toBe(AVISO_PAGAS_EXTRAORDINARIAS);
    expect(m.avisos).not.toContain(AVISO_PAGAS_EXTRAORDINARIAS);
    const html = renderToStaticMarkup(
      <Resultado modelo={m} ipcUsado={undefined} bases={undefined} />,
    );
    expect(html.split(AVISO_PAGAS_EXTRAORDINARIAS)).toHaveLength(2);
  });

  it.each([
    ['incapacidad con derecho', FORMULARIO_INCAPACIDAD],
    ['viudedad con derecho', FORMULARIO_VIUDEDAD],
    ['jubilación', FORMULARIO_BASE],
  ])('%s: sin aviso', (_, f) => {
    expect(modelo(f).avisoPeriodo).toBeUndefined();
  });

  it('jubilación sin quince años: sin aviso, porque la ley excluye las pagas extraordinarias', () => {
    const m = modelo({ ...FORMULARIO_BASE, inicioMes: '1', inicioAnio: '2015' });
    expect(m.estado).toBe('no-causa-derecho');
    expect(m.avisoPeriodo).toBeUndefined();
    expect(m.avisos).not.toContain(AVISO_PAGAS_EXTRAORDINARIAS);
  });
});
