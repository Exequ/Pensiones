import { useTituloPagina } from '../../app/useTituloPagina';
import { Kicker } from '../../components/Kicker';
import { Lead } from '../../components/Lead';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { catalogo } from './datos-mitos';
import { TARJETAS } from './tarjetas';
import './Mitos.css';
import { OnThisPage } from '../../components/OnThisPage';
import type { EntradaIndice } from '../../components/anclas';
import { useAnclaPendiente } from '../../components/useAnclaPendiente';

const seccion = buscarSeccion('mitos-y-realidades');

/**
 * Índice de las afirmaciones, en el orden del catálogo: cada entrada lleva al encabezado de su
 * afirmación, con el mismo texto (el enunciado). Comparte componente, estilo y foco con el índice
 * «En esta página» de las demás páginas; solo cambia el nombre, porque sus entradas son las
 * afirmaciones.
 */
const INDICE_AFIRMACIONES: readonly EntradaIndice[] = catalogo().mitos.map((m) => ({
  destino: `${m.id}-titulo`,
  titulo: m.enunciado,
}));

/**
 * Módulo «mitos-y-realidades»: para cada afirmación que circula sobre las pensiones, la conclusión que
 * dan los datos y los cálculos de la web (fase RV, voz directa), con sus cifras, y las definiciones
 * que la condicionan. No valora a partidos ni propone reformas; las lecturas de terceros, con
 * «Según X…».
 */
export default function MitosYRealidades() {
  useTituloPagina(seccion.titulo);
  // Fase RM: la portada enlaza a la tarjeta del déficit.
  useAnclaPendiente();
  const mitos = catalogo().mitos;

  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>{antetituloSeccion('mitos-y-realidades')}</Kicker>
          <h1>{seccion.titulo}</h1>
          <Lead>{seccion.resumen}</Lead>
        </header>
        <OnThisPage entradas={INDICE_AFIRMACIONES} titulo="Afirmaciones" />

        {mitos.map((mito, i) => {
          const Tarjeta = TARJETAS[mito.id];
          if (Tarjeta === undefined) {
            throw new Error(`Falta la tarjeta de la afirmación «${mito.id}»`);
          }
          return <Tarjeta key={mito.id} mito={mito} indice={i} total={mitos.length} />;
        })}

        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
