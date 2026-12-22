import type { LecturaGrafico } from '../../components/lecturaGrafico';
import * as Plot from '@observablehq/plot';
import { useMemo } from 'react';
import { Chart } from '../../components/Chart';
import type { Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import { SegmentedPills } from '../../components/SegmentedPills';
import {
  buscarFila,
  INDICES_DESCUENTO,
  MORTALIDADES,
  PERSONAS,
  SEXOS,
  TIPOS_COTIZACION,
  VIUDEDADES,
  type FilaM7,
} from '../../engine/cobrado-cotizado';
import { formatearPorcentaje } from '../../engine/formato';
import { APARTADOS } from './apartados';
import { varianteViudedad, type DatosCobrado } from './datos-cobrado';
import type { EstadoCobrado } from './estado-url';
import {
  anios,
  cociente,
  ETIQUETA_MORTALIDAD,
  ETIQUETA_PERSONA,
  ETIQUETA_SEXO,
  ETIQUETA_TIPO,
  ETIQUETA_VIUDEDAD,
  etiquetaDescuento,
  eurosMes,
  pct,
  pctDescuento,
} from './etiquetas';

type FilaGrafico = Record<string, string | number | null> & {
  caso: string;
  tirJub: number;
  tirApriori: number;
};

const COLUMNAS_GRAFICO: readonly Columna<FilaGrafico>[] = [
  { clave: 'caso', titulo: 'Persona tipo' },
  { clave: 'tirJub', titulo: 'TIR real a la jubilación', tipo: 'porcentaje', decimales: 2 },
  {
    clave: 'tirApriori',
    titulo: 'TIR real desde el inicio de la vida laboral',
    tipo: 'porcentaje',
    decimales: 2,
  },
];

const caso = (f: FilaM7) =>
  `${ETIQUETA_PERSONA[f.persona]}, ${ETIQUETA_SEXO[f.sexo].toLowerCase()}`;

/** Selectores (estado en la dirección) y resultado de la fila de M7 que corresponde. */
export function Calculo({
  d,
  estado,
  cambiar,
}: {
  readonly d: DatosCobrado;
  readonly estado: EstadoCobrado;
  readonly cambiar: (cambio: Partial<EstadoCobrado>) => void;
}) {
  const criterio = {
    persona: estado.persona,
    sexo: estado.sexo,
    viudedad: estado.viudedad,
    tipoCotizacion: estado.tipo,
    mortalidad: estado.mortalidad,
    complemento: 'sin',
  } as const;
  const fila = buscarFila(d.filas, criterio);
  const i = estado.descuento;
  const descuento = d.tiposDescuento[i];
  if (descuento === undefined) throw new Error('M7 no tiene ese tipo de descuento');
  const conComplemento =
    estado.persona === 'A' ? buscarFila(d.filas, { ...criterio, complemento: 'con' }) : null;
  const variante =
    estado.viudedad === 'si' && estado.mortalidad === 'ine_cohorte'
      ? (varianteViudedad(d, estado.persona, estado.sexo, estado.tipo) ?? null)
      : null;

  const filasGrafico: FilaGrafico[] = PERSONAS.flatMap((persona) =>
    SEXOS.map((sexo) => {
      const f = buscarFila(d.filas, { ...criterio, persona, sexo });
      return { caso: caso(f), tirJub: f.tirJub, tirApriori: f.tirApriori };
    }),
  );
  const seleccionado = caso(fila);
  const filaDestacada = filasGrafico.findIndex((f) => f.caso === seleccionado);

  const opciones = useMemo(() => {
    const datos = filasGrafico.map((f) => ({
      ...f,
      relleno: f.caso === seleccionado ? token('resaltado') : token('resto'),
      texto: pct(f.tirJub),
    }));
    return ({ ancho }: { ancho: number }): Plot.PlotOptions => ({
      marginLeft: ancho < 480 ? 150 : 180,
      marginRight: 64,
      x: {
        label: 'TIR real a la jubilación',
        domain: [0, Math.max(...datos.map((x) => x.tirJub)) * 1.1],
        tickFormat: (v: number) => formatearPorcentaje(v, { maxDecimales: 1 }),
        ticks: ancho < 480 ? 2 : 4,
      },
      y: { label: null, domain: datos.map((x) => x.caso) },
      color: { type: 'identity' },
      marks: [
        Plot.barX(datos, { y: 'caso', x: 'tirJub', fill: 'relleno' }),
        Plot.ruleX([0], { stroke: token('tinta') }),
        Plot.text(datos, {
          y: 'caso',
          x: 'tirJub',
          text: 'texto',
          dx: 6,
          textAnchor: 'start',
          fill: token('tinta'),
        }),
      ],
    });
    // filasGrafico se deriva del estado: basta con sus claves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seleccionado, estado.viudedad, estado.tipo, estado.mortalidad]);

  const lectura = useMemo<LecturaGrafico>(
    () => ({
      eje: 'y',
      unidad: 'TIR real al año',
      posiciones: [...filasGrafico].reverse().map((f) => ({
        rotulo: f.caso,
        desde: f.caso,
        valores: [
          {
            etiqueta: 'A la jubilación',
            texto: pct(f.tirJub),
            color: f.caso === seleccionado ? token('resaltado') : token('resto'),
          },
          {
            etiqueta: 'Desde el inicio de la vida laboral',
            texto: pct(f.tirApriori),
            color: token('papel'),
          },
        ],
      })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seleccionado, estado.viudedad, estado.tipo, estado.mortalidad],
  );
  const tires = filasGrafico.map((f) => f.tirJub);
  const [tirMenor, tirMayor] = [pct(Math.min(...tires)), pct(Math.max(...tires))];

  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.calculo.destino}>
      <h2 id={APARTADOS.calculo.destino} tabIndex={-1}>
        {APARTADOS.calculo.titulo}
      </h2>
      <p>Cada combinación de opciones es una fila de las salidas del modelo M7.</p>
      <div className="cc-controles">
        <SegmentedPills
          leyenda="Persona tipo"
          opciones={PERSONAS.map((valor) => ({ valor, etiqueta: ETIQUETA_PERSONA[valor] }))}
          valor={estado.persona}
          onCambio={(persona) => {
            cambiar({ persona });
          }}
        />
        <SegmentedPills
          leyenda="Sexo"
          opciones={SEXOS.map((valor) => ({ valor, etiqueta: ETIQUETA_SEXO[valor] }))}
          valor={estado.sexo}
          onCambio={(sexo) => {
            cambiar({ sexo });
          }}
        />
        <SegmentedPills
          leyenda="Pensión de viudedad para el cónyuge"
          opciones={VIUDEDADES.map((valor) => ({ valor, etiqueta: ETIQUETA_VIUDEDAD[valor] }))}
          valor={estado.viudedad}
          onCambio={(viudedad) => {
            cambiar({ viudedad });
          }}
        />
        <SegmentedPills
          leyenda="Cotización que se compara"
          opciones={TIPOS_COTIZACION.map((valor) => ({ valor, etiqueta: ETIQUETA_TIPO[valor] }))}
          valor={estado.tipo}
          onCambio={(tipo) => {
            cambiar({ tipo });
          }}
        />
        <SegmentedPills
          leyenda="Tabla de mortalidad"
          opciones={MORTALIDADES.map((valor) => ({
            valor,
            etiqueta: ETIQUETA_MORTALIDAD[valor],
          }))}
          valor={estado.mortalidad}
          onCambio={(mortalidad) => {
            cambiar({ mortalidad });
          }}
        />
        <SegmentedPills
          leyenda="Tipo de descuento real del cociente"
          opciones={INDICES_DESCUENTO.map((valor) => ({
            valor,
            etiqueta: etiquetaDescuento(d.tiposDescuento[valor] ?? 0),
          }))}
          valor={estado.descuento}
          onCambio={(descuento) => {
            cambiar({ descuento });
          }}
        />
      </div>

      <div className="cc-resultado" aria-live="polite" data-testid="cc-resultado">
        <ul className="cc-cifras">
          <li className="cc-cifra cc-cifra--principal">
            <h3 className="cc-titular">
              {pct(fila.tirJub)} de rentabilidad implícita real (TIR) a la jubilación
            </h3>
          </li>
          <li className="cc-cifra">
            <h3 className="cc-titular">
              {pct(fila.tirApriori)} de TIR real vista desde el inicio de la vida laboral
            </h3>
          </li>
          <li className="cc-cifra">
            <h3 className="cc-titular">
              {cociente(fila.mwrJub[i])} euros por euro cotizado, a la jubilación, descontados al{' '}
              {pctDescuento(descuento)}
            </h3>
          </li>
          <li className="cc-cifra">
            <h3 className="cc-titular">
              {cociente(fila.mwrApriori[i])} euros por euro cotizado, desde el inicio de la vida
              laboral, descontados al {pctDescuento(descuento)}
            </h3>
          </li>
        </ul>
        <p className="cc-detalle">
          Pensión inicial: {eurosMes(fila.pensionMensual)} al mes. Esperanza de vida a los{' '}
          {fila.edadJubilacion} años con esta tabla: {anios(fila.esperanzaVida)} años.
        </p>
        {estado.mortalidad === 'pensionistas' ? (
          <p className="cc-aviso">
            La mortalidad de pensionistas es una aproximación: la del INE multiplicada por un factor
            por sexo y nivel de pensión, ajustado a un solo valor de las tablas de pensionistas.
          </p>
        ) : null}
        {estado.viudedad === 'si' ? (
          <p className="cc-detalle">
            Viudedad del {pctDescuento(d.parametro('viudedad-porcentaje'))} de la base reguladora,
            con un cónyuge {d.parametro('viudedad-diferencia-edad')} años menor (hombre) o mayor
            (mujer) que tiene pensión propia.
            {variante === null
              ? null
              : ` Si cobrara el ${pctDescuento(d.parametro('viudedad-variante-porcentaje'))} desde que el cónyuge cumple ${d.parametro('viudedad-variante-edad')} años: TIR a la jubilación del ${pct(variante.tirJub)}.`}
          </p>
        ) : null}
        {conComplemento === null ? null : (
          <p className="cc-detalle" data-testid="cc-complemento">
            Con el complemento a mínimos ({eurosMes(conComplemento.complementoMensual)} al mes), la
            TIR a la jubilación sería del {pct(conComplemento.tirJub)}. El complemento lo paga el
            Estado, no las cotizaciones.
          </p>
        )}
      </div>

      <Chart
        titulo="TIR real a la jubilación de las seis personas tipo"
        titular={
          tirMenor === tirMayor
            ? undefined
            : `La rentabilidad real de las seis personas tipo va del ${tirMenor} al ${tirMayor} al año`
        }
        tipos={['proyeccion']}
        lectura={lectura}
        descripcion={`${ETIQUETA_VIUDEDAD[estado.viudedad]}; ${ETIQUETA_TIPO[estado.tipo].toLowerCase()}; mortalidad ${ETIQUETA_MORTALIDAD[estado.mortalidad]}`}
        alto={300}
        opciones={opciones}
        tabla={{
          titulo: 'TIR real de las seis personas tipo',
          columnas: COLUMNAS_GRAFICO,
          filas: filasGrafico,
          filaDestacada,
        }}
        fuentes={d.datoM7}
        comoLeerlo={
          <p>
            Cada barra es la rentabilidad anual, descontada la inflación, que iguala lo cotizado
            para la jubilación con la pensión que se espera cobrar. La persona elegida va en color.
            Las tres bases y los dos sexos comparten el resto de opciones.
          </p>
        }
      />
    </section>
  );
}
