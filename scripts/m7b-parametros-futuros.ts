/**
 * Parámetros legales proyectados que necesita la cohorte de 2001 de M7b (`modelos/m7/m7b_cohorte2001.py`):
 * base máxima (DT 38.ª) y pensión máxima (DT 39.ª) de cada año hasta el de jubilación, tal como las lee el
 * motor de la web con sus lecturas por defecto y un IPC anual constante en los años sin dato. No forma parte
 * de la web: lo llama el modelo.
 *
 * Uso: npx tsx scripts/m7b-parametros-futuros.ts ipc anio_fin salida.json
 *   ipc        fracción anual del IPC de los años sin dato (0,02 = 2 %, el escenario base de M2 a M4)
 *   anio_fin   último año que se escribe
 */
import { writeFileSync } from 'node:fs';
import { crearContexto } from '../src/engine/jubilacion/contexto.ts';
import { LECTURAS_POR_DEFECTO } from '../src/engine/jubilacion/tipos.ts';
import { parametrosDesdeDisco } from './lib/motor-jubilacion.ts';

const [ipcTexto, finTexto, salida] = process.argv.slice(2);
if (ipcTexto === undefined || finTexto === undefined || salida === undefined) {
  console.error('Uso: npx tsx scripts/m7b-parametros-futuros.ts ipc anio_fin salida.json');
  process.exit(2);
}
const ipc = Number(ipcTexto);
const anioFin = Number(finTexto);
const params = parametrosDesdeDisco();
const ctx = crearContexto(params, { escenario: { ipc } });
const anios: Record<
  string,
  { baseMaximaMensual: number; pensionMaximaMensual: number; revalorizacionPct: number }
> = {};
for (let y = 2025; y <= anioFin; y++) {
  anios[String(y)] = {
    baseMaximaMensual: ctx.baseMaxima(y).valor,
    pensionMaximaMensual: ctx.pensionMaxima(y).valor,
    revalorizacionPct: y <= params.revalorizacion.ultimo ? ctx.revalorizacionPct(y) : ipc * 100,
  };
}
writeFileSync(
  salida,
  JSON.stringify(
    {
      ipc,
      ultimoAnioConDato: {
        baseMaxima: params.baseMaxima.ultimo,
        pensionMaxima: params.pensionMaxima.ultimo,
        revalorizacion: params.revalorizacion.ultimo,
      },
      lecturas: {
        baseMaxima: LECTURAS_POR_DEFECTO.baseMaxima,
        pensionMaxima: LECTURAS_POR_DEFECTO.pensionMaxima,
        maximaDesde2051: LECTURAS_POR_DEFECTO.maximaDesde2051,
      },
      avisos: [...ctx.avisos].sort(),
      anios,
    },
    null,
    1,
  ) + '\n',
);
console.log(`Parámetros de 2025-${anioFin} escritos en ${salida}`);
