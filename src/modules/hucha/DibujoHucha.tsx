import { useEffect, useId, useRef, useState } from 'react';
import { Collapsible } from '../../components/Collapsible';
import { DataTable } from '../../components/DataTable';
import { DataTypeTags } from '../../components/DataTypeTags';
import { SourceLine } from '../../components/SourceLine';
import { nivelesRespectoAlMaximo } from '../../engine/fondo-reserva';
import { formatearPorcentaje } from '../../engine/formato';
import type { Dato } from '../../engine/esquema-datos';
import type { PuntoAnual } from '../../engine/series-historicas';
import { entero } from '../historico/formatos';

/* Geometría del dibujo (unidades del SVG). La escala va del suelo del cuerpo (vacío) a la base de la
   tapa (el máximo); el cuerpo es recto, así que el área llena es proporcional al nivel. */
const CUERPO_X = 24;
const CUERPO_ANCHO = 144;
const TOPE = 60;
const SUELO = 220;
const ALTO = SUELO - TOPE;
const REGLA_X = 184;
const ANCHO_DIBUJO = 240;
const ALTO_DIBUJO = 236;
/** Altura de las curvas de la tapa y media distancia entre sus puntos de control. */
const TAPA_ARRANQUE = 34;
const TAPA_CIMA = 22;
const TAPA_CONTROL = 40;
/** Medio ancho de las marcas de los extremos de la regla. */
const TOPE_REGLA = 6;

const MOVIMIENTO_REDUCIDO = '(prefers-reduced-motion: reduce)';
const DURACION_MS = 400;

const porcentaje = (fraccion: number): string => formatearPorcentaje(fraccion, { decimales: 0 });

/** Órdenes y números de un trazado o de un atributo de SVG, separados por espacios. */
const svg = (...partes: readonly (string | number)[]): string => partes.join(' ');

/** Desplazamiento hacia abajo del bloque lleno (que mide el cuerpo entero) para un nivel dado. */
const desplazamiento = (fraccion: number): number => Math.round((1 - fraccion) * ALTO * 100) / 100;

/**
 * El cuerpo lleno de la hucha. Al cambiar de año sube o baja con la API de animaciones web (la web
 * no usa transiciones de CSS), salvo que se haya pedido movimiento reducido.
 */
function Nivel({ fraccion }: { readonly fraccion: number }) {
  const idRecorte = useId();
  const bloque = useRef<SVGRectElement>(null);
  const anterior = useRef(fraccion);

  useEffect(() => {
    const desde = anterior.current;
    anterior.current = fraccion;
    const nodo = bloque.current;
    if (desde === fraccion || nodo === null || typeof nodo.animate !== 'function') return;
    if (window.matchMedia(MOVIMIENTO_REDUCIDO).matches) return;
    nodo.animate(
      [
        { transform: `translateY(${String(desplazamiento(desde))}px)` },
        { transform: `translateY(${String(desplazamiento(fraccion))}px)` },
      ],
      { duration: DURACION_MS, easing: 'ease-out' },
    );
  }, [fraccion]);

  return (
    <>
      <clipPath id={idRecorte}>
        <rect x={CUERPO_X} y={TOPE} width={CUERPO_ANCHO} height={ALTO} />
      </clipPath>
      <g clipPath={`url(#${idRecorte})`}>
        <rect
          ref={bloque}
          className="hucha-dibujo-lleno"
          x={CUERPO_X}
          y={TOPE}
          width={CUERPO_ANCHO}
          height={ALTO}
          transform={`translate(${svg(0, desplazamiento(fraccion))})`}
        />
      </g>
    </>
  );
}

/** El dibujo: cuerpo, tapa con su ranura, patas y una regla con el nivel marcado. */
function Hucha({ fraccion }: { readonly fraccion: number }) {
  const derecha = CUERPO_X + CUERPO_ANCHO;
  const centro = CUERPO_X + CUERPO_ANCHO / 2;
  const marca = SUELO - fraccion * ALTO;
  return (
    <svg
      className="hucha-dibujo-svg"
      viewBox={svg(0, 0, ANCHO_DIBUJO, ALTO_DIBUJO)}
      aria-hidden="true"
      focusable="false"
    >
      <rect
        className="hucha-dibujo-vacio"
        x={CUERPO_X}
        y={TOPE}
        width={CUERPO_ANCHO}
        height={ALTO}
      />
      <Nivel fraccion={fraccion} />
      <path
        className="hucha-dibujo-tapa"
        d={svg(
          'M',
          CUERPO_X,
          TOPE,
          'C',
          CUERPO_X,
          TAPA_ARRANQUE,
          centro - TAPA_CONTROL,
          TAPA_CIMA,
          centro,
          TAPA_CIMA,
          'S',
          derecha,
          TAPA_ARRANQUE,
          derecha,
          TOPE,
          'Z',
        )}
      />
      <rect className="hucha-dibujo-ranura" x={centro - 26} y={38} width={52} height={7} />
      <path
        className="hucha-dibujo-contorno"
        d={svg('M', CUERPO_X, TOPE, 'V', SUELO, 'H', derecha, 'V', TOPE)}
      />
      <rect className="hucha-dibujo-pata" x={CUERPO_X + 14} y={SUELO} width={20} height={9} />
      <rect className="hucha-dibujo-pata" x={derecha - 34} y={SUELO} width={20} height={9} />
      <line className="hucha-dibujo-maximo" x1={CUERPO_X} y1={TOPE} x2={derecha} y2={TOPE} />
      <path
        className="hucha-dibujo-regla"
        d={svg(
          'M',
          REGLA_X - TOPE_REGLA,
          TOPE,
          'h',
          TOPE_REGLA * 2,
          'M',
          REGLA_X,
          TOPE,
          'V',
          SUELO,
          'M',
          REGLA_X - TOPE_REGLA,
          SUELO,
          'h',
          TOPE_REGLA * 2,
        )}
      />
      <line
        className="hucha-dibujo-marca"
        x1={REGLA_X - 9}
        y1={marca}
        x2={REGLA_X + 9}
        y2={marca}
      />
      <text className="hucha-dibujo-escala" x={REGLA_X + 14} y={TOPE} dominantBaseline="central">
        {porcentaje(1)}
      </text>
      <text className="hucha-dibujo-escala" x={REGLA_X + 14} y={SUELO} dominantBaseline="central">
        {porcentaje(0)}
      </text>
    </svg>
  );
}

