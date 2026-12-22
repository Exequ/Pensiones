import { Fragment } from 'react';
import { useTituloPagina } from '../../app/useTituloPagina';
import { Kicker } from '../../components/Kicker';
import { Lead } from '../../components/Lead';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import './ComoSeCalcula.css';
import { ESQUEMAS } from './esquemas';
import { INDICE } from './apartados';
import { SeccionPrestacion } from './SeccionPrestacion';
import { Terminos } from './Terminos';
import { Modalidades } from './Modalidades';
import { useAnclaPendiente } from '../../components/useAnclaPendiente';
import { OnThisPage } from '../../components/OnThisPage';

const seccion = buscarSeccion('como-se-calcula');

/**
 * Módulo «como-se-calcula»: para cada prestación (jubilación, incapacidad permanente, viudedad y
 * orfandad), qué entra, qué reglas se aplican y en qué orden, con qué parámetros y con qué lecturas
 * dudosas, con ejemplos que calcula el motor. No cambia el motor ni «Calcula tu pensión».
 */
export default function ComoSeCalcula() {
  useTituloPagina(seccion.titulo);
  useAnclaPendiente();
  return (
    <article className="contenedor pagina como-pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>{antetituloSeccion('como-se-calcula')}</Kicker>
          <h1>{seccion.titulo}</h1>
          <Lead>{seccion.resumen}</Lead>
        </header>
        <OnThisPage entradas={INDICE} />
        <Terminos />
        {ESQUEMAS.map((e) => (
          <Fragment key={e.id}>
            <SeccionPrestacion esquema={e} />
            {e.id === 'jubilacion' ? <Modalidades /> : null}
          </Fragment>
        ))}
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
