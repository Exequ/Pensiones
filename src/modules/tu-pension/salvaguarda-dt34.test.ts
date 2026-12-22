/**
 * La DT 34.ª en los textos de «Calcula tu pensión» (fase RA5): el año de las normas sale de /data y la
 * lectura se mide como las demás (una cifra y la línea con la otra interpretación).
 */
import { describe, expect, it } from 'vitest';
import { ejecutarJubilacion } from '../../engine/comparar-lecturas';
import type { EntradaJubilacion } from '../../engine/fachada';
import { crearMotorDelRepositorio } from './motor';
import { efectoPorLectura, filasDelPanel, textosDeLectura } from './supuestos';
import { anioNormasDT34, ID_LECTURA_DT34, textoLecturaDT34 } from './texto-dt34';
import { TEXTOS_LECTURAS } from './textos-lecturas';

const configuracion = { escenario: { ipc: 0.02 } } as const;

function efecto(baseMensual: number) {
  const entrada: EntradaJubilacion = {
    carrera: [{ desde: '1985-01', hasta: '2026-12', baseMensual }],
    nacimiento: '1963-01-01',
    fechaJubilacion: '2027-01-01',
    modalidad: 'anticipada-voluntaria',
    opciones: { aplicarMinimos: false, usarOpcion25Anos: false },
  };
  const base = ejecutarJubilacion(crearMotorDelRepositorio(configuracion), entrada);
  if (!base.ok) throw new Error('el caso no se calcula');
  return efectoPorLectura(entrada, configuracion, base, crearMotorDelRepositorio).get(
    ID_LECTURA_DT34,
  );
}

describe('lectura salvaguardaDT34 en la interfaz', () => {
  it('con la pensión por encima del límite, la alternativa (A) cambia el importe', () => {
    const e = efecto(20000);
    expect(e?.afecta).toBe(true);
    expect(e?.alternativas.map((a) => a.valor)).toEqual(['A']);
    expect(e?.texto).toContain(textoLecturaDT34().valores['A']?.etiqueta);
  });

  it('con la pensión por debajo del límite no cambia nada', () => {
    expect(efecto(2000)?.afecta).toBe(false);
  });

  it('el valor por defecto es B, con aviso y sus dos opciones explicadas', () => {
    const fila = filasDelPanel().find((l) => l.id === ID_LECTURA_DT34);
    expect([fila?.valorActual, fila?.estado, fila?.aviso]).toEqual(['B', 'provisional', true]);
    expect(fila?.opciones.map((o) => o.valor)).toEqual(['A', 'B']);
    expect(fila?.opciones.every((o) => o.queCambia.length > 20)).toBe(true);
  });

  it('el año de las normas sale de /data y los textos lo usan; los genéricos no llevan cifras', () => {
    expect(anioNormasDT34()).toBe('2021');
    expect(textosDeLectura(ID_LECTURA_DT34)).toEqual(textoLecturaDT34('2021'));
    expect(JSON.stringify(textoLecturaDT34('AAAA'))).not.toMatch(/\d/);
    expect(JSON.stringify(TEXTOS_LECTURAS[ID_LECTURA_DT34])).not.toMatch(/\d/);
  });
});
