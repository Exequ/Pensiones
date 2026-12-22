import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { grupoDeRuta, type EnlaceNavegacion } from '../modules/navegacion';
import { finalDePagina } from '../modules/relacionadas';
import { PageIcon } from './PageIcon';
import './NextPages.css';

function Vecina({
  rotulo,
  enlace,
}: {
  readonly rotulo: 'Anterior' | 'Siguiente';
  readonly enlace: EnlaceNavegacion;
}) {
  return (
    <Link
      to={enlace.ruta}
      className={rotulo === 'Siguiente' ? 'final-vecina final-vecina--siguiente' : 'final-vecina'}
      data-grupo={grupoDeRuta(enlace.ruta)?.id}
    >
      <span className="final-rotulo">{rotulo}</span>
      <span className="final-nombre">
        {/* En móvil, un nombre con barra se parte por ella. */}
        {enlace.titulo.split('/').map((trozo, i) => (
          <Fragment key={trozo}>
            {i === 0 ? null : (
              <>
                /<wbr />
              </>
            )}
            {trozo}
          </Fragment>
        ))}
      </span>
    </Link>
  );
}

/**
 * Final de página (fase UX7, propuesta B3): la página anterior y la siguiente del menú, en el color de
 * su grupo, y tres relacionadas. Sabe en qué página está por la ruta; fuera del menú no pinta nada.
 */
export function NextPages() {
  const { pathname } = useLocation();
  const final = finalDePagina(pathname);
  if (final === undefined) return null;
  return (
    <nav className="contenedor final-pagina" aria-label="Seguir leyendo">
      <div className="final-vecinas">
        {final.anterior === undefined ? null : <Vecina rotulo="Anterior" enlace={final.anterior} />}
        {final.siguiente === undefined ? null : (
          <Vecina rotulo="Siguiente" enlace={final.siguiente} />
        )}
      </div>
      <p className="final-tema">También sobre este tema</p>
      <ul className="final-relacionadas">
        {final.relacionadas.map((e) => (
          <li key={e.slug}>
            <Link to={e.ruta} className="final-relacionada">
              <PageIcon pagina={e.slug} className="final-icono" />
              <span>{e.titulo}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
