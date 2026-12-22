import { useId } from 'react';
import { colorTrazo } from './coloresConcepto';
import { token } from './estiloGrafico';
import { formatearNumero } from '../engine/formato';
import './PeopleRatio.css';

export interface GrupoPersonas {
  /** Año o caso de la relación. */
  readonly rotulo: string;
  /** Afiliados por cada pensionista: la cifra que ya usa la página. */
  readonly valor: number;
}

interface PeopleRatioProps {
  readonly grupos: readonly GrupoPersonas[];
  /** Qué cuenta el numerador, en plural («afiliados»). */
  readonly numerador: string;
  /** Qué cuenta el denominador, en singular («pensionista»). */
  readonly denominador: string;
}

const ANCHO = 30;
const ALTO = 60;

/** Figura del símbolo de la web: cabeza y cuerpo, sin rasgos. */
function Figura({ x, color, parte }: { x: number; color: string; parte?: string | undefined }) {
  return (
    <g
      transform={`translate(${String(x)} 0)`}
      fill={color}
      {...(parte === undefined ? {} : { clipPath: `url(#${parte})` })}
    >
      <circle cx="13" cy="10" r="9" />
      <path d="M1 60V35a12 12 0 0 1 24 0v25z" />
    </g>
  );
}

/**
 * Relación entre afiliados y pensionistas dibujada con personas (fase UX5, propuesta E3): tantas
 * figuras como afiliados por cada pensionista, con la última recortada en la fracción que toca. El
 * dibujo es decorativo; la cifra va escrita debajo.
 */
export function PeopleRatio({ grupos, numerador, denominador }: PeopleRatioProps) {
  const id = useId();
  return (
    <ul className="relacion-personas">
      {grupos.map((g, i) => {
        const enteras = Math.floor(g.valor);
        const fraccion = g.valor - enteras;
        const total = Math.ceil(g.valor);
        const parte = `${id}-parte-${String(i)}`;
        const ancho = (total + 1) * ANCHO + ANCHO;
        return (
          <li key={g.rotulo}>
            <p className="relacion-personas-rotulo">{g.rotulo}</p>
            <svg
              viewBox={`0 0 ${String(ancho)} ${String(ALTO)}`}
              width={ancho}
              height={ALTO}
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <clipPath id={parte}>
                  <rect x="0" y="0" width={26 * fraccion} height={ALTO} />
                </clipPath>
              </defs>
              {Array.from({ length: total }, (_, j) => (
                <g key={j}>
                  {j < enteras ? null : <Figura x={j * ANCHO} color={token('resto')} />}
                  <Figura
                    x={j * ANCHO}
                    color={colorTrazo('cotizaciones')}
                    parte={j < enteras ? undefined : parte}
                  />
                </g>
              ))}
              <path
                className="relacion-personas-separador"
                d={`M${String(total * ANCHO + 12)} 4V56`}
              />
              <Figura x={(total + 1) * ANCHO} color={colorTrazo('pensiones')} />
            </svg>
            <p className="relacion-personas-cifra">
              <strong>{formatearNumero(g.valor, { decimales: 2 })}</strong> {numerador} por{' '}
              {denominador}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
