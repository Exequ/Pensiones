import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { NextPages } from '../components/NextPages';
import { useDestinoDeBusqueda } from './useDestinoDeBusqueda';
import './Layout.css';

/** Estructura común: enlace de salto, cabecera, contenido, páginas por las que seguir y pie. */
export function Layout() {
  const { pathname, state } = useLocation() as {
    pathname: string;
    state: { ancla?: unknown } | null;
  };
  const ancla = typeof state?.ancla === 'string' ? state.ancla : undefined;
  const principal = useRef<HTMLElement>(null);
  const primeraCarga = useRef(true);
  useDestinoDeBusqueda();

  // Al cambiar de página: arriba del todo y foco en el contenido (no en la primera carga).
  useEffect(() => {
    if (primeraCarga.current) {
      primeraCarga.current = false;
      return;
    }
    // Si la página de destino ya ha llevado el foco a su apartado (`useAnclaPendiente`, que corre
    // antes que este efecto cuando la página no se carga en diferido), no se le quita ni se sube.
    if (ancla !== undefined && document.activeElement?.id === ancla) return;
    window.scrollTo(0, 0);
    principal.current?.focus({ preventScroll: true });
    // Solo al cambiar de página: el destino de la navegación no es una dependencia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <>
      <a
        className="saltar-al-contenido"
        href="#contenido"
        onClick={(evento) => {
          // Con HashRouter, un ancla normal cambiaría de ruta: se mueve el foco a mano.
          evento.preventDefault();
          principal.current?.focus();
        }}
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" ref={principal} tabIndex={-1} className="principal">
        <Outlet />
        <NextPages />
      </main>
      <Footer />
    </>
  );
}
