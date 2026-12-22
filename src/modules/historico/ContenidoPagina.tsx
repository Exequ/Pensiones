import { Link } from 'react-router-dom';
import { Collapsible } from '../../components/Collapsible';

interface ContenidoPaginaProps {
  /** Lista de contenidos de la sección (`seccion.previsto`): lo disponible y lo pendiente. */
  contenidos: readonly string[];
}

/**
 * Cierre de página: qué cubre y qué queda fuera, y enlace de vuelta al índice. La lista va plegada
 * (fase RT): no es necesaria en la primera lectura.
 */
export function ContenidoPagina({ contenidos }: ContenidoPaginaProps) {
  return (
    <section className="seccion prosa" aria-label="Qué cubre esta página y qué queda fuera">
      <Collapsible titulo="Qué cubre esta página y qué queda fuera">
        <ul className="hist-estado-lista">
          {contenidos.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </Collapsible>
      <p className="texto-interfaz">
        <Link to="/" className="enlace-volver">
          Volver al índice
        </Link>
      </p>
    </section>
  );
}
