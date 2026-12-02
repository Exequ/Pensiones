import { Suspense, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react';
import type { EntradaIndice } from '../../../components/anclas';
import { useCercaDeLaPantalla } from './useCercaDeLaPantalla';

interface SeccionDiferidaProps {
  readonly apartado: EntradaIndice;
  /** Texto de apertura, siempre visible (sin cifras). */
  readonly introduccion: ReactNode;
  /** Cuerpo de la sección: se descarga al acercarse a ella en la página. */
  readonly Cuerpo: LazyExoticComponent<ComponentType>;
  /** Clase de la sección (por defecto, la de «Otros sistemas»). */
  readonly claseSeccion?: string;
}

/**
 * Sección de la página con el encabezado y la introducción siempre presentes (el índice «En esta
 * página» y los enlaces compartibles apuntan a ellos) y el cuerpo —con sus datos— cargado de forma
 * diferida cuando la sección se acerca a la pantalla.
 */
export function SeccionDiferida({
  apartado,
  introduccion,
  Cuerpo,
  claseSeccion = 'sistemas-seccion',
}: SeccionDiferidaProps) {
  const [cargar, ref] = useCercaDeLaPantalla();
  return (
    <section className={`seccion prosa ${claseSeccion}`} aria-labelledby={apartado.destino}>
      <h2 id={apartado.destino} tabIndex={-1}>
        {apartado.titulo}
      </h2>
      {introduccion}
      <div ref={ref} className="sistemas-diferida">
        {cargar ? (
          <Suspense fallback={<p className="sistemas-cargando">Cargando el apartado…</p>}>
            <Cuerpo />
          </Suspense>
        ) : null}
      </div>
    </section>
  );
}
