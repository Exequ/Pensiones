import * as Plot from '@observablehq/plot';
import { useMemo } from 'react';
import { Chart } from '../../components/Chart';
import type { Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import { buscarFila, ejemplo, type Ejemplo } from '../../engine/cobrado-cotizado';
import { formatearNumero } from '../../engine/formato';
import { APARTADOS } from './apartados';
import type { DatosCobrado } from './datos-cobrado';
import { anios, DESCRIPCION_PERSONA, euros, pct } from './etiquetas';

type Fila = Record<string, string | number | null> & { concepto: string; importe: number };

const COLUMNAS: readonly Columna<Fila>[] = [
  { clave: 'concepto', titulo: 'Concepto' },
  { clave: 'importe', titulo: 'Euros constantes, sin descontar', tipo: 'euros', decimales: 0 },
];

const COTIZADO = 'Cotizado para la jubilación';
const COBRADO = 'Pensión que se espera cobrar';

/**
 * Los dos ejemplos del principio: persona de base media, hombre y mujer, con la medida principal
 * (tipo imputable, mortalidad INE de su generación, sin viudedad ni complemento). Las dos barras de
 * cada uno comparten escala, para que se vea qué cambia de uno a otro.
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
  const f = hombre.fila;
  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.ejemplos.destino}>
      <h2 id={APARTADOS.ejemplos.destino} tabIndex={-1}>
        {APARTADOS.ejemplos.titulo}
      </h2>
      <p>
        Una persona nacida en {f.cohorte} que {DESCRIPCION_PERSONA.B}, empieza a cotizar a los{' '}
        {f.edadAlta} años y se jubila a los {f.edadJubilacion}, tras {f.aniosCotizados} años
        cotizados. Euros constantes de {anioEuros}.
      </p>
      <div className="cc-ejemplos">
        <TarjetaEjemplo
          d={d}
          e={hombre}
          maximo={maximo}
          titulo={`Hombre, base media, nacido en ${f.cohorte}`}
          cambio={null}
        />
        <TarjetaEjemplo
          d={d}
          e={mujer}
          maximo={maximo}
          titulo="Mujer, misma carrera"
          cambio={`Lo que cambia es la esperanza de vida al jubilarse: ${anios(mujer.fila.esperanzaVida)} años, frente a ${anios(hombre.fila.esperanzaVida)} del hombre. Lo cotizado es el mismo.`}
        />
      </div>
    </section>
  );
}

function TarjetaEjemplo({
  d,
  e,
  maximo,
  titulo,
  cambio,
}: {
  readonly d: DatosCobrado;
  readonly e: Ejemplo;
  readonly maximo: number;
  readonly titulo: string;
  readonly cambio: string | null;
}) {
  const filas: Fila[] = [
    { concepto: COTIZADO, importe: e.cotizado },
    { concepto: COBRADO, importe: e.cobrado },
  ];
  const opciones = useMemo(() => {
    const datos = [
      { concepto: COTIZADO, valor: e.cotizado, relleno: token('cat-2') },
      { concepto: COBRADO, valor: e.cobrado, relleno: token('cat-1') },
    ].map((x) => ({ ...x, texto: euros(x.valor) }));
    return (): Plot.PlotOptions => ({
      marginLeft: 8,
      marginRight: 8,
      marginTop: 8,
      marginBottom: 8,
      x: {
        label: null,
        domain: [0, maximo * 1.02],
        axis: null,
      },
      y: { label: null, domain: datos.map((x) => x.concepto), axis: null, padding: 0.45 },
      color: { type: 'identity' },
      marks: [
        Plot.ruleX([0], { stroke: token('tinta') }),
        Plot.barX(datos, { y: 'concepto', x: 'valor', fill: 'relleno' }),
        Plot.text(datos, {
          y: 'concepto',
          x: 0,
          dy: -22,
          lineAnchor: 'bottom',
          text: (x: { concepto: string; texto: string }) => `${x.concepto}: ${x.texto}`,
          textAnchor: 'start',
          fill: token('tinta'),
        }),
      ],
    });
  }, [e.cotizado, e.cobrado, maximo]);

  return (
    <div className="cc-ejemplo">
      <Chart
        titulo={titulo}
        descripcion="Euros constantes, sin descontar; lo cobrado, ponderado por la probabilidad de seguir con vida cada año"
        alto={170}
        opciones={opciones}
        tabla={{ titulo, columnas: COLUMNAS, filas }}
        fuentes={d.datoM7}
      />
      <p className="cc-ejemplo-frase">
        Por cada euro cotizado para la jubilación se esperan cobrar{' '}
        <strong>{formatearNumero(e.porEuro, { decimales: 2 })} euros</strong>, sin descontar.
        Rentabilidad implícita real: <strong>{pct(e.tir)}</strong> al año.
      </p>
      {cambio === null ? null : <p className="cc-ejemplo-cambio">{cambio}</p>}
    </div>
  );
}
