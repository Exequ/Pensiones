import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { NOMBRE_SITIO } from '../config';
import { ENLACE_DIRECTO, GRUPOS_DESPLEGABLES, grupoDeRuta } from '../modules/navegacion';
import { BrandSymbol } from './BrandSymbol';
import { PageIcon } from './PageIcon';
import { SearchBox } from './SearchBox';
import './Header.css';

/**
 * Cabecera del sitio, en una sola banda: marca, navegación principal agrupada y el botón «Calcula tu
 * pensión», siempre a la vista en escritorio.
 *
 * La lupa abre el buscador (`SearchBox`) bajo la banda; se cierra con Esc, al pulsar fuera y al elegir.
 *
 * Patrón de «disclosure» (no `role="menu"`): cada grupo es un botón con `aria-expanded` y
 * `aria-controls` que muestra una lista de enlaces. Solo hay un grupo abierto a la vez; se cierra
 * con Esc (el foco vuelve a su botón), al elegir un enlace, al cambiar de ruta, al pulsar fuera del
 * menú y cuando el foco sale del grupo. Cada enlace lleva el icono de su página y una descripción
 * corta (`aria-describedby`: no forma parte del nombre del enlace). En pantallas estrechas
 * (< 1200 px) todo va tras el botón «Menú» y los grupos se despliegan en acordeón. Los grupos salen
 * de `GRUPOS_NAVEGACION`.
 */
