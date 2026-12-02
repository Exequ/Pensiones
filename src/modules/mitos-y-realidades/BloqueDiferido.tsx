import { Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { useCercaDeLaPantalla } from '../otros-sistemas/r10b/useCercaDeLaPantalla';

/**
 * Bloque de una tarjeta cuyo cuerpo (con sus datos) se descarga al acercarse a él en la página
 * (fase R11). Es un `div`, no una sección: la tarjeta ya tiene su encabezado.
 */
export function BloqueDiferido({
  Cuerpo,
}: {
  readonly Cuerpo: LazyExoticComponent<ComponentType>;
}) {
  const [cargar, ref] = useCercaDeLaPantalla();
  return (
    <div ref={ref} className="mito-diferido">
      {cargar ? (
        <Suspense fallback={<p className="mito-cargando">Cargando los gráficos…</p>}>
          <Cuerpo />
        </Suspense>
      ) : null}
    </div>
  );
}
