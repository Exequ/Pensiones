import type { Partida } from './datos-contador';
import { enumerar } from './enumerar';
import { FuentesCortas } from './FuentesCortas';

/**
 * Fuentes del contador y de su gráfico, con el año de cada dato: Pensiones por un lado y, juntas, las
 * demás partidas, que salen de la misma fuente. `primera` escribe el nombre completo de las siglas.
 */
export function NotaFuentes({
  partidas,
  primera = false,
}: {
  readonly partidas: readonly Partida[];
  readonly primera?: boolean;
}) {
  const anios = (p: Partida): string => `${String(p.anio)}${p.provisional ? ', provisional' : ''}`;
  const pensiones = partidas.find((p) => p.id === 'pensiones');
  const resto = partidas.filter((p) => p.id !== 'pensiones');
  const primeraDelResto = resto[0];
  return (
    <>
      Fuente:{' '}
      {pensiones === undefined ? null : (
        <>
          Pensiones ({anios(pensiones)}), <FuentesCortas fuentes={pensiones.fuentes} />.{' '}
        </>
      )}
      {primeraDelResto === undefined ? null : (
        <>
          {enumerar(resto.map((p) => p.nombre))} ({anios(primeraDelResto)}),{' '}
          <FuentesCortas fuentes={primeraDelResto.fuentes} primera={primera} />.
        </>
      )}
    </>
  );
}
