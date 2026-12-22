import { Link } from 'react-router-dom';
import { useTituloPagina } from './useTituloPagina';
import { PageHeader } from '../components/PageHeader';

export function NoEncontrada() {
  useTituloPagina('Página no encontrada');
  return (
    <div className="contenedor pagina">
      <div className="articulo">
        <PageHeader
          antetitulo="Error"
          titulo="Página no encontrada"
          entradilla="La dirección no corresponde a ninguna página de esta web."
        />
        <p className="texto-interfaz">
          <Link to="/" className="enlace-volver">
            Ir al índice
          </Link>
        </p>
      </div>
    </div>
  );
}
