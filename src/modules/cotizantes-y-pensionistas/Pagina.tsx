import { useTituloPagina } from '../../app/useTituloPagina';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { AltasBajas } from './AltasBajas';
import { Evolucion } from './Evolucion';
import { Relacion } from './Relacion';
import { Situacion } from './Situacion';
import { OnThisPage } from '../../components/OnThisPage';
import { PageHeader } from '../../components/PageHeader';
import { INDICE } from './apartados';
import { SeccionNacionalidad, SeccionSerieLarga, SeccionSustitucion } from './r14/Secciones';

const seccion = buscarSeccion('cotizantes-y-pensionistas');

/** Módulo «cotizantes-y-pensionistas»: evolución histórica y situación actual. */
export default function CotizantesYPensionistas() {
  useTituloPagina(seccion.titulo);
  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <PageHeader
          pagina="cotizantes-y-pensionistas"
          antetitulo={antetituloSeccion('cotizantes-y-pensionistas')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
        />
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
