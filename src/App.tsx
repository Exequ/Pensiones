import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Inicio } from './app/Inicio';
import { Layout } from './app/Layout';
import { NoEncontrada } from './app/PaginasAuxiliares';
import { PAGINAS } from './modules/paginas';
import { EnlaceAntiguo } from './modules/reformas/EnlaceAntiguo';
import { SECCIONES } from './modules/secciones';

// El laboratorio de diseño (y Observable Plot) se carga solo si se visita /diseno.
const DesignLab = lazy(() => import('./design-lab/DesignLab'));

/** «Fuentes» (con su catálogo, calculado al compilar) se carga solo si se visita. */
const PaginaFuentes = lazy(() => import('./app/fuentes/PaginaFuentes'));

/** «Registro de cambios» también se carga solo si se visita (fase RT: la ruta sigue, sin enlaces). */
const PaginaCambios = lazy(() => import('./app/cambios/PaginaCambios'));

/** Aviso mientras se descarga el módulo de una página (carga perezosa). */
function Cargando() {
  return (
    <p className="contenedor pagina texto-interfaz" role="status">
      Cargando…
    </p>
  );
}

/** Rutas de la web. HashRouter evita errores 404 al recargar en GitHub Pages. */
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          {SECCIONES.map(({ slug }) => {
            const Pagina = PAGINAS[slug];
            return (
              <Route
                key={slug}
                path={slug}
                element={
                  <Suspense fallback={<Cargando />}>
                    <Pagina />
                  </Suspense>
                }
              />
            );
          })}
          <Route
            path="fuentes"
            element={
              <Suspense fallback={<Cargando />}>
                <PaginaFuentes />
              </Suspense>
            }
          />
          <Route
            path="cambios"
            element={
              <Suspense fallback={<Cargando />}>
                <PaginaCambios />
              </Suspense>
            }
          />
          <Route
            path="diseno"
            element={
              <Suspense fallback={<Cargando />}>
                <DesignLab />
              </Suspense>
            }
          />
          <Route
            path="*"
            element={
              <EnlaceAntiguo>
                <NoEncontrada />
              </EnlaceAntiguo>
            }
          />
        </Route>
      </Routes>
    </HashRouter>
  );
}
