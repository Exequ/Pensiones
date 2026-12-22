import { token } from './estiloGrafico';

interface BrandSymbolProps {
  /** Sobre el color principal (pie): figuras claras, porque las de color no contrastan. */
  readonly sobreOscuro?: boolean;
  readonly className: string;
}

/**
 * Símbolo de la web: tres generaciones. Va siempre junto al nombre escrito, así que no lleva texto
 * alternativo. Mismos trazos que `docs/identidad/simbolo.svg`.
 */
export function BrandSymbol({ sobreOscuro = false, className }: BrandSymbolProps) {
  const [joven, adulta, mayor] = sobreOscuro
    ? [token('ocre'), token('papel'), token('filete')]
    : [token('ocre'), token('verde-azulado'), token('vino')];
  return (
    <svg className={className} viewBox="0 0 96 92" fill="none" aria-hidden="true" focusable="false">
      <g fill={joven}>
        <path d="M4 88V66a15 15 0 0 1 30 0v22z" />
        <circle cx="19" cy="36" r="11" />
      </g>
      <g fill={adulta}>
        <path d="M37 88V48a17 17 0 0 1 34 0v40z" />
        <circle cx="54" cy="16" r="12" />
      </g>
      <g fill={mayor}>
        <path d="M74 88V62c0-9 5-13 10-13 7 0 9 5 9 12v27z" />
        <circle cx="83" cy="35" r="10" />
      </g>
    </svg>
  );
}
