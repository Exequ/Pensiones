/**
 * `npm run test:cambiados` (fase RP): Vitest solo sobre lo afectado por los cambios respecto a
 * `origin/main` (`vitest related --run`). Si cambia el motor, los datos o la configuración
 * compartida, ejecuta la suite completa y lo dice. El CI ejecuta siempre la completa.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ficherosCambiados } from './lib/cambiados.ts';
import { planificarVitest, pruebasDeUnidad } from './lib/pruebas-cambiados.ts';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const base = args.includes('--base')
  ? args[args.indexOf('--base') + 1]
  : (process.env['PR_BASE'] ?? 'origin/main');
const soloListar = args.includes('--listar');

const cambiados = ficherosCambiados(base);
const plan = planificarVitest(cambiados, pruebasDeUnidad(RAIZ));
console.log(`Ficheros cambiados respecto a ${base}: ${cambiados.length}`);

if (plan.modo === 'nada') {
  console.log(`Vitest: nada que ejecutar (${plan.motivo}).`);
  process.exit(0);
}
const orden =
  plan.modo === 'completo' ? ['vitest', 'run'] : ['vitest', 'related', '--run', ...plan.ficheros];
if (plan.modo === 'completo') console.log(`Vitest: suite completa (${plan.motivo}).`);
else console.log(`Vitest: solo lo relacionado con ${plan.ficheros.length} fichero(s).`);
console.log(`> npx ${orden.join(' ')}`);
if (soloListar) process.exit(0);
process.exit(spawnSync('npx', orden, { cwd: RAIZ, stdio: 'inherit' }).status ?? 1);
