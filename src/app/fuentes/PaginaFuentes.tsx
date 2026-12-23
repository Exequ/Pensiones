import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EVENTO_DESTINO, irAEncabezado } from '../../components/anclas';
import { MarginNote } from '../../components/MarginNote';
import { OpenAll } from '../../components/OpenAll';
import { PageHeader } from '../../components/PageHeader';
import type {
  CatalogoFuentes,
  FuenteCatalogo,
  OrganismoCatalogo,
} from '../../engine/catalogo-fuentes';
import { formatearFechaIso, formatearNumero } from '../../engine/formato';
import { PAGINAS_SOBRE_LA_WEB } from '../../modules/navegacion';
import { SECCIONES } from '../../modules/secciones';
import { useTituloPagina } from '../useTituloPagina';
import { anclaOrganismo, catalogo } from './catalogo';
import { filtrarFuentes, type CoincidenciaOrganismo } from './filtro';
import './PaginaFuentes.css';

const [FUENTES] = PAGINAS_SOBRE_LA_WEB;

/** Título corto de una página de la web, por su ruta. */
function tituloDePagina(ruta: string): string {
  return SECCIONES.find((s) => s.slug === ruta)?.tituloNav ?? ruta;
}

/**
 * Un organismo: una fila de la tabla y, debajo, su lista en el sitio (fase UX9c, propuesta H7). La
 * cabecera de la fila es un botón con `aria-expanded` y `aria-controls`; el panel sigue en el DOM
 * aunque esté cerrado, con `hidden="until-found"`: la búsqueda del navegador lo abre donde se admite
 * (evento `beforematch`). El enlace compartible `?organismo=` lo abre con el evento de
 * `irAEncabezado`. Mientras se filtra, se abren solos los organismos cuya coincidencia está en sus
 * fuentes; lo que el lector abra o cierre entonces no cambia cómo estaba antes de filtrar.
 */
function Organismo({
  organismo,
  abiertoAlCargar,
  consulta,
  coincidencia,
}: {
  readonly organismo: OrganismoCatalogo;
  readonly abiertoAlCargar: boolean;
  /** Lo escrito en el filtro, ya sin espacios sobrantes. */
  readonly consulta: string;
  /** `null` sin filtro; `undefined` si el filtro deja fuera al organismo. */
  readonly coincidencia: CoincidenciaOrganismo | null | undefined;
}) {
  const ancla = anclaOrganismo(organismo.id);
  const idPanel = `${ancla}-fuentes`;
  const idCuenta = `${ancla}-cuenta`;
  const total = organismo.fuentes.length;
  const vistas = coincidencia ? coincidencia.urls.size : total;
  const [sinFiltro, setSinFiltro] = useState(abiertoAlCargar);
  const [conFiltro, setConFiltro] = useState<{ consulta: string; abierto: boolean } | null>(null);
  const filtrando = consulta !== '';
  const abierto = !filtrando
    ? sinFiltro
    : conFiltro?.consulta === consulta
      ? conFiltro.abierto
      : coincidencia?.porNombre === false;
  const cabecera = useRef<HTMLTableCellElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const abrirOCerrar = useRef<(valor: boolean) => void>(() => undefined);
  useLayoutEffect(() => {
    abrirOCerrar.current = (valor) => {
      if (filtrando) setConFiltro({ consulta, abierto: valor });
      else setSinFiltro(valor);
    };
  });

  useEffect(() => {
    const c = cabecera.current;
    const p = panel.current;
    const abrir = () => {
      abrirOCerrar.current(true);
    };
    c?.addEventListener(EVENTO_DESTINO, abrir);
    p?.addEventListener('beforematch', abrir);
    return () => {
      c?.removeEventListener(EVENTO_DESTINO, abrir);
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
    <tbody className="fue-organismo" hidden={coincidencia === undefined}>
      <tr className="fue-fila" data-abierto={abierto ? '' : undefined}>
        <th scope="row" id={ancla} ref={cabecera} tabIndex={-1}>
          <button
            type="button"
            className="fue-resumen"
            aria-expanded={abierto}
            aria-controls={idPanel}
            aria-describedby={idCuenta}
            onClick={() => {
              abrirOCerrar.current(!abierto);
            }}
          >
            {organismo.nombre}
          </button>
        </th>
        <td className="fue-cuenta" id={idCuenta}>
          {vistas === total ? null : `${formatearNumero(vistas)} de `}
          {formatearNumero(total)}
          <span className="visualmente-oculto"> {total === 1 ? 'fuente' : 'fuentes'}</span>
        </td>
      </tr>
      <tr className="fue-detalle">
        <td colSpan={2}>
          <div id={idPanel} ref={panel} className="fue-panel" data-plegable-panel="">
            <div className="fue-contenido">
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
                <TablaFuentes organismo={organismo} visibles={coincidencia?.urls} />
              ) : (
                <p>
                  Son los cálculos y los modelos propios de la web: cómo se hacen y con qué datos se
                  explica en{' '}
                  <Link to={`/${organismo.remision}`}>«{tituloDePagina(organismo.remision)}»</Link>.
                </p>
              )}
            </div>
          </div>
        </td>
      </tr>
    </tbody>
  );
}

/* eslint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */
/**
 * Las fuentes de un organismo. En pantallas estrechas cada fila se apila (CSS), así que los papeles
 * de tabla van escritos: algunos navegadores los pierden al cambiar `display`.
 */
