import type { LecturaGrafico } from '../../components/lecturaGrafico';
import * as Plot from '@observablehq/plot';
import { useMemo } from 'react';
import { Chart } from '../../components/Chart';
import { Collapsible } from '../../components/Collapsible';
import { DataTable, type Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import { SourceLine } from '../../components/SourceLine';
import {
  DESCUENTO_POR_DEFECTO,
  PERSONAS,
  SEXOS,
  TIPOS_COTIZACION,
} from '../../engine/cobrado-cotizado';
import { buscarFilaNoCotizado, rangoDe, type FilaNoCotizado } from '../../engine/no-cotizado';
import { APARTADOS } from './apartados';
import type { DatosCobrado } from './datos-cobrado';
import {
  cociente,
  ETIQUETA_PERSONA,
  ETIQUETA_SEXO,
  ETIQUETA_TIPO,
  euros,
  eurosMes,
  pctDescuento,
} from './etiquetas';

const I = DESCUENTO_POR_DEFECTO;
/** Ancho del gráfico por debajo del cual las etiquetas de las barras van más cortas. */
const ANCHO_ETIQUETA_LARGA = 520;
/** Persona tipo con la pensión máxima (base máxima) y persona de base mínima. */
const PERSONA_MAXIMA = 'C';
const PERSONA_MINIMA = 'A';

type FilaTabla = Record<string, string | number | null>;

interface Barra {
  readonly caso: string;
  readonly valor: number;
  readonly relleno: string;
}

const minusculas = (texto: string): string => texto.toLowerCase();

/** «a, b y c» (un solo elemento, tal cual). */
function lista(elementos: readonly string[]): string {
  if (elementos.length <= 1) return elementos.join('');
  return `${elementos.slice(0, -1).join(', ')} y ${elementos.at(-1) ?? ''}`;
}

/**
 * «¿Quién recibe más dinero no cotizado?» (fase RN): lo que cada persona tipo de la cohorte de 1961 cobra
 * por encima de lo que cotizó, frente a una pensión no contributiva. Solo lee la salida de M7
 * (`m7-no-cotizado`): ninguna cifra se calcula en el navegador.
 */
export function NoCotizado({ d }: { readonly d: DatosCobrado }) {
  const n = d.noCotizado;
  const descuento = n.tiposDescuento[I];
  if (descuento === undefined)
    throw new Error('m7-no-cotizado no tiene el tipo de descuento de la página');
  const tipo = pctDescuento(descuento);
  const fila = (
    persona: (typeof PERSONAS)[number],
    sexo: (typeof SEXOS)[number],
    t: (typeof TIPOS_COTIZACION)[number],
    desc = descuento,
  ) => buscarFilaNoCotizado(n.filas, { persona, sexo, tipoCotizacion: t, descuento: desc });
  const [hombres, mujeres] = SEXOS;
  const maxH = fila(PERSONA_MAXIMA, hombres, 'imputable');
  const maxM = fila(PERSONA_MAXIMA, mujeres, 'imputable');
  const minH = fila(PERSONA_MINIMA, hombres, 'imputable');
  const minM = fila(PERSONA_MINIMA, mujeres, 'imputable');
  const totalH = fila(PERSONA_MAXIMA, hombres, 'total');
  const totalM = fila(PERSONA_MAXIMA, mujeres, 'total');
  // Con un descuento menor, ¿la pensión máxima con todo el tipo de contingencias comunes sí recibe dinero no cotizado?
  const masBajos = n.tiposDescuento.filter((t) => t < descuento);
  const filasMasBajos = masBajos.flatMap((t) =>
    SEXOS.map((s) => fila(PERSONA_MAXIMA, s, 'total', t)),
  );
  const sigueSinRecibir =
    filasMasBajos.length === 0 || filasMasBajos.every((f) => f.noCotizado <= 0);
  const rangoMasBajos =
    filasMasBajos.length > 0 ? rangoDe(filasMasBajos, (f) => f.noCotizado) : undefined;

  /** Nombre de la barra: completo en pantallas anchas y sin la palabra «Base» en las estrechas. */
  const nombrePersona = (p: (typeof PERSONAS)[number], larga: boolean): string =>
    larga
      ? ETIQUETA_PERSONA[p]
      : ETIQUETA_PERSONA[p].replace(/^Base (.)/, (_m, c: string) => c.toUpperCase());
  const barrasDe = (larga: boolean): Barra[] =>
    SEXOS.flatMap((s) => {
      const sexo = minusculas(ETIQUETA_SEXO[s]);
      const referencia = fila('A', s, 'imputable');
      return [
        {
          caso: larga ? `Pensión no contributiva, ${sexo}` : `No contributiva, ${sexo}`,
          valor: referencia.pncValorActual,
          relleno: token('estado'),
        },
        ...PERSONAS.map((p) => ({
          caso: `${nombrePersona(p, larga)}, ${sexo}`,
          valor: fila(p, s, 'imputable').noCotizado,
          relleno: token('pensiones'),
        })),
      ];
    });
  const opciones = useMemo(
    () =>
      ({ ancho }: { ancho: number }): Plot.PlotOptions => {
        const larga = ancho >= ANCHO_ETIQUETA_LARGA;
        const barras = barrasDe(larga);
        return {
          marginLeft: larga ? 210 : 168,
          marginRight: larga ? 64 : 84,
          x: {
            label: `Euros en valor actual a la jubilación, al ${tipo} real`,
            domain: [0, Math.max(...barras.map((b) => b.valor)) * 1.12],
            ticks: larga ? 5 : 2,
          },
          y: { label: null, domain: barras.map((b) => b.caso), padding: 0.25 },
          color: { type: 'identity' },
          marks: [
            Plot.barX(barras, { y: 'caso', x: 'valor', fill: 'relleno' }),
            Plot.ruleX([0], { stroke: token('tinta') }),
            Plot.text(barras, {
              y: 'caso',
              x: 'valor',
              text: (b: Barra) => euros(b.valor),
              dx: 6,
              textAnchor: 'start',
              fill: token('tinta'),
            }),
          ],
        };
      },
    // Los datos no cambian durante la vida del componente: bastan las claves de las que dependen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tipo, n.filas],
  );

  const lecturaDe = (larga: boolean): LecturaGrafico => ({
    eje: 'y',
    unidad: `Valor actual a la jubilación, al ${tipo} real`,
    posiciones: barrasDe(larga)
      .reverse()
      .map((b) => ({
        rotulo: b.caso,
        desde: b.caso,
        valores: [{ etiqueta: 'Dinero no cotizado', texto: euros(b.valor), color: b.relleno }],
      })),
  });
  // Los datos no cambian durante la vida del componente.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lectura = useMemo(() => ({ larga: lecturaDe(true), corta: lecturaDe(false) }), [tipo]);
  const titular =
    maxH.noCotizado > maxH.pncValorActual && maxM.noCotizado > maxM.pncValorActual
      ? 'Quien cobra la pensión máxima recibe más dinero no cotizado que quien cobra una pensión no contributiva, tanto hombres como mujeres'
      : undefined;

  const columnasGrafico: readonly Columna<FilaTabla>[] = [
    { clave: 'persona', titulo: 'Persona tipo' },
    { clave: 'sexo', titulo: 'Sexo' },
    { clave: 'pension', titulo: 'Pensión inicial al mes, euros', tipo: 'euros', decimales: 2 },
    {
      clave: 'noCotizado',
      titulo: `Dinero no cotizado al ${tipo}, euros`,
      tipo: 'euros',
      decimales: 0,
    },
    {
      clave: 'pnc',
      titulo: 'Pensión no contributiva, mismo valor actual, euros',
      tipo: 'euros',
      decimales: 0,
    },
    { clave: 'cociente', titulo: 'Euros cobrados por euro cotizado', tipo: 'numero', decimales: 2 },
  ];
  const filasGrafico: FilaTabla[] = PERSONAS.flatMap((p) =>
    SEXOS.map((s) => {
      const f = fila(p, s, 'imputable');
      return {
        persona: ETIQUETA_PERSONA[p],
        sexo: ETIQUETA_SEXO[s],
        pension: f.pensionMensual,
        noCotizado: f.noCotizado,
        pnc: f.pncValorActual,
        cociente: f.cobradoPorEuroCotizado,
      };
    }),
  );

  const columnasTodo: readonly Columna<FilaTabla>[] = [
    { clave: 'persona', titulo: 'Persona tipo' },
    { clave: 'sexo', titulo: 'Sexo' },
    { clave: 'tipo', titulo: 'Cotización que se cuenta' },
    { clave: 'descuento', titulo: 'Descuento real' },
    {
      clave: 'cobrado',
      titulo: 'Valor actual de las pensiones, euros',
      tipo: 'euros',
      decimales: 0,
    },
    { clave: 'cotizado', titulo: 'Valor de lo cotizado, euros', tipo: 'euros', decimales: 0 },
    { clave: 'noCotizado', titulo: 'Dinero no cotizado, euros', tipo: 'euros', decimales: 0 },
    { clave: 'pnc', titulo: 'Pensión no contributiva, euros', tipo: 'euros', decimales: 0 },
    { clave: 'cociente', titulo: 'Euros cobrados por euro cotizado', tipo: 'numero', decimales: 2 },
  ];
  const ordenadas: FilaNoCotizado[] = PERSONAS.flatMap((p) =>
    SEXOS.flatMap((s) =>
      TIPOS_COTIZACION.flatMap((t) => n.tiposDescuento.map((x) => fila(p, s, t, x))),
    ),
  );
  const filasTodo: FilaTabla[] = ordenadas.map((f) => ({
    persona: ETIQUETA_PERSONA[f.persona],
    sexo: ETIQUETA_SEXO[f.sexo],
    tipo: ETIQUETA_TIPO[f.tipoCotizacion],
    descuento: pctDescuento(f.descuento),
    cobrado: f.cobrado,
    cotizado: f.cotizado,
    noCotizado: f.noCotizado,
    pnc: f.pncValorActual,
    cociente: f.cobradoPorEuroCotizado,
  }));

  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.noCotizado.destino}>
      <h2 id={APARTADOS.noCotizado.destino} tabIndex={-1}>
        {APARTADOS.noCotizado.titulo}
      </h2>
      <p data-testid="cc-nc-frase">
        Según el cálculo de la web (modelo M7), quien cobra la pensión máxima tras una carrera
        completa recibe a lo largo de su vida{' '}
        <strong>
          {euros(maxH.noCotizado)} si es hombre y {euros(maxM.noCotizado)} si es mujer
        </strong>{' '}
        de dinero no cotizado (lo que cobra por encima de lo cotizado), en valor actual al {tipo}{' '}
        real; la cifra depende de la parte de la cotización que se atribuye a la jubilación, la
        única que se cuenta aquí. Es más que los {euros(maxH.pncValorActual)} y{' '}
        {euros(maxM.pncValorActual)} de una pensión no contributiva, que no exige haber cotizado.
      </p>
      <Chart
        titulo="Dinero no cotizado que se cobra a lo largo de la vida: personas tipo y pensión no contributiva"
        titular={titular}
        tipos={['proyeccion']}
        lectura={(ancho) => (ancho >= ANCHO_ETIQUETA_LARGA ? lectura.larga : lectura.corta)}
        descripcion={`Valor actual a la jubilación al ${tipo} real; parte de la cotización imputable a la jubilación, mortalidad del INE de la generación, sin viudedad ni complemento a mínimos`}
        alto={440}
        opciones={opciones}
        tabla={{
          titulo: `Tres personas tipo, hombres y mujeres, nacidas en ${String(n.cohorte)}`,
          columnas: columnasGrafico,
          filas: filasGrafico,
        }}
        fuentes={[n.dato, n.datoPnc]}
        comoLeerlo={
          <p>
            El dinero no cotizado es el valor actual de las pensiones que se esperan cobrar menos el
            valor actual de lo cotizado, ambos a la fecha de jubilación y con un interés real del{' '}
            {tipo}. La pensión no contributiva es su importe íntegro de {n.anioPnc} con el mismo
            factor de renta vitalicia y la misma mortalidad; quien la cobra no ha cotizado nada, así
            que todo lo que cobra es dinero no cotizado. La persona de base máxima cobra la pensión
            máxima: {eurosMes(maxH.pensionMensual)} al mes.
          </p>
        }
      />
      <p data-testid="cc-nc-por-euro">
        Por cada euro cotizado, en cambio, la persona de pensión máxima recibe{' '}
        {cociente(maxH.cobradoPorEuroCotizado)} euros si es hombre y{' '}
        {cociente(maxM.cobradoPorEuroCotizado)} si es mujer, menos que la de base mínima (
        {cociente(minH.cobradoPorEuroCotizado)} y {cociente(minM.cobradoPorEuroCotizado)}).
      </p>
      <p data-testid="cc-nc-total">
        Si se cuenta todo el tipo de contingencias comunes, la persona de pensión máxima no recibe
        dinero no cotizado: al {tipo} real cotiza {euros(-totalH.noCotizado)} (hombre) y{' '}
        {euros(-totalM.noCotizado)} (mujer) más de lo que cobra
        {sigueSinRecibir || rangoMasBajos === undefined
          ? '.'
          : `. Con un descuento ${masBajos
              .map((t) => `del ${pctDescuento(t)}`)
              .reverse()
              .join(
                ' o ',
              )} sí lo recibe, entre ${euros(rangoMasBajos.minimo)} y ${euros(rangoMasBajos.maximo)}.`}
      </p>
      <Collapsible titulo="Con qué supuestos se calcula" tipo="metodo">
        <ul>
          <li>
            Son personas tipo con carrera completa y regular, nacidas en {n.cohorte}, no la
            población de pensionistas. Sus pensiones iniciales son{' '}
            {lista(
              PERSONAS.map(
                (p) =>
                  `${eurosMes(fila(p, hombres, 'imputable').pensionMensual)} al mes (${minusculas(ETIQUETA_PERSONA[p])})`,
              ),
            )}
            .
          </li>
          <li>
            Con el tipo imputable, lo cotizado es la parte del tipo de contingencias comunes que
            corresponde a la jubilación, un reparto propio del modelo; con el tipo total, todo el
            tipo de empresa y trabajador, que financia también otras prestaciones.
          </li>
          <li>
            La pensión no contributiva se toma por su importe íntegro, sin los requisitos de rentas,
            residencia ni discapacidad que la norma exige para cobrarla.
          </li>
          <li>
            Por eso las salidas del modelo tienen confianza {d.confianza}: es un cálculo con la
            legislación vigente congelada, no un dato observado.
          </li>
        </ul>
        <DataTable
          titulo="Dinero no cotizado y pensión no contributiva, con los tres tipos de descuento y las dos cotizaciones"
          columnas={columnasTodo}
          filas={filasTodo}
          pie="Valores actuales a la edad de jubilación, en euros constantes; mortalidad del INE de la generación, sin viudedad ni complemento a mínimos. Negativo: se cotiza más de lo que se cobra."
        />
        <SourceLine datos={n.dato} titulo="Dinero no cotizado (M7)" />
        <SourceLine datos={n.datoPnc} titulo="Importe de la pensión no contributiva" />
      </Collapsible>
    </section>
  );
}
