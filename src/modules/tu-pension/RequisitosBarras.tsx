import type { RequisitoVista } from './presentador';

/**
 * Requisitos en barras (fase UX6, propuesta G5): la barra es lo acreditado y la marca, lo exigido. Las
 * cifras y si se cumple van siempre en texto; el dibujo es un apoyo y solo aparece si las dos cantidades se
 * pueden comparar (`barraDeRequisito`).
 */
export function RequisitosBarras({ requisitos }: { requisitos: readonly RequisitoVista[] }) {
  return (
    <ul className="tp-requisitos">
      {requisitos.map((q) => (
        <li key={q.descripcion} className="tp-requisito">
          <p className="tp-requisito-nombre">{q.descripcion}</p>
          <p className="tp-requisito-cumple" data-cumple={q.cumple ? 'si' : 'no'}>
            {q.cumple ? 'Se cumple' : 'No se cumple'}
          </p>
          {q.barra ? <Barra {...q.barra} /> : null}
          <dl className="tp-requisito-cifras">
            <div>
              <dt>Acreditado</dt>
              <dd>{q.acreditado}</dd>
            </div>
            <div>
              <dt>Exigido</dt>
              <dd>{q.exigido}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

function Barra({ valor, exigido }: { valor: number; exigido: number }) {
  const maximo = Math.max(valor, exigido);
  const porcentaje = (n: number) => `${String((n / maximo) * 100)}%`;
  return (
    <svg aria-hidden="true" focusable="false" className="tp-requisito-barra">
      <rect className="tp-requisito-fondo" x="0" y="6" width="100%" height="16" />
      <rect className="tp-requisito-valor" x="0" y="6" width={porcentaje(valor)} height="16" />
      <line
        className="tp-requisito-marca"
        x1={porcentaje(exigido)}
        x2={porcentaje(exigido)}
        y1="0"
        y2="28"
      />
    </svg>
  );
}
