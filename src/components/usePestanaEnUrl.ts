import { useCallback } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

interface PestanaEnUrl<T extends string> {
  readonly pestana: T;
  /** El lector elige una pestaña. */
  readonly elegir: (valor: T) => void;
  /** La pestaña cambia para mostrar el destino de un enlace: se conserva ese destino. */
  readonly mostrar: (valor: T) => void;
}

/**
 * Pestaña de la página guardada en su dirección (`?pestana=…`), para compartirla y para que siga al
 * recargar. La de entrada (la primera, si no se dice otra) no se escribe; un valor desconocido también
 * lleva a ella.
 */
export function usePestanaEnUrl<T extends string>(
  valores: readonly [T, ...T[]],
  parametro = 'pestana',
  entrada: T = valores[0],
): PestanaEnUrl<T> {
  const [parametros, setParametros] = useSearchParams();
  const { state } = useLocation() as { state: unknown };
  const crudo = parametros.get(parametro);
  const pestana = valores.find((v) => v === crudo) ?? entrada;
  const cambiar = useCallback(
    (valor: T, estado: unknown) => {
      setParametros(
        (antes) => {
          const p = new URLSearchParams(antes);
          if (valor === entrada) p.delete(parametro);
          else p.set(parametro, valor);
          return p;
        },
        { replace: true, state: estado },
      );
    },
    [entrada, parametro, setParametros],
  );
  return {
    pestana,
    elegir: useCallback(
      (valor: T) => {
        cambiar(valor, null);
      },
      [cambiar],
    ),
    mostrar: useCallback(
      (valor: T) => {
        cambiar(valor, state);
      },
      [cambiar, state],
    ),
  };
}
