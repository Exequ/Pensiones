/**
 * `npm run comprobar:pr` (fase RP): la comprobación local antes de un PR, en este orden y parando en
 * el primer fallo: lint (incluye validate:data) · tsc forzado · pruebas de unidad afectadas · build ·
 * pruebas de interfaz afectadas. El CI ejecuta la suite completa en todos los PR y decide el merge.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PASOS: readonly { nombre: string; orden: readonly string[]; env?: Record<string, string> }[] =
  [
    { nombre: 'lint', orden: ['npm', 'run', 'lint'] },
    { nombre: 'tipos (tsc -b --force)', orden: ['npx', 'tsc', '-b', '--force'] },
    { nombre: 'pruebas de unidad afectadas', orden: ['npm', 'run', 'test:cambiados'] },
    { nombre: 'compilación', orden: ['npm', 'run', 'build'] },
    {
      nombre: 'pruebas de interfaz afectadas',
      orden: ['npm', 'run', 'test:e2e:cambiados'],
      // `dist/` acaba de compilarse en el paso anterior: Playwright no lo recompila.
      env: { E2E_SIN_COMPILAR: '1' },
    },
  ];

const inicio = Date.now();
const tiempos: string[] = [];
for (const [i, paso] of PASOS.entries()) {
  console.log(`\n=== [${i + 1}/${PASOS.length}] ${paso.nombre} ===`);
  const t = Date.now();
  const [cmd = 'npm', ...resto] = paso.orden;
  const r = spawnSync(cmd, resto, {
    cwd: RAIZ,
    stdio: 'inherit',
    env: { ...process.env, ...paso.env },
  });
  const seg = Math.round((Date.now() - t) / 1000);
  tiempos.push(`${paso.nombre}: ${seg} s`);
  if (r.status !== 0) {
    console.error(
      `\nFALLA en «${paso.nombre}» tras ${seg} s. No se ejecutan los pasos siguientes.`,
    );
    process.exit(r.status ?? 1);
  }
}
console.log(
  `\nTodo en verde (${Math.round((Date.now() - inicio) / 1000)} s):\n  ${tiempos.join('\n  ')}`,
);
console.log('El CI ejecuta la suite completa (Vitest y Playwright) antes del merge.');
