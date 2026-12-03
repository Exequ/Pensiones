import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { irAEncabezado } from '../../components/anclas';
import { Kicker } from '../../components/Kicker';
import { Lead } from '../../components/Lead';
import { MarginNote } from '../../components/MarginNote';
import { OnThisPage } from '../../components/OnThisPage';
import type { CatalogoFuentes, OrganismoCatalogo } from '../../engine/catalogo-fuentes';
import { formatearFechaIso, formatearNumero } from '../../engine/formato';
import { PAGINAS_SOBRE_LA_WEB } from '../../modules/navegacion';
import { SECCIONES } from '../../modules/secciones';
import { useTituloPagina } from '../useTituloPagina';
import { anclaOrganismo, catalogo } from './catalogo';
import '../../components/Collapsible.css';
import './PaginaFuentes.css';

const [FUENTES] = PAGINAS_SOBRE_LA_WEB;

/** Título corto de una página de la web, por su ruta. */
function tituloDePagina(ruta: string): string {
  return SECCIONES.find((s) => s.slug === ruta)?.tituloNav ?? ruta;
}

function Organismo({ organismo }: { readonly organismo: OrganismoCatalogo }) {
  const ancla = anclaOrganismo(organismo.id);
  const n = organismo.fuentes.length;
  return (
    <section className="fue-organismo" aria-labelledby={ancla}>
      <details className="plegable fue-plegable" data-plegable="">
        <summary className="fue-resumen">
          <h2 id={ancla} tabIndex={-1}>
            {organismo.nombre}
          </h2>{' '}
          <span className="fue-cuenta">
            {formatearNumero(n)} {n === 1 ? 'fuente' : 'fuentes'}
          </span>
        </summary>
        <div className="plegable-contenido">
          <p className="fue-organismo-meta">
            <Link
              to={{ pathname: '/fuentes', search: `?organismo=${organismo.id}` }}
              className="fue-enlace-compartir"
              aria-label={`Enlace directo a las fuentes de ${organismo.nombre}`}
            >
              Enlace directo
            </Link>
          </p>
          {organismo.remision === undefined ? (
            <ListaFuentes organismo={organismo} />
          ) : (
            <p>
              Son los cálculos y los modelos propios de la web: cómo se hacen y con qué datos se
              explica en{' '}
              <Link to={`/${organismo.remision}`}>«{tituloDePagina(organismo.remision)}»</Link>.
            </p>
          )}
        </div>
      </details>
    </section>
  );
}

function ListaFuentes({ organismo }: { readonly organismo: OrganismoCatalogo }) {
  return (
    <ul className="fue-lista">
      {organismo.fuentes.map((f) => (
        <li key={f.url} className="fue-fuente">
          <a href={f.url} className="fue-titulo" rel="noopener noreferrer">
            {f.titulo}
          </a>
          <dl className="fue-datos">
            {f.fechaConsulta === null ? null : (
              <div>
                <dt>Última consulta</dt>
                <dd>{formatearFechaIso(f.fechaConsulta)}</dd>
              </div>
            )}
            <div>
              <dt>Páginas</dt>
              <dd>
                {f.paginas.length === 0 ? (
                  'ninguna'
                ) : (
                  <ul className="fue-paginas">
                    {f.paginas.map((p) => (
                      <li key={p}>
                        <Link to={`/${p}`}>{tituloDePagina(p)}</Link>
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

/** Contenido de la página, separado del módulo virtual para poder probarlo con un catálogo propio. */
export function ContenidoFuentes({ datos }: { readonly datos: CatalogoFuentes }) {
  useTituloPagina(FUENTES.titulo);
  const [parametros] = useSearchParams();
  const pedido = parametros.get('organismo');
  useEffect(() => {
    if (pedido !== null && datos.organismos.some((o) => o.id === pedido)) {
      irAEncabezado(anclaOrganismo(pedido));
    }
  }, [pedido, datos]);
  const indice = [
    ...datos.organismos.map((o) => ({ destino: anclaOrganismo(o.id), titulo: o.nombre })),
    ...(datos.editoresEnOtros.length > 0
      ? [{ destino: 'fue-otros-editores', titulo: 'Editores agrupados en «Otros»' }]
      : []),
  ];
  return (
    <article className="contenedor pagina fue-pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>Sobre la web</Kicker>
          <h1>{FUENTES.titulo}</h1>
          <Lead>
            Documentos, estadísticas y normas de los que salen los datos de la web, por organismo.
          </Lead>
        </header>
        <MarginNote>
          <p>
            {formatearNumero(datos.totalFuentes)} fuentes de{' '}
            {formatearNumero(datos.organismos.length)} organismos.
          </p>
        </MarginNote>
        {datos.organismos.length === 0 ? (
          <p className="texto-interfaz" role="status">
            No hay fuentes registradas.
          </p>
        ) : (
          <>
            <OnThisPage entradas={indice} titulo="Organismos" />
            {datos.organismos.map((o) => (
              <Organismo key={o.id} organismo={o} />
            ))}
          </>
        )}
        {datos.editoresEnOtros.length > 0 ? (
          <section className="fue-organismo" aria-labelledby="fue-otros-editores">
            <h2 id="fue-otros-editores" tabIndex={-1}>
              Editores agrupados en «Otros»
            </h2>
            <ul>
              {datos.editoresEnOtros.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}

export default function PaginaFuentes() {
  return <ContenidoFuentes datos={catalogo} />;
}
