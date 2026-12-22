import type { LecturaGrafico } from '../../components/lecturaGrafico';
import * as Plot from '@observablehq/plot';
import { useMemo } from 'react';
import { Chart } from '../../components/Chart';
import type { Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import {
  buscarFila,
  DESCUENTO_POR_DEFECTO,
  ejemplo,
  type Ejemplo,
} from '../../engine/cobrado-cotizado';
import { formatearNumero } from '../../engine/formato';
import { APARTADOS } from './apartados';
import type { DatosCobrado } from './datos-cobrado';
import { anios, DESCRIPCION_PERSONA, euros, pct, pctDescuento } from './etiquetas';

type Fila = Record<string, string | number | null> & { concepto: string; importe: number };

/** Ancho del gráfico por debajo del cual las etiquetas de las barras van abreviadas. */
const ANCHO_ETIQUETA_LARGA = 520;

/**
 * Los dos ejemplos del principio: persona de base media, hombre y mujer, con la medida principal
 * (tipo imputable, mortalidad INE de su generación, sin viudedad ni complemento). Los dos importes
 * son valores actuales en la fecha de jubilación al tipo real por defecto; las dos barras de cada
 * ejemplo comparten escala con las del otro.
 */
export function Ejemplos({ d }: { readonly d: DatosCobrado }) {
  const base = {
    persona: 'B',
    viudedad: 'no',
    tipoCotizacion: 'imputable',
    mortalidad: 'ine_cohorte',
    complemento: 'sin',
  } as const;
  const hombre = ejemplo(buscarFila(d.filas, { ...base, sexo: 'hombres' }));
  const mujer = ejemplo(buscarFila(d.filas, { ...base, sexo: 'mujeres' }));
  const maximo = Math.max(hombre.cobrado, mujer.cobrado, hombre.cotizado, mujer.cotizado);
  const anioEuros = d.parametro('anio-euros');
  const tipo = pctDescuento(d.tiposDescuento[DESCUENTO_POR_DEFECTO] ?? 0);
  const f = hombre.fila;
  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.ejemplos.destino}>
      <h2 id={APARTADOS.ejemplos.destino} tabIndex={-1}>
        {APARTADOS.ejemplos.titulo}
      </h2>
      <p>
        Una persona nacida en {f.cohorte} que {DESCRIPCION_PERSONA.B}, empieza a cotizar a los{' '}
        {f.edadAlta} años y se jubila a los {f.edadJubilacion}, tras {f.aniosCotizados} años
        cotizados.
      </p>
      <div className="cc-ejemplos">
        <TarjetaEjemplo
          d={d}
          e={hombre}
          maximo={maximo}
          anioEuros={anioEuros}
          tipo={tipo}
          titulo={`Hombre, base media, nacido en ${f.cohorte}`}
          cambio={null}
        />
        <TarjetaEjemplo
          d={d}
          e={mujer}
          maximo={maximo}
          anioEuros={anioEuros}
          tipo={tipo}
          titulo="Mujer, misma carrera"
          cambio="Lo cotizado es lo mismo; cambia la esperanza de vida y, con ella, el valor actual de las pensiones."
        />
      </div>
      <p className="cc-detalle" data-testid="cc-ejemplos-nota">
        Importes en euros de {anioEuros} llevados a la fecha de jubilación con un interés real del{' '}
        {tipo}.
      </p>
    </section>
  );
}

