import { useId } from 'react';
import { Link } from 'react-router-dom';
import {
  LEMA_SITIO,
  MOSTRAR_AVISO_DESARROLLO,
  NOMBRE_SITIO,
  TEXTO_AVISO_DESARROLLO,
  TEXTO_AVISO_INDEPENDIENTE,
} from '../config';
import { ENLACE_DIRECTO, GRUPOS_DESPLEGABLES } from '../modules/navegacion';
import { BrandSymbol } from './BrandSymbol';
import './Footer.css';

/** Pie: la marca, todas las páginas en una columna por grupo del menú y el aviso de la web. */
export function Footer() {
  const prefijo = useId();
  return (
    <footer className="pie">
      <div className="contenedor pie-interior">
        <div className="pie-marca">
          <BrandSymbol sobreOscuro className="pie-simbolo" />
          <div>
            <p className="pie-nombre">{NOMBRE_SITIO}</p>
            <p>{LEMA_SITIO}</p>
          </div>
          <Link to={ENLACE_DIRECTO.ruta} className="pie-calcula">
            {ENLACE_DIRECTO.titulo}
          </Link>
        </div>
        <nav aria-label="Todas las páginas" className="pie-columnas">
          {GRUPOS_DESPLEGABLES.map((grupo) => (
            <div key={grupo.id}>
              <p id={`${prefijo}-${grupo.id}`} className="pie-grupo">
                {grupo.titulo}
              </p>
              <ul aria-labelledby={`${prefijo}-${grupo.id}`} className="pie-enlaces">
                {grupo.enlaces.map((enlace) => (
                  <li key={enlace.slug}>
                    <Link to={enlace.ruta}>{enlace.titulo}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <p className="pie-aviso">
          {MOSTRAR_AVISO_DESARROLLO ? TEXTO_AVISO_DESARROLLO : TEXTO_AVISO_INDEPENDIENTE} No es una
          web oficial de ninguna administración pública.
        </p>
      </div>
    </footer>
  );
}
