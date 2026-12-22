import type { ReactNode } from 'react';
import { dividirParrafo } from '../engine/notas-plegables';
import { Collapsible } from './Collapsible';
import { NOMBRE_POR_DEFECTO, useDentroDePlegable, type TipoPlegable } from './plegable';
import { textoPlanoDeNota } from './textoNota';

/** Número de palabras a partir del cual un párrafo explicativo se divide. */
export const UMBRAL_PALABRAS_PARRAFO = 28;
/** Palabras que como mínimo quedan a la vista de un párrafo dividido. */
export const MINIMO_PALABRAS_VISIBLES = 14;

interface TextoDivididoProps {
  /** Párrafos como texto: el primero se divide y los demás van al desplegable. */
  readonly texto?: readonly string[] | string;
  /** Contenido de un párrafo (cadenas, números y fragmentos); si lleva otros elementos, no se divide. */
  readonly children?: ReactNode;
  /** Nombre del desplegable con el resto del texto: dice qué hay dentro. Obligatorio si se pliega. */
  readonly titulo?: string | undefined;
  /** Clase de contenido del desplegable. */
  readonly tipo?: TipoPlegable;
  readonly className?: string;
  readonly id?: string;
  readonly umbral?: number;
  readonly minimo?: number;
}

/**
 * Párrafo de explicación (fase RT): las primeras frases quedan a la vista y el resto va a un
 * desplegable con su propio nombre (`titulo`) si el texto es largo; un texto corto se muestra entero. Dentro de un desplegable no se
 * divide (no se abre un desplegable dentro de otro).
 */
export function TextoDividido({
  texto,
  children,
  titulo,
  tipo,
  className,
  id,
  umbral = UMBRAL_PALABRAS_PARRAFO,
  minimo = MINIMO_PALABRAS_VISIBLES,
}: TextoDivididoProps) {
  const dentro = useDentroDePlegable();
  const propiedades = {
    ...(className === undefined ? {} : { className }),
    ...(id === undefined ? {} : { id }),
  };
  const parrafos = texto === undefined ? [] : typeof texto === 'string' ? [texto] : texto;
  const [primero, ...demas] = parrafos;
  const plano = primero ?? textoPlanoDeNota(children);
  if (dentro || plano === null) {
    return (
      <>
        <p {...propiedades}>{primero ?? children}</p>
        {demas.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </>
    );
  }
  const { visible, resto } = dividirParrafo(plano, umbral, minimo);
  const plegado = [resto, ...demas].filter((t) => t !== '');
  return (
    <>
      <p {...propiedades}>{visible}</p>
      {plegado.length === 0 ? null : (
        <Collapsible titulo={titulo ?? NOMBRE_POR_DEFECTO} tipo={tipo}>
          {plegado.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </Collapsible>
      )}
    </>
  );
}
