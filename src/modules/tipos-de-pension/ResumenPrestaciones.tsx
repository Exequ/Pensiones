import { useId } from 'react';
import { DataTypeTags } from '../../components/DataTypeTags';
import { InternalLink } from '../../components/InternalLink';
import { formatearEuros, formatearNumero } from '../../engine/formato';
import { fechaEnTexto } from './cuantias';
import type { DatosFicha } from './datos-tipos';
import { ladoProporcional } from './escala';

/** Caja del dibujo (unidades del `viewBox`) y margen alrededor del cuadrado mayor. */
const CAJA = 100;
const MARGEN = 8;

const TITULO = 'Pensiones en vigor y pensión media de cada prestación';

/** Fecha del recuento de la primera ficha de una modalidad. */
function fechaDe(fichas: readonly DatosFicha[], modalidad: DatosFicha['config']['modalidad']) {
  const f = fichas.find((x) => x.config.modalidad === modalidad);
  return f ? fechaEnTexto(f.fechaVigor, f.config.clase !== null) : '';
}

/**
 * Una ficha por prestación para compararlas de un vistazo (fase UX9a, propuesta H4): un cuadrado de
 * área proporcional al número de pensiones, el número y la pensión media. Cada ficha enlaza con la
 * suya, más abajo. El dibujo es decorativo: las cifras van escritas y en la tabla plegada.
 */
export function ResumenPrestaciones({ fichas }: { readonly fichas: readonly DatosFicha[] }) {
  const idTitulo = useId();
  const maximo = Math.max(...fichas.map((f) => f.enVigor[0]?.numero ?? 0));

  return (
    <figure className="tipos-comparacion" aria-labelledby={idTitulo}>
      <figcaption>
        <span id={idTitulo} className="tipos-comparacion-titulo">
          {TITULO}
        </span>
        <span className="tipos-comparacion-medida">
          El área de cada cuadrado es proporcional al número de pensiones: las contributivas, a{' '}
          {fechaDe(fichas, 'contributiva')}; las no contributivas, en la nómina de{' '}
          {fechaDe(fichas, 'no-contributiva')}.
        </span>
        <DataTypeTags tipos={['observado']} />
      </figcaption>
      <ul className="tipos-tarjetas">
        {fichas.map((f) => {
          const principal = f.enVigor[0];
          if (!principal) return null;
          const lado = ladoProporcional(principal.numero, maximo, CAJA - 2 * MARGEN);
          return (
            <li key={f.config.id}>
              <InternalLink destino={`ficha-${f.config.ancla}-titulo`} className="tipos-tarjeta">
                <svg
                  className="tipos-tarjeta-dibujo"
                  viewBox={`0 0 ${String(CAJA)} ${String(CAJA)}`}
                  aria-hidden="true"
                  focusable="false"
                >
                  <rect x={MARGEN} y={CAJA - MARGEN - lado} width={lado} height={lado} />
                </svg>
                <span className="tipos-tarjeta-nombre">{f.config.titulo}</span>{' '}
                <span className="tipos-tarjeta-modalidad">
                  {f.config.modalidad === 'contributiva' ? 'Contributiva' : 'No contributiva'}
                </span>{' '}
                <span className="tipos-tarjeta-numero">
                  {formatearNumero(principal.numero, { decimales: 0 })} pensiones
                </span>{' '}
                {principal.media === null ? null : (
                  <span className="tipos-tarjeta-media">
                    <strong>{formatearEuros(principal.media, { decimales: 2 })}</strong> de media al
                    mes
                  </span>
                )}
              </InternalLink>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
