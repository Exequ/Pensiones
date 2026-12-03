import { Fragment, isValidElement, type ReactNode } from 'react';

/**
 * Texto de una nota que es solo texto (cadenas, números, condicionales y fragmentos), para poder
 * dividirla en «aviso visible» y «resto plegado». `null` si lleva otros elementos (enlaces, negritas…):
 * esa nota se muestra tal cual.
 */
export function textoPlanoDeNota(nodo: ReactNode): string | null {
  if (nodo === null || nodo === undefined || typeof nodo === 'boolean') return '';
  if (typeof nodo === 'string' || typeof nodo === 'number') return String(nodo);
  if (Array.isArray(nodo)) {
    let texto = '';
    for (const hijo of nodo as ReactNode[]) {
      const t = textoPlanoDeNota(hijo);
      if (t === null) return null;
      texto += t;
    }
    return texto;
  }
  if (isValidElement<{ children?: ReactNode }>(nodo) && nodo.type === Fragment) {
    return textoPlanoDeNota(nodo.props.children);
  }
  return null;
}
