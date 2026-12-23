import { useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { PARAMETRO_PAISES, seleccionATexto, textoASeleccion } from './paises';

/**
 * Países que se comparan, guardados en la dirección (fase UX10, propuesta H5): siguen elegidos al cambiar
 * de pestaña, al recargar y en un enlace compartido.
 */
export function usePaisesEnUrl() {
  const [parametros, setParametros] = useSearchParams();
  const { state } = useLocation() as { state: unknown };
  const texto = parametros.get(PARAMETRO_PAISES);
  const seleccion = useMemo(() => textoASeleccion(texto), [texto]);
  const setSeleccion = useCallback(
    (nueva: ReadonlySet<string>) => {
      setParametros(
        (antes) => {
          const p = new URLSearchParams(antes);
          const valor = seleccionATexto(nueva);
          if (valor === undefined) p.delete(PARAMETRO_PAISES);
          else p.set(PARAMETRO_PAISES, valor);
          return p;
        },
        { replace: true, state },
      );
    },
    [setParametros, state],
  );
  return { seleccion, setSeleccion };
}
