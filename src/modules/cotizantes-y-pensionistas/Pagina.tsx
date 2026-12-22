import { useTituloPagina } from '../../app/useTituloPagina';
import { Kicker } from '../../components/Kicker';
import { Lead } from '../../components/Lead';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { AltasBajas } from './AltasBajas';
import { Evolucion } from './Evolucion';
import { Relacion } from './Relacion';
import { Situacion } from './Situacion';
import { OnThisPage } from '../../components/OnThisPage';
import { INDICE } from './apartados';
import { SeccionNacionalidad, SeccionSerieLarga, SeccionSustitucion } from './r14/Secciones';

const seccion = buscarSeccion('cotizantes-y-pensionistas');

/** Módulo «cotizantes-y-pensionistas»: evolución histórica y situación actual. */
export default function CotizantesYPensionistas() {
  useTituloPagina(seccion.titulo);
  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>{antetituloSeccion('cotizantes-y-pensionistas')}</Kicker>
          <h1>{seccion.titulo}</h1>
          <Lead>{seccion.resumen}</Lead>
        </header>
        <OnThisPage entradas={INDICE} />
        <Evolucion />
        <Relacion />
        <SeccionSerieLarga />
        <SeccionNacionalidad />
        <Situacion />
        <AltasBajas />
        <SeccionSustitucion />
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
