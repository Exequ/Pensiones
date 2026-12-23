/** Detector de restos de trabajo interno (`scripts/lib/texto-interno.ts`): una muestra por patrón. */
import { describe, expect, it } from 'vitest';
import { PATRONES_TEXTO_INTERNO, puntuacionSueltaEn, textoInternoEn } from './lib/texto-interno.ts';

const MUESTRAS: Readonly<Record<string, string>> = {
  'nombre de columna o de fichero': 'La columna «pensiones_oct» es de octubre.',
  'nombre de fichero de datos': 'Como en escenarios.csv.',
  script: 'Las comprobaciones están en el script de extracción.',
  '«fichero de origen», «otro fichero»': 'Tomados de los ficheros de origen.',
  'véase notes': 'Las de mayor importe (véase notes).',
  'estado de una tarea': 'Jubilación anticipada (disponible).',
  'primera versión': 'Es la primera versión del modelo.',
  'notación del código («g e IPC», «g = »)': 'El salario real (g) y los precios.',
  'edad abreviada («38a6m»)': 'Con menos de 38a6m cotizados.',
};

describe('restos de trabajo interno en los textos', () => {
  it('cada patrón tiene su muestra y la detecta', () => {
    expect(Object.keys(MUESTRAS).sort()).toEqual(
      PATRONES_TEXTO_INTERNO.map((p) => p.nombre).sort(),
    );
    for (const [nombre, frase] of Object.entries(MUESTRAS))
      expect(
        textoInternoEn(frase).map((h) => h.nombre),
        frase,
      ).toContain(nombre);
  });

  it('no marca texto normal', () => {
    expect(
      textoInternoEn('Con 38 años y 6 meses cotizados, la pensión es del 100 %. Queda fuera: …'),
    ).toEqual([]);
  });

  it('detecta un espacio antes de la puntuación, no los signos de una fórmula', () => {
    expect(puntuacionSueltaEn(['Coinciden en 74 años .'])).toHaveLength(1);
    expect(puntuacionSueltaEn(['Coinciden en 74 ; difieren en 2.'])).toHaveLength(1);
    expect(puntuacionSueltaEn(['En 2025, 9,3 millones: 1,5 %.'])).toEqual([]);
  });
});
