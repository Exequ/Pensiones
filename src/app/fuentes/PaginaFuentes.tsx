import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EVENTO_DESTINO, irAEncabezado } from '../../components/anclas';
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

/**
 * Un organismo del catálogo, plegado (fase R17b). Patrón de acordeón de WAI-ARIA: el `<h2>` contiene
 * un botón con `aria-expanded` y `aria-controls`, y el panel sigue en el DOM aunque esté cerrado. El
 * número de fuentes va junto al encabezado (descripción del botón), fuera de él: el texto del `<h2>`
 * es el nombre del organismo, el mismo que su entrada del índice. Toda la fila abre el desplegable. Así
 * el encabezado se encuentra con la navegación por encabezados de cualquier lector de pantalla (un
 * `<h2>` dentro de `<summary>` es HTML válido, pero el `summary` es un botón y algunos lectores
 * aplanan lo que contiene) y el botón anuncia nombre y estado. El panel cerrado lleva
 * `hidden="until-found"`: la búsqueda del navegador lo abre donde se admite (evento `beforematch`).
 * Un enlace al ancla (índice «Organismos» o `?organismo=`) lo abre con el evento de `irAEncabezado`.
 */
function Organismo({
  organismo,
  abiertoAlCargar,
}: {
  readonly organismo: OrganismoCatalogo;
  readonly abiertoAlCargar: boolean;
}) {
  const ancla = anclaOrganismo(organismo.id);
  const idPanel = `${ancla}-fuentes`;
  const idCuenta = `${ancla}-cuenta`;
  const n = organismo.fuentes.length;
  const [abierto, setAbierto] = useState(abiertoAlCargar);
  const encabezado = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = encabezado.current;
    const p = panel.current;
    const abrir = () => {
      setAbierto(true);
    };
    h?.addEventListener(EVENTO_DESTINO, abrir);
    p?.addEventListener('beforematch', abrir);
    return () => {
      h?.removeEventListener(EVENTO_DESTINO, abrir);
      p?.removeEventListener('beforematch', abrir);
    };
  }, []);

  // React no admite aún el valor «until-found» de `hidden`: se pone a mano antes de pintar.
  useLayoutEffect(() => {
    const p = panel.current;
    if (p === null) return;
    if (abierto) p.removeAttribute('hidden');
    else p.setAttribute('hidden', 'until-found');
  }, [abierto]);

  return (
    <section className="fue-organismo" aria-labelledby={ancla}>
      <div className="fue-cabecera" data-abierto={abierto ? '' : undefined}>
        <h2 id={ancla} ref={encabezado} tabIndex={-1} className="fue-encabezado">
          <button
            type="button"
            className="fue-resumen"
            aria-expanded={abierto}
            aria-controls={idPanel}
            aria-describedby={idCuenta}
            onClick={() => {
              setAbierto((a) => !a);
            }}
          >
            {organismo.nombre}
          </button>
        </h2>
        <span className="fue-cuenta" id={idCuenta}>
          {formatearNumero(n)} {n === 1 ? 'fuente' : 'fuentes'}
        </span>
      </div>
      <div id={idPanel} ref={panel} className="fue-panel" data-plegable-panel="">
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
      </div>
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
            {f.urlsAdicionales === undefined ? null : (
              <div>
                <dt>Otros enlaces</dt>
                <dd>
                  <ul className="fue-paginas">
                    {f.urlsAdicionales.map((u, i) => (
                      <li key={u}>
                        <a href={u} rel="noopener noreferrer">
                          Enlace {i + 2}
                        </a>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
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
              <Organismo key={o.id} organismo={o} abiertoAlCargar={o.id === pedido} />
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
