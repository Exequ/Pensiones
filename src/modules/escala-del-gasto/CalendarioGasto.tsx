import { useEffect, useId, useRef, useState } from 'react';
import { DataTypeTags } from '../../components/DataTypeTags';
import { descomponerMinutos, diasDelAnio, MINUTOS_POR_DIA } from '../../engine/escala-gasto';
import { calendarios, type Calendario } from './calendario';
import { tiempoEnFrase } from './formato-tiempo';

export interface DivisionEnCalendario {
  readonly codigo: string;
  readonly nombre: string;
  /** Tiempo equivalente en minutos, el mismo de la tabla. */
  readonly minutos: number;
  readonly nota: string | null;
}

/** Ancho que se supone hasta medir el real. */
const ANCHO_INICIAL = 340;
/** Columna del nombre del mes y columnas de días. */
const ANCHO_MES = 32;
const COLUMNAS_DIA = 31;
const HUECO = 2;
/** Alto mínimo de fila: el nombre del mes no se solapa con el de la fila siguiente. */
const ALTO_MINIMO_FILA = 13;

const formatoMes = new Intl.DateTimeFormat('es-ES', { month: 'short', timeZone: 'UTC' });
const MESES = Array.from({ length: 12 }, (_, mes) => formatoMes.format(Date.UTC(2000, mes, 1)));

function useAncho(ref: React.RefObject<HTMLElement | null>): number {
  const [ancho, setAncho] = useState(ANCHO_INICIAL);
  useEffect(() => {
    const nodo = ref.current;
    if (!nodo) return;
    const medir = () => {
      const medido = Math.floor(nodo.getBoundingClientRect().width);
      if (medido > 0) setAncho(medido);
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => {
      observador.disconnect();
    };
  }, [ref]);
  return ancho;
}

const redondear = (v: number): number => Math.round(v * 100) / 100;

/**
 * El dibujo de un año: doce filas de meses y un cuadro por día. Lo relleno y lo vacío se distinguen
 * por la forma (macizo o solo contorno), no solo por el color. Es decorativo para el lector de
 * pantalla: el tiempo va escrito encima y en la tabla.
 */
function Cuadros({ calendario }: { readonly calendario: Calendario }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const ancho = useAncho(contenedor);
  const paso = redondear((ancho - ANCHO_MES) / COLUMNAS_DIA);
  const lado = redondear(paso - HUECO);
  const fila = Math.max(paso, ALTO_MINIMO_FILA);
  const alto = redondear(fila * MESES.length);
  return (
    <div className="escala-cal-lienzo" ref={contenedor}>
      <svg
        viewBox={`0 0 ${String(ancho)} ${String(alto)}`}
        width={ancho}
        height={alto}
        aria-hidden="true"
        focusable="false"
      >
        {calendario.meses.map((dias, mes) => {
          const y = redondear(mes * fila + (fila - lado) / 2);
          return (
            <g key={mes}>
              <text
                className="escala-cal-mes"
                x={0}
                y={redondear(mes * fila + fila / 2)}
                dominantBaseline="central"
              >
                {MESES[mes]}
              </text>
              {dias.map((parte, dia) => {
                const x = redondear(ANCHO_MES + dia * paso);
                return (
                  <g key={dia}>
                    {parte < 1 ? (
                      <rect
                        className="escala-cal-vacio"
                        x={x + 0.5}
                        y={y + 0.5}
                        width={lado - 1}
                        height={lado - 1}
                      />
                    ) : null}
                    {parte > 0 ? (
                      <rect
                        className="escala-cal-lleno"
                        x={x}
                        y={y}
                        width={redondear(lado * parte)}
                        height={lado}
                      />
                    ) : null}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Muestra de la leyenda: el cuadro relleno y el vacío, tal como se dibujan. */
function Muestra({ lleno }: { readonly lleno: boolean }) {
  return (
    <svg className="escala-cal-muestra" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <rect
        className={lleno ? 'escala-cal-lleno' : 'escala-cal-vacio'}
        x="1"
        y="1"
        width="10"
        height="10"
      />
    </svg>
  );
}

interface CalendarioGastoProps {
  readonly anio: number;
  readonly divisiones: readonly DivisionEnCalendario[];
}

/** Un calendario por división: cada cuadro, un día; los rellenos, su tiempo de gasto en pensiones. */
export function CalendarioGasto({ anio, divisiones }: CalendarioGastoProps) {
  const id = useId();
  const una = divisiones.length === 1;
  const minutosDelAnio = diasDelAnio(anio) * MINUTOS_POR_DIA;
  return (
    <figure className="escala-calendario" aria-labelledby={`${id}-titulo`}>
      <figcaption className="escala-cal-cabecera">
        <DataTypeTags tipos={['calculo']} />
        <span id={`${id}-titulo`} className="escala-cal-titulo">
          Calendario del gasto en tiempo de pensiones, {anio}
        </span>
        <span className="escala-cal-leyenda">
          Cada cuadro es un día del año.{' '}
          <span className="escala-cal-clave">
            <Muestra lleno />
            Relleno: día de gasto en pensiones.
          </span>{' '}
          <span className="escala-cal-clave">
            <Muestra lleno={false} />
            Vacío: resto del año.
          </span>
        </span>
      </figcaption>
      <ul className={una ? 'escala-cal-lista escala-cal-lista--una' : 'escala-cal-lista'}>
        {divisiones.map((d) => (
          <li key={d.codigo}>
            <p className="escala-cal-nombre">{d.nombre}</p>
            <p className="escala-cal-tiempo">{tiempoEnFrase(descomponerMinutos(d.minutos))}</p>
            {d.nota === null ? null : <p className="escala-cal-aviso">{d.nota}</p>}
            {calendarios(d.minutos, anio).map((calendario, i) => (
              <div key={i}>
                {i === 0 ? null : (
                  <p className="escala-cal-exceso">
                    Lo que pasa de un año:{' '}
                    {tiempoEnFrase(descomponerMinutos(d.minutos - i * minutosDelAnio))}.
                  </p>
                )}
                <Cuadros calendario={calendario} />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </figure>
  );
}
