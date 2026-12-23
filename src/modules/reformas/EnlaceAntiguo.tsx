import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/**
 * Enlaces antiguos a una norma o a un apartado de «Reformas», escritos como ancla (`#ref-…`). Con
 * `HashRouter` se leen como una ruta desconocida: aquí se llevan a «Reformas», que abre la norma a la
 * que apuntan (`useAnclaPendiente`). Las demás rutas desconocidas siguen como estaban.
 */
export function EnlaceAntiguo({ children }: { readonly children: ReactNode }) {
  const { pathname } = useLocation();
  const ancla = /^\/(ref-[a-z0-9-]+)$/.exec(pathname)?.[1];
  if (ancla === undefined) return children;
  return <Navigate to="/reformas" replace state={{ ancla }} />;
}
