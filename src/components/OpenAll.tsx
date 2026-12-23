import { useEffect, useRef, useState } from 'react';
import './OpenAll.css';

/** Botón de un acordeón con estado propio (los organismos de «Fuentes»): su panel lleva esta marca. */
const PANEL_ACORDEON = 'data-plegable-panel';

function ponerDesplegables(raiz: ParentNode, abrir: boolean): void {
  for (const d of raiz.querySelectorAll('details')) if (d.open !== abrir) d.open = abrir;
  for (const b of raiz.querySelectorAll<HTMLButtonElement>(
    'button[aria-expanded][aria-controls]',
  )) {
    const panel = document.getElementById(b.getAttribute('aria-controls') ?? '');
    if (panel?.hasAttribute(PANEL_ACORDEON) !== true) continue;
    if ((b.getAttribute('aria-expanded') === 'true') !== abrir) b.click();
  }
}

/**
 * Abre y cierra de una vez todos los desplegables de la página (fase UX7, propuesta F4), para leerla o
 * imprimirla entera. Mientras están abiertos, también abre los de los bloques que se cargan al bajar.
 * No toca los paneles de los gráficos, que abren una cosa cada vez.
 */
export function OpenAll() {
  const [abiertos, setAbiertos] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const raiz = boton.current?.closest('main, article');
    if (!abiertos || !raiz) return;
    const observador = new MutationObserver((cambios) => {
      for (const c of cambios)
        for (const n of c.addedNodes) {
          if (!(n instanceof Element)) continue;
          if (n instanceof HTMLDetailsElement) n.open = true;
          ponerDesplegables(n, true);
        }
    });
    observador.observe(raiz, { childList: true, subtree: true });
    return () => {
      observador.disconnect();
    };
  }, [abiertos]);

  return (
    <div className="abrir-todos">
      <button
        ref={boton}
        type="button"
        className="abrir-todos-boton"
        data-todos-abiertos={abiertos ? '' : undefined}
        onClick={() => {
          const raiz = boton.current?.closest('main, article');
          if (raiz) ponerDesplegables(raiz, !abiertos);
          setAbiertos(!abiertos);
        }}
      >
        {abiertos ? 'Cerrar todos los desplegables' : 'Abrir todos los desplegables'}
      </button>
    </div>
  );
}