function TablaFuentes({
  organismo,
  visibles,
}: {
  readonly organismo: OrganismoCatalogo;
  /** `url` de las fuentes que deja ver el filtro; sin filtro, todas. */
  readonly visibles: ReadonlySet<string> | undefined;
}) {
  return (
    <table className="fue-fuentes" role="table" aria-label={`Fuentes de ${organismo.nombre}`}>
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">
            Documento
          </th>
          <th scope="col" role="columnheader">
            Páginas
          </th>
          <th scope="col" role="columnheader">
            Última consulta
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {organismo.fuentes.map((f) => (
          <Fuente key={f.url} fuente={f} oculta={visibles !== undefined && !visibles.has(f.url)} />
        ))}
      </tbody>
    </table>
  );
}

function Fuente({ fuente, oculta }: { readonly fuente: FuenteCatalogo; readonly oculta: boolean }) {
  return (
    <tr className="fue-fuente" role="row" hidden={oculta}>
      <th scope="row" role="rowheader">
        <a href={fuente.url} className="fue-titulo" rel="noopener noreferrer">
          {fuente.titulo}
        </a>
        {fuente.urlsAdicionales === undefined ? null : (
          <div className="fue-otros">
            <span>Otros enlaces:</span>
            <ul className="fue-enlaces">
              {fuente.urlsAdicionales.map((u, i) => (
                <li key={u}>
                  <a href={u} rel="noopener noreferrer">
                    Enlace {i + 2}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </th>
      <td role="cell" data-columna="Páginas">
        {fuente.paginas.length === 0 ? (
          <span className="fue-texto">ninguna</span>
        ) : (
          <ul className="fue-enlaces">
            {fuente.paginas.map((p) => (
              <li key={p}>
                <Link to={`/${p}`}>{tituloDePagina(p)}</Link>
              </li>
            ))}
          </ul>
        )}
      </td>
      <td role="cell" data-columna="Última consulta" className="fue-fecha">
        <span className="fue-texto">
          {fuente.fechaConsulta === null ? 'sin fecha' : formatearFechaIso(fuente.fechaConsulta)}
        </span>
      </td>
    </tr>
  );
}

/* eslint-enable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */

/** Lo que dice el filtro de sus resultados. */
function resumenFiltro(
  consulta: string,
  coincidencias: ReadonlyMap<string, CoincidenciaOrganismo>,
  total: number,
): string {
  if (coincidencias.size === 0) return `Ninguna fuente coincide con «${consulta}».`;
  const vistas = [...coincidencias.values()].reduce((suma, c) => suma + c.urls.size, 0);
  const n = coincidencias.size;
  return `${vistas === 1 ? 'Se muestra' : 'Se muestran'} ${formatearNumero(vistas)} de ${formatearNumero(total)} fuentes, de ${formatearNumero(n)} ${n === 1 ? 'organismo' : 'organismos'}.`;
}

/** Contenido de la página, separado del módulo virtual para poder probarlo con un catálogo propio. */
export function ContenidoFuentes({ datos }: { readonly datos: CatalogoFuentes }) {
  useTituloPagina(FUENTES.titulo);
  const [parametros] = useSearchParams();
  const pedido = parametros.get('organismo');
  const [texto, setTexto] = useState('');
  const consulta = texto.trim();
  const coincidencias = useMemo(
    () => filtrarFuentes(datos.organismos, consulta, tituloDePagina),
    [datos, consulta],
  );
  useEffect(() => {
    if (pedido !== null && datos.organismos.some((o) => o.id === pedido)) {
      irAEncabezado(anclaOrganismo(pedido));
    }
  }, [pedido, datos]);
  return (
    <article className="contenedor pagina fue-pagina">
      <div className="articulo">
        <PageHeader
          pagina="fuentes"
          antetitulo="Sobre la web"
          titulo={FUENTES.titulo}
          entradilla="Documentos, estadísticas y normas de los que salen los datos de la web, por organismo."
          nota={
            <MarginNote>
              <p>
                {formatearNumero(datos.totalFuentes)} fuentes de{' '}
                {formatearNumero(datos.organismos.length)} organismos.
              </p>
            </MarginNote>
          }
        />
        {datos.organismos.length === 0 ? (
          <p className="texto-interfaz" role="status">
            No hay fuentes registradas.
          </p>
        ) : (
          <section className="fue-catalogo" aria-labelledby="fue-organismos">
            <h2 id="fue-organismos" tabIndex={-1}>
              Organismos
            </h2>
            <div className="fue-controles">
              <div className="fue-filtro">
                <label htmlFor="fue-filtro">Filtrar por organismo, documento o página</label>
                <input
                  id="fue-filtro"
                  type="search"
                  autoComplete="off"
                  value={texto}
                  onChange={(e) => {
                    setTexto(e.target.value);
                  }}
                />
              </div>
              <OpenAll />
            </div>
            <p className="fue-resultado" role="status">
              {coincidencias === null
                ? ''
                : resumenFiltro(consulta, coincidencias, datos.totalFuentes)}
            </p>
            <table className="fue-tabla" aria-labelledby="fue-organismos">
              <thead hidden={coincidencias?.size === 0}>
                <tr>
                  <th scope="col">Organismo</th>
                  <th scope="col" className="fue-cuenta">
                    Fuentes
                  </th>
                </tr>
              </thead>
              {datos.organismos.map((o) => (
                <Organismo
                  key={o.id}
                  organismo={o}
                  abiertoAlCargar={o.id === pedido}
                  consulta={consulta}
                  coincidencia={coincidencias === null ? null : coincidencias.get(o.id)}
                />
              ))}
            </table>
          </section>
        )}
        {datos.editoresEnOtros.length > 0 ? (
          <section className="fue-otros-editores" aria-labelledby="fue-otros-editores">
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
