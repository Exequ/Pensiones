import type { ReactNode } from 'react';
import { grupoDeRuta, type SlugNavegable } from '../modules/navegacion';
import { Kicker } from './Kicker';
import { Lead } from './Lead';
import { PageIcon } from './PageIcon';
import './PageHeader.css';

interface PageHeaderProps {
  readonly titulo: string;
  readonly entradilla: ReactNode;
  readonly antetitulo?: string;
  /** Página del menú: pone su icono. */
  readonly pagina?: SlugNavegable;
  /** Nota al margen de la cabecera (`MarginNote`). */
  readonly nota?: ReactNode;
}

/**
 * Cabecera de página: franja a todo el ancho con el título, la entradilla y el icono. El color de la
 * franja es el del grupo del menú al que pertenece la página; sin grupo (portada, avisos), el fondo
 * suave.
 */
export function PageHeader({ titulo, entradilla, antetitulo, pagina, nota }: PageHeaderProps) {
  const grupo = pagina === undefined ? undefined : grupoDeRuta(`/${pagina}`)?.id;
  return (
    <header className="pagina-cabecera" data-grupo={grupo}>
      <div className="pagina-cabecera-texto">
        {antetitulo === undefined ? null : <Kicker>{antetitulo}</Kicker>}
        <h1>{titulo}</h1>
        <Lead>{entradilla}</Lead>
      </div>
      {pagina === undefined && nota === undefined ? null : (
        <div className="pagina-cabecera-lado">
          {pagina === undefined ? null : (
            <span className="pagina-cabecera-icono">
              <PageIcon pagina={pagina} className="pagina-cabecera-dibujo" />
            </span>
          )}
          {nota}
        </div>
      )}
    </header>
  );
}