export function Header() {
  const [abierto, setAbierto] = useState(false);
  const [grupoAbierto, setGrupoAbierto] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const idBuscador = useId();
  const cabecera = useRef<HTMLElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const botonBuscar = useRef<HTMLButtonElement>(null);
  const idNavegacion = useId();
  const prefijo = useId();
  const navegacion = useRef<HTMLElement>(null);
  const botonMenu = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const grupoActual = grupoDeRuta(pathname)?.id;

  // Cierra el menú móvil y el grupo abierto al cambiar de página.
  const [rutaAnterior, setRutaAnterior] = useState(pathname);
  if (rutaAnterior !== pathname) {
    setRutaAnterior(pathname);
    setAbierto(false);
    setGrupoAbierto(null);
    setBuscando(false);
  }

  useEffect(() => {
    if (!buscando) return;
    campo.current?.focus();
    const alPulsarTecla = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      setBuscando(false);
      botonBuscar.current?.focus();
    };
    const alPulsarFuera = (evento: MouseEvent) => {
      if (evento.target instanceof Node && cabecera.current?.contains(evento.target)) return;
      setBuscando(false);
    };
    document.addEventListener('keydown', alPulsarTecla);
    document.addEventListener('click', alPulsarFuera);
    return () => {
      document.removeEventListener('keydown', alPulsarTecla);
      document.removeEventListener('click', alPulsarFuera);
    };
  }, [buscando]);

  useEffect(() => {
    if (!abierto && grupoAbierto === null) return;
    const alPulsarTecla = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      if (grupoAbierto !== null) {
        // Primero se cierra el grupo y el foco vuelve a su botón.
        const boton = document.getElementById(`${prefijo}-${grupoAbierto}-boton`);
        setGrupoAbierto(null);
        boton?.focus();
        return;
      }
      const dentro = navegacion.current?.contains(document.activeElement) === true;
      setAbierto(false);
      if (dentro) botonMenu.current?.focus();
    };
    const alPulsarFuera = (evento: MouseEvent) => {
      if (grupoAbierto === null) return;
      const destino = evento.target;
      if (destino instanceof Node && navegacion.current?.contains(destino)) return;
      setGrupoAbierto(null);
    };
    // El foco sale del grupo abierto (Tab tras su último enlace): se cierra. Con el ratón o el dedo no
    // se cierra aquí, sino al terminar la pulsación: en móvil, plegar el panel antes de soltar mueve lo
    // que hay debajo y la pulsación se pierde.
    let pulsando = false;
    const alBajar = () => {
      pulsando = true;
    };
    const alSoltar = () => {
      pulsando = false;
    };
    const alSalirElFoco = (evento: FocusEvent) => {
      if (pulsando) return;
      const siguiente = evento.relatedTarget;
      const grupo = document.getElementById(
        `${prefijo}-${grupoAbierto ?? ''}-boton`,
      )?.parentElement;
      if (siguiente instanceof Node && grupo && !grupo.contains(siguiente)) {
        setGrupoAbierto(null);
      }
    };
    const nav = navegacion.current;
    document.addEventListener('keydown', alPulsarTecla);
    document.addEventListener('click', alPulsarFuera);
    document.addEventListener('mousedown', alBajar);
    document.addEventListener('mouseup', alSoltar);
    nav?.addEventListener('focusout', alSalirElFoco);
    return () => {
      document.removeEventListener('keydown', alPulsarTecla);
      document.removeEventListener('click', alPulsarFuera);
      document.removeEventListener('mousedown', alBajar);
      document.removeEventListener('mouseup', alSoltar);
      nav?.removeEventListener('focusout', alSalirElFoco);
    };
  }, [abierto, grupoAbierto, prefijo]);

  const cerrar = () => {
    setAbierto(false);
    setGrupoAbierto(null);
  };

  return (
    <header ref={cabecera} className="cabecera">
      <div className="contenedor cabecera-barra">
        <Link to="/" className="cabecera-marca">
          <BrandSymbol className="cabecera-simbolo" />
          <span className="cabecera-nombre">{NOMBRE_SITIO}</span>
        </Link>
        <button
          ref={botonBuscar}
          type="button"
          className="cabecera-boton-buscar"
          aria-label="Buscar"
          aria-expanded={buscando}
          aria-controls={buscando ? idBuscador : undefined}
          onClick={() => {
            setBuscando((b) => !b);
            cerrar();
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor">
            <circle cx="10.5" cy="10.5" r="6.5" strokeWidth="2.5" />
            <path d="M15.5 15.5 21 21" strokeWidth="3" />
          </svg>
        </button>
        <button
          ref={botonMenu}
          type="button"
          className="cabecera-boton-menu"
          aria-expanded={abierto}
          aria-controls={idNavegacion}
          onClick={() => {
            setAbierto((a) => !a);
            setGrupoAbierto(null);
            setBuscando(false);
          }}
        >
          {abierto ? 'Cerrar' : 'Menú'}
        </button>
        <nav
          ref={navegacion}
          id={idNavegacion}
          className="navegacion"
          aria-label="Secciones"
          data-abierta={abierto ? 'si' : 'no'}
        >
          <ul className="navegacion-lista">
            {GRUPOS_DESPLEGABLES.map((grupo) => {
              const desplegado = grupoAbierto === grupo.id;
              const idPanel = `${prefijo}-${grupo.id}-panel`;
              return (
                <li
                  key={grupo.id}
                  className="navegacion-elemento"
                  data-actual={grupo.id === grupoActual ? 'si' : 'no'}
                >
                  <button
                    type="button"
                    id={`${prefijo}-${grupo.id}-boton`}
                    className="navegacion-boton-grupo"
                    aria-expanded={desplegado}
                    aria-controls={idPanel}
                    onClick={() => {
                      setGrupoAbierto(desplegado ? null : grupo.id);
                      setBuscando(false);
                    }}
                  >
                    {grupo.titulo}
                  </button>
                  <ul id={idPanel} className="navegacion-panel" hidden={!desplegado}>
                    {grupo.enlaces.map((enlace) => (
                      <li key={enlace.slug} className="navegacion-pagina">
                        <PageIcon pagina={enlace.slug} className="navegacion-icono" />
                        <NavLink
                          to={enlace.ruta}
                          className="navegacion-enlace"
                          aria-describedby={`${prefijo}-${enlace.slug}`}
                          onClick={cerrar}
                        >
                          {enlace.titulo}
                        </NavLink>
                        <p id={`${prefijo}-${enlace.slug}`} className="navegacion-resumen">
                          {enlace.resumenMenu}
                        </p>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
            <li
              className="navegacion-elemento"
              data-actual={grupoActual === 'tu-pension' ? 'si' : 'no'}
            >
              <NavLink to={ENLACE_DIRECTO.ruta} className="navegacion-calcula" onClick={cerrar}>
                {ENLACE_DIRECTO.titulo}
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
      {buscando ? (
        <SearchBox
          id={idBuscador}
          campo={campo}
          onElegir={() => {
            setBuscando(false);
          }}
        />
      ) : null}
    </header>
  );
}