function TarjetaEjemplo({
  d,
  e,
  maximo,
  anioEuros,
  tipo,
  titulo,
  cambio,
}: {
  readonly d: DatosCobrado;
  readonly e: Ejemplo;
  readonly maximo: number;
  readonly anioEuros: number;
  readonly tipo: string;
  readonly titulo: string;
  readonly cambio: string | null;
}) {
  const cotizadoLargo = `Valor actual de lo cotizado, a la jubilación (${tipo} real)`;
  const cobradoLargo = `Valor actual de las pensiones esperadas (${tipo} real)`;
  const filas: Fila[] = [
    { concepto: cotizadoLargo, importe: e.cotizado },
    { concepto: cobradoLargo, importe: e.cobrado },
  ];
  const columnas: readonly Columna<Fila>[] = [
    { clave: 'concepto', titulo: 'Concepto' },
    {
      clave: 'importe',
      titulo: `Euros de la fecha de jubilación, ${tipo} real`,
      tipo: 'euros',
      decimales: 0,
    },
  ];
  const opciones = useMemo(() => {
    // Cada barra tiene encima su propia banda para la etiqueta: el texto no puede tocar la barra
    // ni salirse del lienzo, sea cual sea el alto del gráfico.
    const bandas = ['etiqueta-cotizado', 'barra-cotizado', 'etiqueta-cobrado', 'barra-cobrado'];
    const barras = [
      { banda: 'barra-cotizado', valor: e.cotizado, relleno: token('cotizaciones') },
      { banda: 'barra-cobrado', valor: e.cobrado, relleno: token('pensiones') },
    ];
    const etiquetas = [
      { banda: 'etiqueta-cotizado', corta: 'Cotizado', larga: cotizadoLargo, valor: e.cotizado },
      {
        banda: 'etiqueta-cobrado',
        corta: 'Pensiones esperadas',
        larga: cobradoLargo,
        valor: e.cobrado,
      },
    ];
    return ({ ancho }: { ancho: number }): Plot.PlotOptions => {
      const larga = ancho >= ANCHO_ETIQUETA_LARGA;
      return {
        marginLeft: 2,
        marginRight: 2,
        marginTop: 4,
        marginBottom: 4,
        x: { label: null, domain: [0, maximo * 1.02], axis: null },
        y: { label: null, domain: bandas, axis: null, padding: 0.12 },
        color: { type: 'identity' },
        marks: [
          Plot.barX(barras, { y: 'banda', x: 'valor', fill: 'relleno' }),
          Plot.ruleX([0], { stroke: token('tinta') }),
          Plot.text(etiquetas, {
            y: 'banda',
            x: 0,
            text: (x: { corta: string; larga: string; valor: number }) =>
              `${larga ? x.larga : x.corta}: ${euros(x.valor)}`,
            textAnchor: 'start',
            lineAnchor: 'middle',
            fill: token('tinta'),
          }),
        ],
      };
    };
  }, [e.cotizado, e.cobrado, maximo, cotizadoLargo, cobradoLargo]);

  const lectura = useMemo<LecturaGrafico>(
    () => ({
      eje: 'y',
      unidad: `Euros en valor actual, al ${tipo} real`,
      posiciones: [
        {
          rotulo: 'Pensiones esperadas',
          desde: 'barra-cobrado',
          valores: [
            { etiqueta: 'Valor actual', texto: euros(e.cobrado), color: token('pensiones') },
          ],
        },
        {
          rotulo: 'Cotizado',
          desde: 'barra-cotizado',
          valores: [
            { etiqueta: 'Valor actual', texto: euros(e.cotizado), color: token('cotizaciones') },
          ],
        },
      ],
    }),
    [e.cobrado, e.cotizado, tipo],
  );

  return (
    <div className="cc-ejemplo">
      <Chart
        titulo={titulo}
        titular={`Se esperan cobrar ${euros(e.cobrado)} por ${euros(e.cotizado)} cotizados, en valor actual y euros constantes de ${String(anioEuros)}`}
        tipos={['proyeccion']}
        lectura={lectura}
        descripcion={`Valores actuales en la fecha de jubilación con un interés real del ${tipo}; las pensiones, ponderadas por la probabilidad de seguir con vida cada año`}
        alto={210}
        opciones={opciones}
        tabla={{ titulo, columnas, filas }}
        fuentes={d.datoM7}
      />
      <p className="cc-ejemplo-frase">
        Por cada euro cotizado para la jubilación se esperan cobrar{' '}
        <strong>{formatearNumero(e.porEuro, { decimales: 2 })} euros</strong> en valor actual.
        Rentabilidad implícita real: <strong>{pct(e.tir)}</strong> al año.
      </p>
      <p className="cc-ejemplo-cambio">
        Esperanza de vida a los {e.fila.edadJubilacion}: {anios(e.fila.esperanzaVida)} años.
        {cambio === null ? null : ` ${cambio}`}
      </p>
    </div>
  );
}
