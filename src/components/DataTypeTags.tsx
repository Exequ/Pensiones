import { ETIQUETA_TIPO, ordenarTipos, type TipoDato } from './tiposDato';
import './DataTypeTags.css';

/** Muestra de cada tipo: relleno (dato), punto (ley), contorno (cálculo) o rayado (proyección). */
function Muestra({ tipo }: { readonly tipo: TipoDato }) {
  return (
    <svg className="etiqueta-tipo-muestra" viewBox="0 0 12 12" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="10"
        height="10"
        fill={tipo === 'observado' ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={tipo === 'calculo' ? 3 : 1}
      />
      {tipo === 'ley' ? <rect x="4" y="4" width="4" height="4" fill="currentColor" /> : null}
      {tipo === 'proyeccion' ? (
        <path d="M1 6 6 1M1 11 11 1M6 11l5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      ) : null}
    </svg>
  );
}

/**
 * Etiquetas de qué es cada cifra de un gráfico o una tabla: «Dato observado», «Fijado por ley»,
 * «Cálculo de la web» y «Proyección». La muestra repite la diferencia sin depender del color.
 */
export function DataTypeTags({ tipos }: { readonly tipos: readonly TipoDato[] }) {
  const lista = ordenarTipos(tipos);
  if (lista.length === 0) return null;
  return (
    <span className="etiquetas-tipo">
      {lista.map((t, i) => (
        <span key={t} className="etiqueta-tipo">
          <Muestra tipo={t} />
          {ETIQUETA_TIPO[t]}
          {i < lista.length - 1 ? <span className="visualmente-oculto">, </span> : null}
        </span>
      ))}
    </span>
  );
}
