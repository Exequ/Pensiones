import { useTituloPagina } from '../../app/useTituloPagina';
import { MarginNote } from '../../components/MarginNote';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { INDICE } from './apartados';
import './Metodologia.css';
import { SeccionComprobaciones } from './SeccionComprobaciones';
import { SeccionConfianza } from './SeccionConfianza';
import { SeccionDatos } from './SeccionDatos';
import { SeccionInterpretaciones } from './SeccionInterpretaciones';
import { SeccionLimites } from './SeccionLimites';
import { SeccionModelos } from './SeccionModelos';
import { SeccionNeutralidad } from './SeccionNeutralidad';
import { SeccionReproducir } from './SeccionReproducir';
import { OnThisPage } from '../../components/OnThisPage';
import { PageHeader } from '../../components/PageHeader';

const seccion = buscarSeccion('metodologia');

/**
 * Módulo «metodologia»: cómo se construye la web. Describe el método y su estado; no defiende los
 * resultados de la web ni los de ningún modelo. Los recuentos se calculan al compilar desde los
 * ficheros del repositorio (`src/engine/metodologia.ts`).
 */
export default function Metodologia() {
  useTituloPagina(seccion.titulo);
  return (
    <article className="contenedor pagina met-pagina">
      <div className="articulo">
        <PageHeader
          pagina="metodologia"
          antetitulo={antetituloSeccion('metodologia')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
          nota={
            <MarginNote>
              <p>
                Cada apartado termina con los ficheros del repositorio donde consta lo que afirma.
              </p>
            </MarginNote>
          }
        />
        <p className="hist-aviso">
          Esta página describe cómo se hace la web y en qué estado está su revisión.
        </p>
        <OnThisPage entradas={INDICE} />
        <SeccionDatos />
        <SeccionComprobaciones />
        <SeccionConfianza />
        <SeccionModelos />
        <SeccionInterpretaciones />
        <SeccionNeutralidad />
        <SeccionLimites />
        <SeccionReproducir />
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
