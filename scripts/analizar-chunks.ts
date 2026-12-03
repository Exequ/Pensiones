/**
 * Composición de los fragmentos de la compilación (fase R17a): compila con la configuración del
 * proyecto en un directorio temporal y escribe, por fragmento, sus módulos con el tamaño que aportan
 * (bytes sin comprimir tras la compilación), de mayor a menor.
 *
 * Uso: `npx tsx scripts/analizar-chunks.ts [salida.json]`.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build, type Plugin } from 'vite';

interface Fragmento {
  readonly fichero: string;
  readonly bytes: number;
  readonly modulos: readonly { readonly modulo: string; readonly bytes: number }[];
}

const fragmentos: Fragmento[] = [];
const raiz = process.cwd();

const analizar: Plugin = {
  name: 'analizar-chunks',
  generateBundle(_opciones, bundle) {
    for (const salida of Object.values(bundle)) {
      if (salida.type !== 'chunk') continue;
      const modulos = Object.entries(salida.modules)
        .map(([id, m]) => ({
          modulo: path.relative(raiz, id.replace(/^\0/, '')),
          bytes: m.renderedLength,
        }))
        .sort((a, b) => b.bytes - a.bytes);
      fragmentos.push({ fichero: salida.fileName, bytes: salida.code.length, modulos });
    }
  },
};

await build({
  logLevel: 'warn',
  plugins: [analizar],
  build: { outDir: mkdtempSync(path.join(tmpdir(), 'chunks-')), emptyOutDir: true },
});
fragmentos.sort((a, b) => b.bytes - a.bytes);
const salida = process.argv[2];
if (salida) writeFileSync(salida, `${JSON.stringify(fragmentos, null, 2)}\n`);
for (const f of fragmentos.slice(0, 25)) {
  console.log(`${f.bytes}\t${f.fichero}`);
  for (const m of f.modulos.slice(0, 6)) console.log(`\t${m.bytes}\t${m.modulo}`);
}
