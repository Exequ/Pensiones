import type { Scale } from '@observablehq/plot';
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  posicionMasCercana,
  textoDePosicion,
  tramosEnPixeles,
  type LecturaGrafico,
} from './lecturaGrafico';

interface ChartReaderProps {
  readonly titulo: string;
  readonly lectura: LecturaGrafico;
  readonly escalaX: Scale | undefined;
  readonly escalaY: Scale | undefined;
  readonly ancho: number;
  readonly alto: number;
}

/** Distancia (px) entre la regla de lectura y el recuadro con los valores. */
const SEPARACION = 12;

/**
 * Lectura punto a punto sobre el gráfico: al señalar con el ratón o el dedo, o al recorrerlo con las
 * flechas, aparece el valor de esa posición. El control es un deslizador nativo que ocupa el gráfico
 * (sin pintarse): el lector de pantalla lo anuncia con el año y sus valores. Esc quita el recuadro.
 */
export function ChartReader({ titulo, lectura, escalaX, escalaY, ancho, alto }: ChartReaderProps) {
  const [elegida, setElegida] = useState<number | null>(null);
  const vertical = lectura.eje === 'y';
  const { posiciones, unidad } = lectura;
  const tramos = useMemo(
    () => tramosEnPixeles(vertical ? escalaY : escalaX, posiciones),
    [vertical, escalaX, escalaY, posiciones],
  );
  if (posiciones.length === 0) return null;
  const ultima = posiciones.length - 1;
  const indice = elegida === null ? null : Math.min(elegida, ultima);

  function alSenalar(evento: PointerEvent<HTMLDivElement>) {
    const caja = evento.currentTarget.getBoundingClientRect();
    if (caja.width === 0) return;
    const px = vertical
      ? ((evento.clientY - caja.top) * alto) / caja.height
      : ((evento.clientX - caja.left) * ancho) / caja.width;
    setElegida(posicionMasCercana(tramos, px));
  }
  function alSalir(evento: PointerEvent<HTMLDivElement>) {
    // Con el dedo, el valor se queda a la vista hasta tocar en otro sitio.
    if (evento.pointerType === 'mouse') setElegida(null);
  }
  function alPulsar(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'Escape') setElegida(null);
  }

  const leida = posiciones[indice ?? ultima];
  return (
    <div
      className="grafico-lectura"
      onPointerMove={alSenalar}
      onPointerDown={alSenalar}
      onPointerLeave={alSalir}
    >
      <input
        type="range"
        className="grafico-recorrido"
        min={0}
        max={ultima}
        step={1}
        value={indice ?? ultima}
        aria-label={`Recorrer los datos: ${titulo}`}
        aria-valuetext={leida === undefined ? '' : textoDePosicion(leida, unidad)}
        onChange={(e) => {
          setElegida(Number(e.currentTarget.value));
        }}
        onFocus={() => {
          setElegida((i) => i ?? ultima);
        }}
        onBlur={() => {
          setElegida(null);
        }}
        onKeyDown={alPulsar}
      />
      {indice === null ? null : (
        <Marca
          lectura={lectura}
          indice={indice}
          centro={((tramos[indice]?.desde ?? 0) + (tramos[indice]?.hasta ?? 0)) / 2}
          tramo={tramos[indice] ?? { desde: 0, hasta: 0 }}
          escalaCruzada={vertical ? escalaX : escalaY}
          ancho={ancho}
          alto={alto}
        />
      )}
    </div>
  );
}

function Marca({
  lectura,
  indice,
  centro,
  tramo,
  escalaCruzada,
  ancho,
  alto,
}: {
  readonly lectura: LecturaGrafico;
  readonly indice: number;
  readonly centro: number;
  readonly tramo: { readonly desde: number; readonly hasta: number };
  readonly escalaCruzada: Scale | undefined;
  readonly ancho: number;
  readonly alto: number;
}) {
  const posicion = lectura.posiciones[indice];
  if (posicion === undefined) return null;
  const vertical = lectura.eje === 'y';
  const rango = [...(escalaCruzada?.range ?? [0, vertical ? ancho : alto])].map(Number);
  const [inicio, fin] = [Math.min(...rango), Math.max(...rango)];
  const banda = tramo.hasta - tramo.desde > 1;
  const anchoAviso = Math.min(250, Math.round(ancho * 0.62));
  const aLaIzquierda = !vertical && centro > ancho / 2;
  const x = vertical
    ? ancho - anchoAviso
    : Math.min(
        Math.max(
          0,
          aLaIzquierda ? tramo.desde - SEPARACION - anchoAviso : tramo.hasta + SEPARACION,
        ),
        ancho - anchoAviso,
      );
  const y = vertical ? (centro > alto / 2 ? 0 : alto / 2) : inicio;
  return (
    <svg
      className="grafico-marca"
      width={ancho}
      height={alto}
      viewBox={`0 0 ${String(ancho)} ${String(alto)}`}
      aria-hidden="true"
    >
      {banda ? (
        <rect
          className="grafico-marca-banda"
          x={vertical ? inicio : tramo.desde}
          y={vertical ? tramo.desde : inicio}
          width={vertical ? fin - inicio : tramo.hasta - tramo.desde}
          height={vertical ? tramo.hasta - tramo.desde : fin - inicio}
        />
      ) : (
        <line
          className="grafico-marca-regla"
          x1={vertical ? inicio : centro}
          x2={vertical ? fin : centro}
          y1={vertical ? centro : inicio}
          y2={vertical ? centro : fin}
        />
      )}
      {posicion.valores.map((v) => {
        if (v.valor === undefined || escalaCruzada === undefined) return null;
        const cruzado = Number(escalaCruzada.apply(v.valor));
        return (
          <circle
            key={v.etiqueta}
            className="grafico-marca-punto"
            cx={vertical ? cruzado : centro}
            cy={vertical ? centro : cruzado}
            r={5}
            stroke={v.color}
          />
        );
      })}
      <foreignObject x={x} y={y} width={anchoAviso} height={Math.max(1, alto - y)}>
        <div className="grafico-aviso">
          <p className="grafico-aviso-titulo">{posicion.rotulo}</p>
          <ul>
            {posicion.valores.map((v) => (
              <li key={v.etiqueta}>
                <svg className="grafico-aviso-muestra" viewBox="0 0 10 10">
                  <rect width="10" height="10" fill={v.color} />
                </svg>
                <span>{v.etiqueta}</span> <strong>{v.texto}</strong>
              </li>
            ))}
          </ul>
          <p className="grafico-aviso-unidad">{lectura.unidad}</p>
        </div>
      </foreignObject>
    </svg>
  );
}
