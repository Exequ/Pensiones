import { useCallback } from 'react';
import { useTituloPagina } from '../../app/useTituloPagina';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import './ComoSeCalcula.css';
import { ESQUEMAS, esquemaDe, type Esquema, type IdSeccion } from './esquemas';
import { INDICE_DE, OTRAS_DE, PESTANAS, PREFIJO_PESTANAS, VALORES_PESTANAS } from './apartados';
import { SeccionPrestacion } from './SeccionPrestacion';
import { Terminos } from './Terminos';
import { Modalidades } from './Modalidades';
import { useAnclaPendiente } from '../../components/useAnclaPendiente';
import { OnThisPage } from '../../components/OnThisPage';
import { PageHeader } from '../../components/PageHeader';
import { TabPanel, Tabs } from '../../components/Tabs';
import { usePestanaEnUrl } from '../../components/usePestanaEnUrl';

const seccion = buscarSeccion('como-se-calcula');

function PanelPrestacion({
  esquema,
  activo,
  mostrar,
}: {
  readonly esquema: Esquema;
  readonly activo: boolean;
  readonly mostrar: (valor: IdSeccion) => void;
}) {
  const alMostrar = useCallback(() => {
    mostrar(esquema.id);
  }, [esquema.id, mostrar]);
  return (
    <TabPanel prefijo={PREFIJO_PESTANAS} valor={esquema.id} activo={activo} onMostrar={alMostrar}>
      <SeccionPrestacion esquema={esquema} />
      {esquema.id === 'jubilacion' ? <Modalidades /> : null}
    </TabPanel>
  );
}

/**
 * Módulo «como-se-calcula»: para cada prestación (jubilación, incapacidad permanente, viudedad y
 * orfandad), qué entra, qué reglas se aplican y en qué orden, con qué parámetros y con qué lecturas
 * dudosas, con ejemplos que calcula el motor. No cambia el motor ni «Calcula tu pensión».
 *
 * Cada prestación va en su pestaña (fase UX7, propuesta B2; es la página de muestra): los términos son
 * comunes y van antes; el índice es el de la pestaña elegida.
 */
export default function ComoSeCalcula() {
  useTituloPagina(seccion.titulo);
  const { pestana, elegir, mostrar } = usePestanaEnUrl<IdSeccion>(VALORES_PESTANAS);
  useAnclaPendiente();
  return (
    <article className="contenedor pagina como-pagina">
      <div className="articulo">
        <PageHeader
          pagina="como-se-calcula"
          antetitulo={antetituloSeccion('como-se-calcula')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
        />
        <Terminos />
        <Tabs
          etiqueta="Prestaciones"
          opciones={PESTANAS}
          valor={pestana}
          onCambio={elegir}
          prefijo={PREFIJO_PESTANAS}
        />
        <OnThisPage
          entradas={INDICE_DE[pestana]}
          parte={esquemaDe(pestana).titulo}
          otras={{ titulo: 'Otros apartados', entradas: OTRAS_DE[pestana] }}
        />
        {ESQUEMAS.map((e) => (
          <PanelPrestacion key={e.id} esquema={e} activo={e.id === pestana} mostrar={mostrar} />
        ))}
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
