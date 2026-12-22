import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { apartadoVisible, irAEncabezado, type EntradaIndice } from './anclas';
import { InternalLink } from './InternalLink';
import { OpenAll } from './OpenAll';
import './OnThisPage.css';

interface OnThisPageProps {
  /** Apartados de la página, en orden (cada `destino` es el `id` de un encabezado). */
  readonly entradas: readonly EntradaIndice[];
  /** Nombre del índice (por defecto, «En esta página»). */
  readonly titulo?: string;
  /** Pestaña elegida, si la página las tiene: el índice es el de sus apartados. */
  readonly parte?: string;
  /** Apartados a los que también se puede ir desde la barra: las demás pestañas y lo que va antes. */
  readonly otras?: { readonly titulo: string; readonly entradas: readonly EntradaIndice[] };
}

/** Más paradas que estas no caben en la barra: se ve solo el nombre de la parte y el botón. */
const MAXIMO_PARADAS_EN_BARRA = 15;

/** Paradas por fila en ordenador: todas en una hasta seis; más, en filas parecidas. */
const paradasPorFila = (n: number): number => (n <= 6 ? Math.max(3, n) : n <= 8 ? 4 : 5);

/**
 * Apartado que se está leyendo y si el índice ya ha quedado por encima de la ventana (sin
 * dependencias: un oyente pasivo y un fotograma).
 */
function useLectura(
  entradas: readonly EntradaIndice[],
  indice: RefObject<HTMLElement | null>,
): { readonly activo: number | null; readonly pasado: boolean } {
  const [lectura, setLectura] = useState<{ activo: number | null; pasado: boolean }>({
    activo: null,
    pasado: false,
  });
  useEffect(() => {
    let pendiente = 0;
    const medir = () => {
      pendiente = 0;
      const activo = apartadoVisible(
        entradas.map(
          (e) => document.getElementById(e.destino)?.getBoundingClientRect().top ?? null,
        ),
      );
      const pasado = (indice.current?.getBoundingClientRect().bottom ?? 0) < 0;
      setLectura((l) => (l.activo === activo && l.pasado === pasado ? l : { activo, pasado }));
    };
    const alDesplazar = () => {
      if (pendiente === 0) pendiente = window.requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener('scroll', alDesplazar, { passive: true });
    window.addEventListener('resize', alDesplazar, { passive: true });
    return () => {
      window.removeEventListener('scroll', alDesplazar);
      window.removeEventListener('resize', alDesplazar);
      if (pendiente !== 0) window.cancelAnimationFrame(pendiente);
    };
  }, [entradas, indice]);
  return lectura;
}

/** Punto de una parada de la línea: relleno si ya se ha leído, con anillo si es la actual. */
function Parada() {
  return (
    <svg className="parada" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="7" />
    </svg>
  );
}

const estadoDeParada = (i: number, activo: number | null): 'leida' | 'actual' | 'siguiente' =>
  activo === null || i > activo ? 'siguiente' : i === activo ? 'actual' : 'leida';

function Entradas({
  entradas,
  activo,
  onIr,
}: {
  readonly entradas: readonly EntradaIndice[];
  readonly activo: number | null;
  readonly onIr?: () => void;
}) {
  return entradas.map((e, i) => (
    <li key={e.destino} className="indice-pagina-elemento" data-parada={estadoDeParada(i, activo)}>
      <Parada />
      <InternalLink
        destino={e.destino}
        className="indice-pagina-enlace"
        {...(onIr === undefined ? {} : { onIr })}
        {...(i === activo ? { 'aria-current': 'location' as const } : {})}
      >
        {e.titulo}
      </InternalLink>
      {e.resumen ? <span className="indice-pagina-resumen">{e.resumen}</span> : null}
    </li>
  ));
}

/**
 * Barra fija con la parte que se está leyendo y el botón «Índice» (fase UX7, propuestas B1 y J1): abajo
 * y siempre en móvil; arriba en ordenador, cuando el índice de la página ya no se ve. Los puntos de la
 * línea son un atajo para el ratón: con el teclado y el lector de pantalla, la lista completa está en
 * «Índice».
 */
function BarraIndice({
  entradas,
  titulo,
  parte,
  otras,
  activo,
  fueraDeLaVista,
}: OnThisPageProps & {
  readonly titulo: string;
  readonly activo: number | null;
  readonly fueraDeLaVista: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const idPanel = useId();
  const barra = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const cerrarFuera = (evento: Event) => {
      if (evento.target instanceof Node && barra.current?.contains(evento.target) !== true)
        setAbierto(false);
    };
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener('pointerdown', cerrarFuera);
    document.addEventListener('focusin', cerrarFuera);
    document.addEventListener('keydown', alPulsar);
    return () => {
      document.removeEventListener('pointerdown', cerrarFuera);
      document.removeEventListener('focusin', cerrarFuera);
      document.removeEventListener('keydown', alPulsar);
    };
  }, [abierto]);

  const cerrar = () => {
    setAbierto(false);
  };
  const actual = activo === null ? undefined : entradas[activo];
  return (
    <nav
      ref={barra}
      className="indice-barra"
      aria-label={`Índice: ${titulo}`}
      data-fuera={fueraDeLaVista || abierto ? 'si' : 'no'}
    >
      <div className="contenedor indice-barra-fila">
        <p className="indice-barra-parte">
          {parte === undefined ? null : <span className="indice-barra-pestana">{parte}</span>}
          <span className="indice-barra-titulo">
            {actual === undefined || activo === null
              ? titulo
              : `${String(activo + 1)} de ${String(entradas.length)}: ${actual.titulo}`}
          </span>
        </p>
        {entradas.length > MAXIMO_PARADAS_EN_BARRA ? null : (
          <div className="indice-barra-linea" aria-hidden="true">
            {entradas.map((e, i) => (
              <button
                key={e.destino}
                type="button"
                tabIndex={-1}
                className="indice-barra-parada"
                data-parada={estadoDeParada(i, activo)}
                onClick={() => {
                  cerrar();
                  irAEncabezado(e.destino);
                }}
              >
                <Parada />
                <span className="indice-barra-rotulo">{e.titulo}</span>
              </button>
            ))}
          </div>
        )}
        <button
          ref={boton}
          type="button"
          className="indice-barra-boton"
          aria-expanded={abierto}
          aria-controls={idPanel}
          onClick={() => {
            setAbierto((a) => !a);
          }}
        >
          Índice
        </button>
        <div id={idPanel} className="indice-barra-panel" hidden={!abierto}>
          {abierto ? (
            <>
              <ol className="indice-barra-lista">
                <Entradas entradas={entradas} activo={activo} onIr={cerrar} />
              </ol>
              {otras === undefined ? null : (
                <>
                  <p className="indice-pagina-titulo">{otras.titulo}</p>
                  <ul className="indice-barra-lista indice-barra-lista--otras">
                    <Entradas entradas={otras.entradas} activo={null} onIr={cerrar} />
                  </ul>
                </>
              )}
            </>
          ) : null}
        </div>
      </div>
    </nav>
  );
}

