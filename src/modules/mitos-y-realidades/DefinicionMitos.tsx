import { DefinitionById } from '../../components/DefinitionById';
import type { DatoRotulado } from '../../components/fuentes';
import {
  DEFINICIONES_R14,
  fuentesDefinicionR14,
} from '../cotizantes-y-pensionistas/r14/fuentes-r14';
import { fuentesDefinicionHucha } from '../hucha/fuentes-hucha';
import {
  DEFINICIONES_DE_ESTA_PAGINA as DEFINICIONES_SISTEMAS,
  fuentesDefinicionSistemas,
} from '../otros-sistemas/fuentes-sistemas';

/**
 * Fuentes de las definiciones del módulo que muestra «Mitos y realidades»: cada definición se lee
 * con el resolver de la página para la que se escribió (R7: «Financiación y déficit»; R8: «La
 * hucha»; R10: «Otros sistemas»; R14: «Cotizantes y pensionistas»). La página no vuelve a cargar
 * ni a transformar ninguna serie: reutiliza los cargadores de esas páginas.
 */
export function fuentesDefinicionMitos(
  referencia: string,
  idDefinicion: string,
): DatoRotulado | readonly DatoRotulado[] | undefined {
  if (DEFINICIONES_R14.includes(idDefinicion)) return fuentesDefinicionR14(referencia);
  if (DEFINICIONES_SISTEMAS.includes(idDefinicion))
    return fuentesDefinicionSistemas(referencia, idDefinicion);
  // Las de «La hucha» y, si no son de esa página, las de «Financiación y déficit».
  return fuentesDefinicionHucha(referencia, idDefinicion);
}

/** Definición del módulo de definiciones con las fuentes que carga esta página (fase R11). */
export function DefinicionMitos({ id, ancla }: { readonly id: string; readonly ancla?: string }) {
  return (
    <DefinitionById
      id={id}
      fuentes={fuentesDefinicionMitos}
      {...(ancla === undefined ? {} : { ancla })}
    />
  );
}
