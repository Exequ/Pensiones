import { useEffect, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useTituloPagina } from '../../app/useTituloPagina';
import { Definition } from '../../components/Definition';
import { Collapsible } from '../../components/Collapsible';
import { formatearNumero } from '../../engine/formato';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { reformas } from './datos-reformas';
import { ID_FICHA } from './FichaReforma';
import { GraficosParametros } from './GraficosParametros';
import { LineaDelTiempo } from './LineaDelTiempo';
import { PanelNorma } from './PanelNorma';
import { PARAMETRO_NORMA } from './seleccion';
import './Reformas.css';
import { OnThisPage } from '../../components/OnThisPage';
import { PageHeader } from '../../components/PageHeader';
import { irAEncabezado } from '../../components/anclas';
import { useAnclaPendiente } from '../../components/useAnclaPendiente';
import { usePestanaEnUrl } from '../../components/usePestanaEnUrl';
import { APARTADOS, INDICE } from './apartados';

const seccion = buscarSeccion('reformas');

/**
 * Módulo «reformas»: cronología de las normas que han modificado los parámetros de las pensiones
 * contributivas, de las que hay texto o cita literal en /data. Cada norma tiene una ficha con la
 * misma estructura, y se ve una cada vez: la que se elige en la línea del tiempo (`?norma=…`; la
 * más reciente al entrar). La página describe qué cambió, cuándo y sobre qué parámetro; no valora ninguna
 * norma ni les atribuye efectos.
 */
export default function Reformas() {
  useTituloPagina(seccion.titulo);
  const fichas = useMemo(() => reformas(), []);
  const conTexto = fichas.filter((r) => r.norma.textoDescargado !== undefined).length;
  const conVigor = fichas.filter((r) => r.entradaEnVigor !== null).length;
  const ids = useMemo(() => fichas.map((r) => r.id) as [string, ...string[]], [fichas]);
  // Las normas van de la más antigua a la más reciente, que es la de entrada (fase UX10).
  const { pestana: norma, elegir, mostrar } = usePestanaEnUrl(ids, PARAMETRO_NORMA, ids.at(-1));
  useAnclaPendiente();

  // Un enlace compartido con `?norma=…` abre la página en esa ficha. Solo al entrar.
  const [parametros] = useSearchParams();
  const { state } = useLocation() as { state: unknown };
  useEffect(() => {
    const pedida = parametros.get(PARAMETRO_NORMA);
    if (state === null && pedida !== null && ids.includes(pedida))
      irAEncabezado(`${ID_FICHA(pedida)}-titulo`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <article className="contenedor pagina ref-pagina">
      <div className="articulo">
        <PageHeader
          pagina="reformas"
          antetitulo={antetituloSeccion('reformas')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
        />
        <p className="hist-aviso">
          Esta página describe qué cambió cada norma, cuándo y sobre qué parámetro.
        </p>
        <OnThisPage entradas={INDICE} />

        <section className="seccion prosa ref-alcance" aria-labelledby={APARTADOS.alcance.destino}>
          <h2 id={APARTADOS.alcance.destino} tabIndex={-1}>
            {APARTADOS.alcance.titulo}
          </h2>
          <p>
            La cronología reúne las normas de las que hay texto o cita literal en las fuentes
            consultadas: {formatearNumero(fichas.length)} normas. Otras normas que cambiaran estos
            parámetros y cuyo texto no consta en esas fuentes no tienen ficha.
          </p>
          <p className="ref-aviso">
            El cambio de un parámetro no equivale a un efecto sobre la pensión de una persona: el
            importe depende de la carrera de cotización y de las demás reglas aplicables.
          </p>
          <Collapsible titulo="Cuántas normas hay y en qué orden" tipo="explicacion">
            <p>
              De las {formatearNumero(fichas.length)} normas, {formatearNumero(conTexto)} tienen su
              texto completo y {formatearNumero(conVigor)} tienen una fecha de entrada en vigor
              respaldada por un texto o un dato.
            </p>
            <p>
              El orden es cronológico, por fecha de aprobación, y no indica importancia. Todas las
              fichas tienen los mismos apartados y el mismo nivel de detalle.
            </p>
            <div className="ref-definiciones">
              <Definition termino="Aprobación y publicación">
                La fecha de aprobación es la de la norma; la de publicación, la del día en que
                aparece en el Boletín Oficial del Estado.
              </Definition>
              <Definition termino="Entrada en vigor">
                Día desde el que la norma es aplicable, según su disposición final o los metadatos
                del BOE. Si no consta en las fuentes consultadas, la ficha lo dice y no se calcula.
              </Definition>
              <Definition termino="Parámetro">
                Cifra o regla que fija una norma y que usa el cálculo de una pensión, como el
                periodo de cálculo de la base reguladora o la edad ordinaria de jubilación.
              </Definition>
              <Definition termino="Calendario de aplicación">
                Cuando una norma no aplica el cambio de golpe, la sucesión de valores por año que
                fija. La tabla recoge los años con dato.
              </Definition>
            </div>
          </Collapsible>
        </section>

        <LineaDelTiempo reformas={fichas} elegida={norma} onElegir={elegir} />

        {/* Juntas en un contenedor: las ocultas no suman la separación de la rejilla de la página. */}
        <div className="ancho-completo">
          {fichas.map((r, i) => (
            <PanelNorma
              key={r.id}
              reforma={r}
              anterior={fichas[i - 1]}
              siguiente={fichas[i + 1]}
              activo={r.id === norma}
              elegir={elegir}
              mostrar={mostrar}
            />
          ))}
        </div>

        <section
          className="seccion prosa ref-graficos-seccion"
          aria-labelledby={APARTADOS.graficos.destino}
        >
          <h2 id={APARTADOS.graficos.destino} tabIndex={-1}>
            {APARTADOS.graficos.titulo}
          </h2>
          <p>
            Parámetros cuyo valor cambia con el calendario de las normas de las fichas, con los
            mismos datos que muestran las tablas.
          </p>
          <GraficosParametros />
        </section>

        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
