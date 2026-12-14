/**
 * `npm run test:e2e:cambiados` (fase RP): ejecuta solo las especificaciones de Playwright afectadas por
 * los cambios respecto a `origin/main`, o un conjunto de humo si el cambio es compartido o no se sabe.
 * La tabla de correspondencias está en `scripts/lib/correspondencias-pruebas.ts`. El CI no usa este script.
 *
 * Opciones: `--base <rama>` (por defecto origin/main), `--listar` (solo muestra el plan),
 * `--solo-escritorio` (también en el modo de especificaciones). Variable `E2E_SIN_COMPILAR=1`: no
 * recompila `dist/` (lo usa `comprobar:pr`, que acaba de compilar).
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECCIONES } from '../src/modules/secciones.ts';
import { ficherosCambiados } from './lib/cambiados.ts';
import {
  especificacionesDisponibles,
  GREP_HUMO,
  grepPorRuta,
  planificarE2e,
} from './lib/pruebas-cambiados.ts';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const base = args.includes('--base')
  ? args[args.indexOf('--base') + 1]
  : (process.env['PR_BASE'] ?? 'origin/main');
const soloListar = args.includes('--listar');
const soloEscritorio = args.includes('--solo-escritorio');

const slugs = SECCIONES.map((s) => s.slug);
const rutasWeb = ['/', ...slugs.map((s) => `/${s}`), '/fuentes', '/cambios', '/diseno'];
const cambiados = ficherosCambiados(base);
const plan = planificarE2e(cambiados, slugs, rutasWeb, especificacionesDisponibles(RAIZ));

function playwright(extra: string[]): number {
  const orden = ['playwright', 'test', '--trace', 'off', ...extra];
  console.log(`> npx ${orden.join(' ')}`);
  if (soloListar) return 0;
  return spawnSync('npx', orden, { cwd: RAIZ, stdio: 'inherit', env: process.env }).status ?? 1;
}

console.log(`Ficheros cambiados respecto a ${base}: ${cambiados.length}`);
if (plan.modo === 'nada') {
  console.log('Ningún cambio afecta a la interfaz: no se ejecuta Playwright.');
  process.exit(0);
}
if (plan.modo === 'humo') {
  console.log(
    `Cambio compartido o desconocido (${plan.motivos.join('; ')}): conjunto de humo, una prueba por ruta, solo escritorio.`,
  );
  process.exit(playwright(['e2e/sitio.spec.ts', '--project=escritorio', '-g', GREP_HUMO]));
}
console.log(`Rutas afectadas: ${plan.rutas.join(', ') || '(ninguna)'}`);
console.log(`Especificaciones: ${plan.especificaciones.join(', ') || '(ninguna)'}`);
const proyecto = soloEscritorio ? ['--project=escritorio'] : [];
let estado = 0;
if (plan.especificaciones.length > 0) estado = playwright([...plan.especificaciones, ...proyecto]);
if (estado === 0 && plan.rutas.length > 0) {
  estado = playwright(['e2e/sitio.spec.ts', ...proyecto, '-g', grepPorRuta(plan.rutas)]);
}
process.exit(estado);
