import { formatearDuracion } from '../../engine/formato';
import type { LineaDeVida as Linea } from './linea-de-vida';
import { MESES } from './textos';
import { TEXTOS_FRASE } from './textos-frase';

const mesAnio = ({ mes, anio }: { readonly mes: number; readonly anio: number }): string =>
  `${MESES[mes - 1] ?? ''} de ${String(anio)}`;

const minuscula = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);

/** Alineación de los rótulos del inicio, para que no se salgan por ningún lado de la línea. */
const anclaDe = (posicion: number): 'start' | 'middle' | 'end' =>
  posicion < 35 ? 'start' : posicion <= 65 ? 'middle' : 'end';

/**
 * Línea de vida (fase UX6): de nacer a jubilarse, con los meses cotizados en el color de las cotizaciones.
 * Las posiciones van en porcentaje, sin estilos en línea; el lector de pantalla lee la frase oculta.
 */
export function LineaDeVida({ linea, esIncapacidad }: { linea: Linea; esIncapacidad: boolean }) {
  const final = esIncapacidad ? TEXTOS_FRASE.hechoCausante : TEXTOS_FRASE.jubilacion;
  const duracion = formatearDuracion(linea.mesesCotizados);
  const x = `${String(linea.posicionInicio)}%`;
  const ancla = anclaDe(linea.posicionInicio);
  return (
    <section className="tp-linea-vida" aria-labelledby="tp-linea-vida-titulo">
      <h3 id="tp-linea-vida-titulo">{TEXTOS_FRASE.lineaTitulo}</h3>
      <p className="visualmente-oculto">
        {TEXTOS_FRASE.nacimiento} en {mesAnio(linea.nacimiento)}, {minuscula(TEXTOS_FRASE.inicio)}{' '}
        en {mesAnio(linea.inicio)}, cotizas {duracion} y{' '}
        {esIncapacidad ? 'el hecho causante es' : minuscula(TEXTOS_FRASE.jubilacion)} en{' '}
        {mesAnio(linea.fin)}.
      </p>
      <svg aria-hidden="true" focusable="false" className="tp-linea-vida-dibujo">
        <text className="tp-vida-anio" x="0" y="18">
          {linea.nacimiento.anio}
        </text>
        <text x="0" y="38">
          {TEXTOS_FRASE.nacimiento}
        </text>
        <text className="tp-vida-anio" x="100%" y="18" textAnchor="end">
          {linea.fin.anio}
        </text>
        <text x="100%" y="38" textAnchor="end">
          {final}
        </text>
        <rect className="tp-vida-fondo" x="0" y="48" width="100%" height="20" />
        {linea.segmentos.map((s) => (
          <rect
            key={s.desde}
            className="tp-vida-cotizado"
            x={`${String(s.desde)}%`}
            y="48"
            width={`${String(s.ancho)}%`}
            height="20"
          />
        ))}
        <text className="tp-vida-anio" x={x} y="90" textAnchor={ancla}>
          {linea.inicio.anio}
        </text>
        <text x={x} y="110" textAnchor={ancla}>
          {TEXTOS_FRASE.inicio}
        </text>
        <text className="tp-vida-duracion" x={x} y="132" textAnchor={ancla}>
          Cotizas {duracion}
        </text>
      </svg>
    </section>
  );
}
