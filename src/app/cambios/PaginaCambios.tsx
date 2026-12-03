import { Link } from 'react-router-dom';
import { Kicker } from '../../components/Kicker';
import { Lead } from '../../components/Lead';
import { MarginNote } from '../../components/MarginNote';
import { OnThisPage } from '../../components/OnThisPage';
import { formatearFechaIso } from '../../engine/formato';
import {
  agruparPorMes,
  nombreDeMes,
  ROTULO_TIPO,
  type RegistroCambios,
} from '../../engine/registro-cambios';
import { PAGINA_REGISTRO_CAMBIOS, PAGINAS_SOBRE_LA_WEB } from '../../modules/navegacion';
import { SECCIONES } from '../../modules/secciones';
import { useTituloPagina } from '../useTituloPagina';
import { registro } from './registro';
import './PaginaCambios.css';

const [FUENTES] = PAGINAS_SOBRE_LA_WEB;
const CAMBIOS = PAGINA_REGISTRO_CAMBIOS;

/** Nombre corto de una página por su ruta («/hucha» → «La «hucha»»). */
function tituloDeRuta(ruta: string): string {
  if (ruta === '/') return 'Portada';
  const slug = ruta.slice(1);
  if (slug === FUENTES.slug) return FUENTES.titulo;
  if (slug === CAMBIOS.slug) return CAMBIOS.titulo;
  return SECCIONES.find((s) => s.slug === slug)?.tituloNav ?? slug;
}

const anclaMes = (mes: string) => `mes-${mes}`;

/** Contenido de la página, con el registro como parámetro para poder probarlo. */
export function ContenidoCambios({ datos }: { readonly datos: RegistroCambios }) {
  useTituloPagina(CAMBIOS.titulo);
  const meses = agruparPorMes(datos.entradas);
  return (
    <article className="contenedor pagina cam-pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>Sobre la web</Kicker>
          <h1>{CAMBIOS.titulo}</h1>
          <Lead>
            Qué ha cambiado en la web y en sus datos, y en qué páginas, de lo más reciente a lo más
            antiguo.
          </Lead>
        </header>
        <MarginNote>
          <p>
            Cada entrada indica si el cambio afecta al contenido, a los datos, al funcionamiento de
            la web o corrige algo anterior.
          </p>
        </MarginNote>
        {meses.length >= 3 ? (
          <OnThisPage
            entradas={meses.map((m) => ({ destino: anclaMes(m.mes), titulo: nombreDeMes(m.mes) }))}
            titulo="Meses"
          />
        ) : null}
        {meses.map((m) => (
          <section key={m.mes} className="cam-mes" aria-labelledby={anclaMes(m.mes)}>
            <h2 id={anclaMes(m.mes)} tabIndex={-1}>
              {nombreDeMes(m.mes)}
            </h2>
            <ol className="cam-lista">
              {m.entradas.map((e) => (
                <li key={`${e.fecha}-${e.texto}`} className="cam-entrada">
                  <p className="cam-meta">
                    <time dateTime={e.fecha}>{formatearFechaIso(e.fecha)}</time>
                    <span className="cam-tipo">{ROTULO_TIPO[e.tipo]}</span>
                  </p>
                  <p className="cam-texto">{e.texto}</p>
                  {e.paginas.length > 0 ? (
                    <p className="cam-paginas">
                      <span className="cam-paginas-rotulo">Páginas:</span>{' '}
                      {e.paginas.map((p, i) => (
                        <span key={p}>
                          {i > 0 ? ', ' : null}
                          <Link to={p}>{tituloDeRuta(p)}</Link>
                        </span>
                      ))}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </article>
  );
}

export default function PaginaCambios() {
  return <ContenidoCambios datos={registro} />;
}
