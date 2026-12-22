import type { EjemploParaEmpezar } from './ejemplos';
import { TEXTOS_FRASE } from './textos-frase';

interface EjemplosProps {
  ejemplos: readonly EjemploParaEmpezar[];
  onElegir: (ejemplo: EjemploParaEmpezar) => void;
}

/** Ejemplos para empezar (fase UX6, propuesta G4): al pulsar uno, rellena los datos y se calcula. */
export function Ejemplos({ ejemplos, onElegir }: EjemplosProps) {
  return (
    <section className="tp-ejemplos" aria-labelledby="tp-ejemplos-titulo">
      <h3 id="tp-ejemplos-titulo">{TEXTOS_FRASE.ejemplosTitulo}</h3>
      <ul className="tp-ejemplos-lista">
        {ejemplos.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              className="tp-ejemplo"
              onClick={() => {
                onElegir(e);
              }}
            >
              <span className="tp-ejemplo-titulo">{e.titulo}</span>
              <span>{e.descripcion}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="campo-ayuda">{TEXTOS_FRASE.ejemplosNota}</p>
    </section>
  );
}
