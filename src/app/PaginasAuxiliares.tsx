import { Link } from 'react-router-dom';
import { Kicker } from '../components/Kicker';
import { Lead } from '../components/Lead';
import { useTituloPagina } from './useTituloPagina';

export function NoEncontrada() {
  useTituloPagina('Página no encontrada');
  return (
    <div className="contenedor pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>Error</Kicker>
          <h1>Página no encontrada</h1>
          <Lead>La dirección no corresponde a ninguna página de esta web.</Lead>
        </header>
        <p className="texto-interfaz">
          <Link to="/" className="enlace-volver">
            Ir al índice
          </Link>
        </p>
      </div>
    </div>
  );
}
