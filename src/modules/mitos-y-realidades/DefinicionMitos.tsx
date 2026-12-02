import { DefinitionById } from '../../components/DefinitionById';
import { fuentesDefinicionMitos } from './fuentes-definiciones';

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
