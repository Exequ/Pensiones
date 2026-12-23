import { useCallback, type ReactNode } from 'react';
import { useTituloPagina } from '../../app/useTituloPagina';
import { MarginNote } from '../../components/MarginNote';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import {
  INDICE_DE,
  OTRAS_DE,
  PESTANAS,
  PREFIJO_PESTANAS,
  VALORES_NIVELES,
  type Nivel,
} from './apartados';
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
import { TabPanel, Tabs } from '../../components/Tabs';
import { useAnclaPendiente } from '../../components/useAnclaPendiente';
import { usePestanaEnUrl } from '../../components/usePestanaEnUrl';

const seccion = buscarSeccion('metodologia');

function PanelNivel({
  nivel,
  activo,
  mostrar,
  children,
}: {
  readonly nivel: Nivel;
  readonly activo: boolean;
  readonly mostrar: (valor: Nivel) => void;
  readonly children: ReactNode;
}) {
  const alMostrar = useCallback(() => {
    mostrar(nivel);
  }, [nivel, mostrar]);
  return (
    <TabPanel prefijo={PREFIJO_PESTANAS} valor={nivel} activo={activo} onMostrar={alMostrar}>
      {children}
    </TabPanel>
  );
}

/**
 * Módulo «metodologia»: cómo se construye la web. Describe el método y su estado; no defiende los
 * resultados de la web ni los de ningún modelo. Los recuentos se calculan al compilar desde los
 * ficheros del repositorio (`src/engine/metodologia.ts`).
 *
 * Fase UX9d (propuesta H8): dos pestañas, «Lo básico» y «Para especialistas»; el índice es el de la
 * pestaña elegida y los enlaces a un apartado abren antes la suya.
 */
export default function Metodologia() {
  useTituloPagina(seccion.titulo);
  const { pestana, elegir, mostrar } = usePestanaEnUrl<Nivel>(VALORES_NIVELES);
  useAnclaPendiente();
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
        <Tabs
          etiqueta="Nivel de detalle"
          opciones={PESTANAS}
          valor={pestana}
          onCambio={elegir}
          prefijo={PREFIJO_PESTANAS}
        />
        <OnThisPage
          entradas={INDICE_DE[pestana]}
          parte={PESTANAS.find((p) => p.valor === pestana)?.etiqueta ?? ''}
          otras={{ titulo: 'Otros apartados', entradas: OTRAS_DE[pestana] }}
        />
        <PanelNivel nivel="basico" activo={pestana === 'basico'} mostrar={mostrar}>
          <SeccionDatos />
          <SeccionNeutralidad />
          <SeccionLimites />
        </PanelNivel>
        <PanelNivel nivel="especialistas" activo={pestana === 'especialistas'} mostrar={mostrar}>
          <SeccionComprobaciones />
          <SeccionConfianza />
          <SeccionModelos />
          <SeccionInterpretaciones />
          <SeccionReproducir />
        </PanelNivel>
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
