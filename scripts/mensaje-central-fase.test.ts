/**
 * Fase RM: el bloque «Lo esencial» de la portada no escribe cifras a mano en sus textos visibles (regla
 * a de CLAUDE.md). Las pruebas de contenido, voz y cifras del bloque están en
 * `src/app/mensaje-central/mensaje-central.test.tsx`.
 */
import { describe, expect, it } from 'vitest';
import { textosConCifras } from './lib/textos-con-cifras.ts';

describe('fase RM: bloque «Lo esencial» de la portada', () => {
  it.each(['src/app/mensaje-central/MensajeCentral.tsx', 'src/app/Inicio.tsx'])(
    'no escribe cifras a mano en los textos visibles de %s',
    (ruta) => {
      expect(textosConCifras(ruta)).toEqual([]);
    },
  );
});

describe('fase RCG: contador de gasto público de la portada', () => {
  it.each(['src/app/contador-gasto/ContadorGasto.tsx'])(
    'no escribe cifras a mano en los textos visibles de %s',
    (ruta) => {
      expect(textosConCifras(ruta)).toEqual([]);
    },
  );
});
