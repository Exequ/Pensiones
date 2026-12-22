import type { ReactNode } from 'react';
import type { SlugNavegable } from '../modules/navegacion';
import { token } from './estiloGrafico';

const PRINCIPAL = token('principal');
const VERDE = token('verde-azulado');
const OCRE = token('ocre');
const VINO = token('vino');
const PAPEL = token('papel');

/** Un dibujo por página, en una rejilla de 64 × 64 (originales en `docs/propuestas-interfaz/svg`). */
const DIBUJOS: Readonly<Record<SlugNavegable, ReactNode>> = {
  'tu-pension': (
    <>
      <path d="M12 6h40v52H12z" fill={PRINCIPAL} />
      <path d="M18 12h28v12H18zM39 42h7v7h-7z" fill={OCRE} />
      <path
        d="M18 30h7v7h-7zM28.5 30h7v7h-7zM39 30h7v7h-7zM18 42h7v7h-7zM28.5 42h7v7h-7z"
        fill={PAPEL}
      />
    </>
  ),
  'tipos-de-pension': (
    <>
      <path d="M4 34a28 28 0 0 1 56 0z" fill={VINO} />
      <path d="M22 34a10 28 0 0 1 20 0z" fill={OCRE} />
      <path d="M32 34v18a6 6 0 0 0 12 0" fill="none" stroke={PRINCIPAL} strokeWidth="5" />
    </>
  ),
  'como-se-calcula': (
    <>
      <path d="M6 38h22v20H6z" fill={OCRE} />
      <path d="M36 38h22v20H36z" fill={VERDE} />
      <path d="M32 6v24M20 18h24" stroke={PRINCIPAL} strokeWidth="7" />
    </>
  ),
  reformas: (
    <>
      <path d="M12 4h28l12 12v44H12z" fill={OCRE} />
      <path d="M40 4l12 12H40z" fill={PRINCIPAL} />
      <path d="M20 26h24M20 36h24M20 46h12" stroke={PRINCIPAL} strokeWidth="5" />
    </>
  ),
  'cobrado-frente-a-cotizado': (
    <>
      <path d="M6 48h22v8H6zM6 38h22v8H6z" fill={VERDE} />
      <path d="M36 48h22v8H36zM36 38h22v8H36zM36 28h22v8H36zM36 18h22v8H36z" fill={VINO} />
    </>
  ),
  'financiacion-y-deficit': (
    <>
      <path d="M4 16h18c14 0 6 18 20 18h18" fill="none" stroke={VERDE} strokeWidth="13" />
      <path d="M4 48h18c12 0 8-6 20-6h18" fill="none" stroke={OCRE} strokeWidth="7" />
    </>
  ),
  hucha: (
    <>
      <path
        d="M32 12C14 12 6 24 6 37c0 13 10 21 26 21s26-8 26-21c0-13-8-25-26-25zM28 4h8v10h-8z"
        fill={VINO}
      />
      <path d="M21 27h22" stroke={PAPEL} strokeWidth="5" />
    </>
  ),
  'cotizantes-y-pensionistas': (
    <>
      <path d="M4 58V38a10 10 0 0 1 20 0v20z" fill={VERDE} />
      <circle cx="14" cy="16" r="8" fill={VERDE} />
      <path d="M32 58V40a10 10 0 0 1 20 0v18z" fill={OCRE} />
      <circle cx="42" cy="18" r="8" fill={OCRE} />
      <path d="M59 58V40q0-6-5-6" fill="none" stroke={PRINCIPAL} strokeWidth="4" />
    </>
  ),
  proyecciones: (
    <>
      <path d="M6 52l14-14 10 6" fill="none" stroke={PRINCIPAL} strokeWidth="7" />
      <path d="M34 40l24-28" stroke={VINO} strokeWidth="7" strokeDasharray="8 5" />
    </>
  ),
  'otros-sistemas': (
    <>
      <circle cx="32" cy="32" r="26" fill={OCRE} />
      <path d="M32 6v52M6 32h52" stroke={PRINCIPAL} strokeWidth="4" />
      <ellipse cx="32" cy="32" rx="12" ry="26" fill="none" stroke={PRINCIPAL} strokeWidth="4" />
    </>
  ),
  'mitos-y-realidades': (
    <>
      <path d="M6 8h52v36H28L14 58V44H6z" fill={VINO} />
      <path d="M20 20h10v8l-5 7h-5l3-7h-3zM34 20h10v8l-5 7h-5l3-7h-3z" fill={PAPEL} />
    </>
  ),
  'escala-del-gasto': (
    <>
      <path d="M6 12h52v46H6z" fill={OCRE} />
      <path
        d="M6 12h52v12H6zM15.5 6h5v10h-5zM43.5 6h5v10h-5zM14 31h8v8h-8zM28 31h8v8h-8zM42 31h8v8h-8zM14 44h8v8h-8z"
        fill={PRINCIPAL}
      />
    </>
  ),
  metodologia: (
    <>
      <circle cx="26" cy="26" r="17" fill={PAPEL} stroke={PRINCIPAL} strokeWidth="7" />
      <path d="M39 39l18 18" stroke={VERDE} strokeWidth="9" />
    </>
  ),
  fuentes: (
    <>
      <path d="M4 12c12-4 22-2 28 4v42c-6-6-16-8-28-4z" fill={VERDE} />
      <path d="M60 12c-12-4-22-2-28 4v42c6-6 16-8 28-4z" fill={OCRE} />
    </>
  ),
};

interface PageIconProps {
  readonly pagina: SlugNavegable;
  readonly className: string;
}

/** Icono de una página. Va siempre junto a su nombre: no lleva texto alternativo. */
export function PageIcon({ pagina, className }: PageIconProps) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
      {DIBUJOS[pagina]}
    </svg>
  );
}
