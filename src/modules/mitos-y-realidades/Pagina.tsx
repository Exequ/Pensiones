import { useTituloPagina } from '../../app/useTituloPagina';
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
import { PageHeader } from '../../components/PageHeader';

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
 * que la condicionan. Las afirmaciones van una debajo de otra con su respuesta corta y se abren al pulsar
 * (fase UX8a); esa lista hace de índice, así que la línea del índice común no se ve (`Mitos.css`) y queda
 * su barra. No valora a partidos ni propone reformas; las lecturas de terceros, con
 * «Según X…».
 */
export default function MitosYRealidades() {
  useTituloPagina(seccion.titulo);
  // Fase RM: la portada enlaza a la tarjeta del déficit.
  useAnclaPendiente();
  const mitos = catalogo().mitos;

  return (
    <article className="contenedor pagina mitos-pagina">
      <div className="articulo">
        <PageHeader
          pagina="mitos-y-realidades"
          antetitulo={antetituloSeccion('mitos-y-realidades')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
        />
        <OnThisPage entradas={INDICE_AFIRMACIONES} titulo="Afirmaciones" />

        <div className="ancho-completo mito-lista">
          {mitos.map((mito, i) => {
            const Tarjeta = TARJETAS[mito.id];
            if (Tarjeta === undefined) {
              throw new Error(`Falta la tarjeta de la afirmación «${mito.id}»`);
            }
            return <Tarjeta key={mito.id} mito={mito} indice={i} total={mitos.length} />;
          })}
        </div>

        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
