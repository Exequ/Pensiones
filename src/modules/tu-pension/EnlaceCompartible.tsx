import { useId, useRef, useState } from 'react';
import { Field } from '../../components/Field';
import { TextoDividido } from '../../components/TextoDividido';
import { TEXTOS } from './textos';

interface EnlaceCompartibleProps {
  enlace: string;
  /** Tramos de la tabla que el enlace no puede incluir por su límite. */
  tramosOmitidos: number;
}

/**
 * Compartir la simulación (fase UX6, propuesta G8): un botón que copia el enlace y avisa, antes y después,
 * de que lleva los datos. El enlace solo se enseña si el navegador no deja copiarlo. No se envía nada.
 */
export function EnlaceCompartible({ enlace, tramosOmitidos }: EnlaceCompartibleProps) {
  /** Enlace con el que se pulsó el botón y si se pudo copiar: al cambiar los datos, el aviso caduca. */
  const [copia, setCopia] = useState<{ enlace: string; ok: boolean } | undefined>(undefined);
  const campo = useRef<HTMLTextAreaElement>(null);
  const idAviso = useId();
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopia({ enlace, ok: true });
    } catch {
      setCopia({ enlace, ok: false });
      requestAnimationFrame(() => {
        campo.current?.focus();
        campo.current?.select();
      });
    }
  };
  const fallida = copia !== undefined && !copia.ok;
  const vigente = copia?.enlace === enlace;
  return (
    <section className="seccion tp-enlace" aria-labelledby="tp-enlace-titulo">
      <h2 id="tp-enlace-titulo">{TEXTOS.enlaceTitulo}</h2>
      <TextoDividido texto={TEXTOS.enlaceIntro} />
      <p className="campo-ayuda" id={idAviso}>
        {TEXTOS.enlacePrivacidad}
      </p>
      {tramosOmitidos > 0 ? <p className="campo-ayuda">{TEXTOS.enlaceTramosOmitidos}</p> : null}
      <div className="tp-restablecer">
        <button
          type="button"
          className="tp-boton"
          aria-describedby={idAviso}
          onClick={() => {
            void copiar();
          }}
        >
          {TEXTOS.enlaceCopiar}
        </button>
        <p className="tp-copia-estado" role="status">
          {vigente ? (copia.ok ? TEXTOS.enlaceCopiado : TEXTOS.enlaceNoCopiado) : ''}
        </p>
      </div>
      {fallida ? (
        <Field etiqueta={TEXTOS.enlaceCampo}>
          {(atributos) => (
            <textarea
              {...atributos}
              ref={campo}
              readOnly
              rows={3}
              spellCheck={false}
              value={enlace}
            />
          )}
        </Field>
      ) : null}
    </section>
  );
}
