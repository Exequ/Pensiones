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
  /** Botón bajo la entradilla (solo en la portada). */
  readonly accion?: ReactNode;
  /** Dibujo decorativo a la derecha, apoyado en el borde de la franja (solo en la portada). */
  readonly dibujo?: ReactNode;
}

/**
 * Cabecera de página: franja a todo el ancho con el título, la entradilla y el icono. El color de la
 * franja es el del grupo del menú al que pertenece la página; sin grupo (portada, avisos), el fondo
 * suave. Con `dibujo`, la nota va bajo la entradilla y el dibujo ocupa el lado derecho.
 */
export function PageHeader({
  titulo,
  entradilla,
  antetitulo,
  pagina,
  nota,
  accion,
  dibujo,
}: PageHeaderProps) {
  const grupo = pagina === undefined ? undefined : grupoDeRuta(`/${pagina}`)?.id;
  return (
    <header
      className="pagina-cabecera"
      data-grupo={grupo}
      data-dibujo={dibujo === undefined ? undefined : 'si'}
    >
      <div className="pagina-cabecera-texto">
        {antetitulo === undefined ? null : <Kicker>{antetitulo}</Kicker>}
        <h1>{titulo}</h1>
        <Lead>{entradilla}</Lead>
        {accion}
        {dibujo === undefined ? null : nota}
      </div>
      {dibujo}
      {dibujo !== undefined || (pagina === undefined && nota === undefined) ? null : (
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