interface DibujoHuchaProps {
  /** Valor del Fondo al cierre de cada año, en millones de euros corrientes. */
  readonly valor: readonly PuntoAnual[];
  readonly fuente: Dato;
}

/**
 * La «hucha» dibujada (fase UX9e, propuesta H10): el nivel es el valor del Fondo de cada año respecto
 * a su máximo. Se elige el año con el deslizador; al cargar, el último. El dibujo es decorativo para
 * el lector de pantalla: todo lo que dice va escrito al lado y en la tabla.
 */
export function DibujoHucha({ valor, fuente }: DibujoHuchaProps) {
  const id = useId();
  const { maximo, niveles } = nivelesRespectoAlMaximo(valor);
  const [indice, setIndice] = useState(niveles.length - 1);
  const actual = niveles[Math.min(indice, niveles.length - 1)];
  const primero = niveles[0];
  const ultimo = niveles.at(-1);
  if (actual === undefined || primero === undefined || ultimo === undefined) return null;

  const titulo = 'El Fondo de cada año respecto a su máximo';

  return (
    <figure className="hucha-dibujo" aria-labelledby={`${id}-titulo`}>
      <figcaption className="hucha-dibujo-cabecera">
        <DataTypeTags tipos={['observado', 'calculo']} />
        <span id={`${id}-titulo`} className="hucha-dibujo-titulo">
          {titulo}
        </span>
      </figcaption>

      <div className="hucha-dibujo-cuerpo">
        <Hucha fraccion={actual.fraccion} />
        <div className="hucha-dibujo-lectura">
          <p>
            <span className="hucha-dibujo-cifra">{porcentaje(actual.fraccion)}</span>{' '}
            <span className="hucha-dibujo-de">de su máximo al cierre de {actual.anio}</span>
          </p>
          <p>
            Valor al cierre de {actual.anio}:{' '}
            <strong>{entero(actual.valor)} millones de euros corrientes</strong>.
          </p>
          <p>
            Máximo, al cierre de {maximo.anio}: {entero(maximo.valor)} millones de euros corrientes.
          </p>
          <p className="hucha-dibujo-nota">
            La altura de lo lleno es el valor del Fondo, a precio de adquisición, respecto a ese
            máximo.
          </p>
        </div>
      </div>

      <div className="hucha-dibujo-anio">
        <label htmlFor={`${id}-anio`}>
          Año del dibujo: <output htmlFor={`${id}-anio`}>{actual.anio}</output>
        </label>
        <input
          id={`${id}-anio`}
          type="range"
          min={0}
          max={niveles.length - 1}
          step={1}
          value={indice}
          aria-valuetext={`${String(actual.anio)}: ${porcentaje(actual.fraccion)} del máximo`}
          onChange={(e) => {
            setIndice(Number(e.target.value));
          }}
        />
        <p className="hucha-dibujo-extremos" aria-hidden="true">
          <span>{primero.anio}</span>
          <span>{ultimo.anio}</span>
        </p>
      </div>

      <Collapsible titulo="El nivel de cada año, en una tabla" tipo="tabla">
        <DataTable
          titulo={titulo}
          ocultarTitulo
          columnas={[
            { clave: 'anio', titulo: 'Año' },
            {
              clave: 'valor',
              titulo: 'Valor al cierre (millones de euros corrientes)',
              tipo: 'numero',
              decimales: 0,
            },
            { clave: 'nivel', titulo: 'Parte del máximo', tipo: 'porcentaje', decimales: 0 },
          ]}
          filas={niveles.map((n) => ({
            anio: String(n.anio),
            valor: n.valor,
            nivel: n.fraccion,
          }))}
        />
      </Collapsible>
      <SourceLine datos={fuente} titulo={titulo} />
    </figure>
  );
}