/**
 * Índice de una página larga, como una línea de paradas (fase UX7, propuesta B1): enlaces a sus
 * encabezados que mueven el desplazamiento y el foco sin cambiar la dirección (compatible con
 * `HashRouter`). Va bajo la cabecera, a todo el ancho, y marca por dónde va el lector
 * (`aria-current="location"`); al bajar lo sustituye una barra fija, que en móvil es lo único que se ve
 * y va abajo. Lleva también el botón que abre todos los desplegables. Va dentro de una rejilla
 * `.articulo`, en el lugar del flujo donde se lee.
 */
export function OnThisPage({ entradas, titulo = 'En esta página', parte, otras }: OnThisPageProps) {
  const idTitulo = useId();
  const marco = useRef<HTMLDivElement>(null);
  const { activo, pasado } = useLectura(entradas, marco);
  return (
    <div ref={marco} className="indice-pagina-marco">
      <nav className="indice-pagina" aria-labelledby={idTitulo}>
        <p className="indice-pagina-titulo" id={idTitulo}>
          {titulo}
        </p>
        <ol
          className="indice-pagina-lista"
          data-por-fila={paradasPorFila(entradas.length)}
          data-filas={entradas.length > 6 ? 'varias' : 'una'}
        >
          <Entradas entradas={entradas} activo={activo} />
        </ol>
      </nav>
      <OpenAll />
      <BarraIndice
        entradas={entradas}
        titulo={titulo}
        {...(parte === undefined ? {} : { parte })}
        {...(otras === undefined ? {} : { otras })}
        activo={activo}
        fueraDeLaVista={pasado}
      />
    </div>
  );
}
