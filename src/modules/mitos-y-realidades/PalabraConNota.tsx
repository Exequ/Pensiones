import { useId, useState, type ReactNode } from 'react';

interface PalabraConNotaProps {
  /** Palabra del texto que abre la nota: va en negrita y subrayada. */
  readonly palabra: string;
  /** Texto del recuadro. */
  readonly children: ReactNode;
}

/**
 * Palabra de un párrafo que abre un recuadro de texto (fase RM2b): se abre o se cierra al pulsarla
 * (botón con `aria-expanded` y `aria-controls`, accesible con el teclado; Escape lo cierra) y, en
 * los dispositivos con puntero que puede pasar por encima, también mientras el ratón está sobre la
 * palabra o el recuadro (regla `:hover` de `Mitos.css`, sin JavaScript). El recuadro sigue en el DOM aunque esté cerrado. El párrafo que
 * la contiene lleva la clase `mito-parrafo-con-nota`, que sitúa el recuadro bajo el párrafo sin
 * desbordar el ancho de la columna. Sin animaciones ni sombras.
 */
export function PalabraConNota({ palabra, children }: PalabraConNotaProps) {
  const [abierta, setAbierta] = useState(false);
  const id = useId();
  return (
    <span className="palabra-nota">
      <button
        type="button"
        className="palabra-nota-boton"
        aria-expanded={abierta}
        aria-controls={id}
        onClick={() => {
          setAbierta((a) => !a);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setAbierta(false);
        }}
      >
        {palabra}
      </button>
      <span id={id} className="palabra-nota-caja" hidden={!abierta}>
        {children}
      </span>
    </span>
  );
}
