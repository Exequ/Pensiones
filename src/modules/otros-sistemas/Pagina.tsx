import { useCallback, type ReactNode } from 'react';
import { useTituloPagina } from '../../app/useTituloPagina';
import { Collapsible } from '../../components/Collapsible';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import { DefinicionesSistemas } from './DefinicionSistemas';
import '../historico/Historico.css';
import { unirConY } from '../../engine/formato';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import './OtrosSistemas.css';
import { nombrePais, PAISES } from './paises';
import { usePaisesEnUrl } from './usePaisesEnUrl';
import { SeccionEdad } from './SeccionEdad';
import { SeccionEstructura } from './SeccionEstructura';
import { SeccionGasto } from './SeccionGasto';
import { SeccionReposicion } from './SeccionReposicion';
import { SelectorPaises } from './SelectorPaises';
import {
  SeccionAjuste,
  SeccionFichas,
  SeccionFondos,
  SeccionPerimetro,
  SeccionPrincipios,
} from './r10b/Secciones';
import {
  APARTADOS,
  INDICE_DE,
  OTRAS_DE,
  PESTANAS,
  PREFIJO_PESTANAS,
  VALORES_PESTANAS,
  type IdPestana,
} from './apartados';
import { OnThisPage } from '../../components/OnThisPage';
import { PageHeader } from '../../components/PageHeader';
import { TabPanel, Tabs } from '../../components/Tabs';
import { useAnclaPendiente } from '../../components/useAnclaPendiente';
import { usePestanaEnUrl } from '../../components/usePestanaEnUrl';
import { SeccionBrecha } from './rbc/SeccionBrecha';

const seccion = buscarSeccion('otros-sistemas');

const etiquetaDe = (valor: IdPestana): string =>
  PESTANAS.find((p) => p.valor === valor)?.etiqueta ?? '';

const listaDePaises = (seleccion: ReadonlySet<string>): string =>
  unirConY(PAISES.filter((p) => seleccion.has(p.codigo)).map((p) => nombrePais(p.codigo)));

function Panel({
  valor,
  activo,
  mostrar,
  children,
}: {
  readonly valor: IdPestana;
  readonly activo: boolean;
  readonly mostrar: (valor: IdPestana) => void;
  readonly children: ReactNode;
}) {
  const alMostrar = useCallback(() => {
    mostrar(valor);
  }, [mostrar, valor]);
  return (
    <TabPanel prefijo={PREFIJO_PESTANAS} valor={valor} activo={activo} onMostrar={alMostrar}>
      {children}
    </TabPanel>
  );
}

/**
 * Módulo «otros-sistemas»: comparativa internacional del gasto en pensiones, la edad de jubilación,
 * la tasa de reposición teórica y la estructura de los sistemas. Una pestaña por tema (fase UX8e,
 * propuesta B2); la selección de países es común a todas y va antes.
 */
export default function OtrosSistemas() {
  useTituloPagina(seccion.titulo);
  const { seleccion, setSeleccion } = usePaisesEnUrl();
  const { pestana, elegir, mostrar } = usePestanaEnUrl<IdPestana>(VALORES_PESTANAS);
  useAnclaPendiente();
  const panel = (valor: IdPestana) => ({ valor, activo: valor === pestana, mostrar });

  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <PageHeader
          pagina="otros-sistemas"
          antetitulo={antetituloSeccion('otros-sistemas')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
        />
        <section
          className="seccion prosa sistemas-seccion sistemas-comun"
          aria-labelledby={APARTADOS.comparar.destino}
        >
          <h2 id={APARTADOS.comparar.destino} tabIndex={-1}>
            {APARTADOS.comparar.titulo}
          </h2>
          <p>
            {listaDePaises(seleccion)}. La selección se aplica a los gráficos de todas las pestañas.
          </p>
          <div className="sistemas-comun-filas">
            <SelectorPaises seleccion={seleccion} onCambio={setSeleccion} />
            <Collapsible
              titulo="Tres razones por las que no se comparan sin más"
              tipo="explicacion"
            >
              <p>
                Los países no son directamente comparables por tres razones, que se repiten en cada
                gráfico. Primera, cada fuente delimita lo que mide de forma distinta: qué
                prestaciones y regímenes entran en el gasto, o qué persona modela una tasa de
                reposición. Segunda, los sistemas combinan elementos de reparto, de capitalización y
                de cuentas nocionales con reglas de cálculo distintas. Tercera, las poblaciones y
                las economías difieren, y los cocientes sobre el PIB cambian con el numerador y con
                el denominador. Cuando una medida tiene dos versiones, se muestran las dos, y las
                medidas de fuentes distintas no se mezclan en una misma serie.
              </p>
              <p>
                España va siempre en el color de resaltado. Las medias de la OCDE y de la Unión
                Europea son agregados de las propias fuentes. Cada tabla de los gráficos de países
                incluye la diferencia de cada país con España en la misma medida, que se define
                aquí.
              </p>
              <DefinicionesSistemas ids={['diferencia-con-espana']} />
            </Collapsible>
          </div>
        </section>

        <Tabs
          etiqueta="Temas"
          opciones={PESTANAS}
          valor={pestana}
          onCambio={elegir}
          prefijo={PREFIJO_PESTANAS}
        />
        <OnThisPage
          entradas={INDICE_DE[pestana]}
          parte={etiquetaDe(pestana)}
          otras={{ titulo: 'Otros apartados', entradas: OTRAS_DE[pestana] }}
        />
        <div className="sistemas-paneles">
          <Panel {...panel('gasto')}>
            <SeccionGasto seleccion={seleccion} />
            <SeccionPerimetro />
            <SeccionBrecha />
          </Panel>
          <Panel {...panel('edad')}>
            <SeccionEdad seleccion={seleccion} />
          </Panel>
          <Panel {...panel('reposicion')}>
            <SeccionReposicion seleccion={seleccion} />
          </Panel>
          <Panel {...panel('organizacion')}>
            <SeccionEstructura seleccion={seleccion} />
            <SeccionFichas />
            <SeccionPrincipios />
            <SeccionAjuste />
            <SeccionFondos />
          </Panel>
        </div>

        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
