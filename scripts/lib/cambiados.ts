import { execFileSync } from 'node:child_process';

/** Ficheros cambiados respecto a `origin/main` (`git diff --name-only origin/main...HEAD`) más los de la copia de trabajo sin confirmar. */
export function ficherosCambiados(base = process.env['PR_BASE'] ?? 'origin/main'): string[] {
  const git = (...args: string[]): string[] =>
    execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);
  const unidos = new Set<string>([
    ...git('diff', '--name-only', `${base}...HEAD`),
    ...git('diff', '--name-only', 'HEAD'),
    ...git('ls-files', '--others', '--exclude-standard'),
  ]);
  return [...unidos].sort();
}
