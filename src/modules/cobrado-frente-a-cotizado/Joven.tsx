import type { LecturaGrafico } from '../../components/lecturaGrafico';
import * as Plot from '@observablehq/plot';
import { useMemo } from 'react';
import { Chart } from '../../components/Chart';
import { Collapsible } from '../../components/Collapsible';
import { DataTable, type Columna } from '../../components/DataTable';
import { token } from '../../components/estiloGrafico';
import { SourceLine } from '../../components/SourceLine';
import {
  buscarFilaM7b,
  DESCUENTO_POR_DEFECTO,
  PERSONAS,
  SEXOS,
  sentidoCambio,
  TIPOS_COTIZACION,
  type FilaM7b,
} from '../../engine/cobrado-cotizado';
import { formatearPorcentaje } from '../../engine/formato';
import { APARTADOS } from './apartados';
import type { DatosCobrado } from './datos-cobrado';
import { anios, cociente, ETIQUETA_PERSONA, ETIQUETA_SEXO, pctDescuento } from './etiquetas';

const I = DESCUENTO_POR_DEFECTO;
/** Ancho del gráfico por debajo del cual las etiquetas de las barras van más cortas. */
const ANCHO_ETIQUETA_LARGA = 520;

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

function rango(filas: readonly FilaM7b[], tipo: 'imputable' | 'total'): [number, number] {
  const v = filas.map((f) => f.sinMei[tipo].mwrJub[I]);
  return [Math.min(...v), Math.max(...v)];
}

/** Variación relativa entre dos cohortes de una misma persona y sexo (fracción). */
const variacion = (anterior: number, posterior: number): number => posterior / anterior - 1;

/**
 * «Quien empieza a cotizar hoy» (fase M7b): lo que se espera cobrar por cada euro cotizado quien
 * nace en la cohorte que empieza a cotizar en el primer año proyectado, frente a la de M7. Solo
 * lee las salidas del modelo (`m7b-resumen`, `m7b-sensibilidad-g`).
 */
export function Joven({ d }: { readonly d: DatosCobrado }) {
  const j = d.joven;
  const { cohorteAnterior: antes, cohorteNueva: ahora } = j;
  const filasAntes = j.filas.filter((f) => f.cohorte === antes);
  const filasAhora = j.filas.filter((f) => f.cohorte === ahora);
  const nueva = filasAhora[0];
  const vieja = filasAntes[0];
  if (nueva === undefined || vieja === undefined) throw new Error('M7b: faltan filas');
  const tipo = pctDescuento(d.tiposDescuento[I] ?? 0);
  const anioJubilacionAntes = antes + vieja.edadJubilacion;
  const [minAhora, maxAhora] = rango(filasAhora, 'imputable');
  const [minAntes, maxAntes] = rango(filasAntes, 'imputable');
  const [minAhoraTotal, maxAhoraTotal] = rango(filasAhora, 'total');
  const [minAntesTotal, maxAntesTotal] = rango(filasAntes, 'total');

  // Sentido del cambio por persona, con el mismo criterio en los dos sexos.
  const sentidos = PERSONAS.map(
    (p) => [p, sentidoCambio(j.filas, p, 'imputable', I, antes, ahora)] as const,
  );
  const nombres = (s: string): string[] =>
    sentidos.filter(([, x]) => x === s).map(([p]) => minusculas(ETIQUETA_PERSONA[p]));
  const mayor = nombres('mayor');
  const menor = nombres('menor');
  const mixto = nombres('mixto');
  const sentidoTexto = [
    mayor.length > 0 ? `es mayor en la persona de ${lista(mayor)}` : '',
    menor.length > 0 ? `es menor en la de ${lista(menor)}` : '',
    mixto.length > 0 ? `sube para un sexo y baja para el otro en la de ${lista(mixto)}` : '',
  ].filter((t) => t !== '');
  // Si la baja de una persona se debe a que lo cotizado sube más que su pensión, se da el dato.
  const explicaciones: string[] = [];
  for (const p of PERSONAS.filter((x) => menor.includes(minusculas(ETIQUETA_PERSONA[x])))) {
    const a = buscarFilaM7b(j.filas, antes, p, 'hombres');
    const b = buscarFilaM7b(j.filas, ahora, p, 'hombres');
    const cot = variacion(a.sinMei.imputable.cotizadoTotal, b.sinMei.imputable.cotizadoTotal);
    const pen = variacion(a.pensionMensual, b.pensionMensual);
    if (cot > pen)
      explicaciones.push(
        `la persona de ${minusculas(ETIQUETA_PERSONA[p])} cotiza ${formatearPorcentaje(cot, { decimales: 0 })} más en euros de ${d.parametro('anio-euros')} y su pensión inicial sube ${formatearPorcentaje(pen, { decimales: 0 })}${b.estadoMotor === 'maxima' ? ', porque queda limitada por la pensión máxima' : ''}`,
      );
  }

  const filasTabla = (c: number): FilaM7b[] =>
    PERSONAS.flatMap((p) => SEXOS.map((s) => buscarFilaM7b(j.filas, c, p, s)));
  /** Nombre de la barra: completo en pantallas anchas y sin la palabra «Base» en las estrechas. */
  const nombreCaso = (f: FilaM7b, larga: boolean): string => {
    const persona = larga
      ? ETIQUETA_PERSONA[f.persona]
      : ETIQUETA_PERSONA[f.persona].replace(/^Base (.)/, (_m, c: string) => c.toUpperCase());
    const sexo = minusculas(ETIQUETA_SEXO[f.sexo]);
    return larga ? `${persona}, ${sexo}, ${f.cohorte}` : `${persona}, ${sexo} ${f.cohorte}`;
  };
  const barrasDe = (larga: boolean): Barra[] =>
    PERSONAS.flatMap((p) =>
      SEXOS.flatMap((s) =>
        [antes, ahora].map((c) => {
          const f = buscarFilaM7b(j.filas, c, p, s);
          return {
            caso: nombreCaso(f, larga),
            valor: f.sinMei.imputable.mwrJub[I],
            relleno: c === ahora ? token('pensiones') : token('pensiones-medio'),
          };
        }),
      ),
    );
  const opciones = useMemo(
    () =>
      ({ ancho }: { ancho: number }): Plot.PlotOptions => {
        const larga = ancho >= ANCHO_ETIQUETA_LARGA;
        const barras = barrasDe(larga);
        return {
          marginLeft: larga ? 220 : 158,
          marginRight: 44,
          x: {
            label: larga
              ? `Euros en valor actual por euro cotizado, al ${tipo} real`
              : `Euros por euro cotizado, al ${tipo} real`,
            domain: [0, Math.max(...barras.map((b) => b.valor)) * 1.1],
            ticks: ancho < 480 ? 3 : 5,
          },
          y: { label: null, domain: barras.map((b) => b.caso), padding: 0.25 },
          color: { type: 'identity' },
          marks: [
            Plot.barX(barras, { y: 'caso', x: 'valor', fill: 'relleno' }),
            Plot.ruleX([0], { stroke: token('tinta') }),
            Plot.text(barras, {
              y: 'caso',
              x: 'valor',
              text: (b: Barra) => cociente(b.valor),
              dx: 6,
              textAnchor: 'start',
              fill: token('tinta'),
            }),
          ],
        };
      },
    // Los datos no cambian durante la vida del componente: bastan las claves de las que dependen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tipo, j.filas],
  );

  // El nombre de las barras depende del ancho: la lectura usa las dos formas, y Plot, la que toque.
  const lecturaDe = (larga: boolean): LecturaGrafico => ({
    eje: 'y',
    unidad: `Euros por euro cotizado, al ${tipo} real`,
    posiciones: barrasDe(larga)
      .reverse()
      .map((b) => ({
        rotulo: b.caso,
        desde: b.caso,
        valores: [{ etiqueta: 'Se esperan cobrar', texto: cociente(b.valor), color: b.relleno }],
      })),
  });
  // Los datos no cambian durante la vida del componente.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lectura = useMemo(() => ({ larga: lecturaDe(true), corta: lecturaDe(false) }), [tipo]);

  const columnasGrafico: readonly Columna<FilaTabla>[] = [
    { clave: 'persona', titulo: 'Persona tipo' },
    { clave: 'sexo', titulo: 'Sexo' },
    { clave: 'cohorte', titulo: 'Nacida en' },
    { clave: 'pension', titulo: 'Pensión inicial al mes, euros', tipo: 'euros', decimales: 0 },
    {
      clave: 'imputable',
      titulo: `Cociente al ${tipo}, parte imputable`,
      tipo: 'numero',
      decimales: 2,
    },
    { clave: 'total', titulo: `Cociente al ${tipo}, tipo total`, tipo: 'numero', decimales: 2 },
    {
      clave: 'tirImputable',
      titulo: 'TIR real, parte imputable',
      tipo: 'porcentaje',
      decimales: 2,
    },
    { clave: 'tirTotal', titulo: 'TIR real, tipo total', tipo: 'porcentaje', decimales: 2 },
  ];
  const filasGrafico: FilaTabla[] = PERSONAS.flatMap((p) =>
    SEXOS.flatMap((s) =>
      [antes, ahora].map((c) => {
        const f = buscarFilaM7b(j.filas, c, p, s);
        return {
          persona: ETIQUETA_PERSONA[p],
          sexo: ETIQUETA_SEXO[s],
          cohorte: String(c),
          pension: f.pensionMensual,
          imputable: f.sinMei.imputable.mwrJub[I],
          total: f.sinMei.total.mwrJub[I],
          tirImputable: f.sinMei.imputable.tirJub,
          tirTotal: f.sinMei.total.tirJub,
        };
      }),
    ),
  );

  // Más detalle: los tres tipos de descuento y la medida desde el inicio de la vida laboral.
  const nTipos = d.tiposDescuento.length;
  const columnasDescuentos: readonly Columna<FilaTabla>[] = [
    { clave: 'persona', titulo: 'Persona tipo' },
    { clave: 'sexo', titulo: 'Sexo' },
    { clave: 'cohorte', titulo: 'Nacida en' },
    ...[...Array(nTipos).keys()].map((i) => ({
      clave: `jub${String(i)}`,
      titulo: `A la jubilación, ${pctDescuento(d.tiposDescuento[i] ?? 0)}`,
      tipo: 'numero' as const,
      decimales: 2,
    })),
    {
      clave: 'inicio',
      titulo: `Desde el inicio de la vida laboral, ${tipo}`,
      tipo: 'numero',
      decimales: 2,
    },
    { clave: 'tirInicio', titulo: 'TIR desde el inicio', tipo: 'porcentaje', decimales: 2 },
  ];
  const filasDescuentos: FilaTabla[] = [antes, ahora].flatMap((c) =>
    filasTabla(c).map((f) => ({
      persona: ETIQUETA_PERSONA[f.persona],
      sexo: ETIQUETA_SEXO[f.sexo],
      cohorte: String(c),
      ...Object.fromEntries(
        [...Array(nTipos).keys()].map((i) => [
          `jub${String(i)}`,
          f.sinMei.imputable.mwrJub[i] ?? 0,
        ]),
      ),
      inicio: f.sinMei.imputable.mwrApriori[I],
      tirInicio: f.sinMei.imputable.tirApriori,
    })),
  );

  const columnasMei: readonly Columna<FilaTabla>[] = [
    { clave: 'persona', titulo: 'Persona tipo' },
    { clave: 'sexo', titulo: 'Sexo' },
    { clave: 'cohorte', titulo: 'Nacida en' },
    { clave: 'sin', titulo: `Cociente al ${tipo}, sin MEI`, tipo: 'numero', decimales: 2 },
    { clave: 'con', titulo: `Cociente al ${tipo}, con MEI`, tipo: 'numero', decimales: 2 },
    { clave: 'tirSin', titulo: 'TIR real, sin MEI', tipo: 'porcentaje', decimales: 2 },
    { clave: 'tirCon', titulo: 'TIR real, con MEI', tipo: 'porcentaje', decimales: 2 },
  ];
  const filasMei: FilaTabla[] = [antes, ahora].flatMap((c) =>
    filasTabla(c).map((f) => ({
      persona: ETIQUETA_PERSONA[f.persona],
      sexo: ETIQUETA_SEXO[f.sexo],
      cohorte: String(c),
      sin: f.sinMei.imputable.mwrJub[I],
      con: f.conMei.imputable.mwrJub2,
      tirSin: f.sinMei.imputable.tirJub,
      tirCon: f.conMei.imputable.tirJub,
    })),
  );

  const columnasG: readonly Columna<FilaTabla>[] = [
    { clave: 'persona', titulo: 'Persona tipo' },
    { clave: 'sexo', titulo: 'Sexo' },
    { clave: 'g', titulo: 'Crecimiento real de los salarios', tipo: 'porcentaje', decimales: 0 },
    { clave: 'pension', titulo: 'Pensión inicial al mes, euros', tipo: 'euros', decimales: 0 },
    {
      clave: 'cociente',
      titulo: `Cociente al ${tipo}, parte imputable`,
      tipo: 'numero',
      decimales: 2,
    },
    { clave: 'tir', titulo: 'TIR real, parte imputable', tipo: 'porcentaje', decimales: 2 },
  ];
  const filasG: FilaTabla[] = j.sensibilidad
    .filter((f) => f.tipoCotizacion === TIPOS_COTIZACION[0])
    .map((f) => ({
      persona: ETIQUETA_PERSONA[f.persona],
      sexo: ETIQUETA_SEXO[f.sexo],
      g: f.g,
      pension: f.pensionMensual,
      cociente: f.mwrJub[I],
      tir: f.tirJub,
    }));

  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.joven.destino}>
      <h2 id={APARTADOS.joven.destino} tabIndex={-1}>
        {APARTADOS.joven.titulo}
      </h2>
      <p data-testid="cc-joven-frase">
        Según el cálculo de la web (modelo M7), con la ley de hoy, quien empieza a cotizar en{' '}
        {j.anioAlta} a los {nueva.edadAlta} años y se jubila a los {nueva.edadJubilacion} cobraría
        por cada euro cotizado para la jubilación entre{' '}
        <strong>
          {cociente(minAhora)} y {cociente(maxAhora)} euros
        </strong>{' '}
        en valor actual al {tipo} real. Quien nació en {antes} y se jubila en {anioJubilacionAntes},
        entre {cociente(minAntes)} y {cociente(maxAntes)}.
      </p>
      <Chart
        titulo={`Euros que se esperan cobrar por cada euro cotizado: nacidos en ${String(antes)} y en ${String(ahora)}`}
        titular={`Por cada euro cotizado se esperan cobrar entre ${cociente(minAhora)} y ${cociente(maxAhora)} euros si se nace en ${String(ahora)}, y entre ${cociente(minAntes)} y ${cociente(maxAntes)} si se nace en ${String(antes)}`}
        tipos={['proyeccion']}
        lectura={(ancho) => (ancho >= ANCHO_ETIQUETA_LARGA ? lectura.larga : lectura.corta)}
        descripcion={`Valor actual a la jubilación al ${tipo} real; parte de la cotización imputable a la jubilación, mortalidad del INE de la generación, sin viudedad ni complemento a mínimos`}
        alto={400}
        opciones={opciones}
        tabla={{
          titulo: `Tres personas tipo, hombres y mujeres, nacidas en ${String(antes)} y en ${String(ahora)}`,
          columnas: columnasGrafico,
          filas: filasGrafico,
        }}
        fuentes={j.datoResumen}
        comoLeerlo={
          <p>
            Cada barra es el valor actual de las pensiones que se esperan cobrar dividido entre el
            valor actual de lo cotizado, ambos a la fecha de jubilación y con un interés real del{' '}
            {tipo}. Por encima de uno se espera cobrar más de lo cotizado. La cohorte de {antes} se
            jubila en {anioJubilacionAntes}; la de {ahora}, en {j.anioJubilacion}, con la ley de hoy
            y un escenario de salarios y precios.
          </p>
        }
      />
      <p data-testid="cc-joven-cambio">
        El cociente de la cohorte de {ahora} {lista(sentidoTexto)}
        {explicaciones.length > 0 ? `: ${lista(explicaciones)}` : ''}.
      </p>
      <p data-testid="cc-joven-total">
        Si se cuenta todo el tipo de contingencias comunes, el cociente de la cohorte de {ahora}{' '}
        queda entre {cociente(minAhoraTotal)} y {cociente(maxAhoraTotal)} (entre{' '}
        {cociente(minAntesTotal)} y {cociente(maxAntesTotal)} en la de {antes}).
      </p>
      <Collapsible titulo="Carrera, salarios y normas del cálculo" tipo="metodo">
        <ul>
          <li>
            Carrera: sin lagunas, {nueva.aniosCotizados} años cotizados desde los {nueva.edadAlta}{' '}
            años. Con esos años cumple la carrera exigida para jubilarse a los{' '}
            {nueva.edadJubilacion}, que es su edad ordinaria. La esperanza de vida a esa edad es de{' '}
            {anios(buscarFilaM7b(j.filas, ahora, 'B', 'hombres').esperanzaVida)} años (hombre) y{' '}
            {anios(buscarFilaM7b(j.filas, ahora, 'B', 'mujeres').esperanzaVida)} (mujer); en la
            cohorte de {antes}, {anios(buscarFilaM7b(j.filas, antes, 'B', 'hombres').esperanzaVida)}{' '}
            y {anios(buscarFilaM7b(j.filas, antes, 'B', 'mujeres').esperanzaVida)}.
          </li>
          <li>
            Salarios y precios: el escenario base de las proyecciones de la web. Las bases mínima y
            media crecen un {pctDescuento(j.g)} real al año y el IPC es del {pctDescuento(j.ipc)};
            más allá de {j.anioUltimoM2M4}, último año de esas proyecciones, se mantiene el mismo
            crecimiento.
          </li>
          <li>
            Base máxima y pensión máxima: las que fija la ley vigente ({j.localizacionBaseMaxima};{' '}
            {j.localizacionPensionMaxima}), tal como las lee el motor de cálculo de la web.
          </li>
          <li>
            Pensión inicial: la calcula el motor de la web con las reglas vigentes y se revaloriza
            con el IPC, de modo que es constante en euros de {d.parametro('anio-euros')}. Sin
            complemento a mínimos y sin viudedad.
          </li>
          <li>
            Parte imputable a la jubilación: la del último año con dato, constante. El mecanismo de
            equidad intergeneracional (MEI) no cuenta como cotización en la medida principal.
          </li>
          <li>
            Es un cálculo a {j.anioJubilacion - j.anioAlta} años con la legislación congelada: por
            eso las salidas del modelo tienen confianza {d.confianza}.
          </li>
        </ul>
        <DataTable
          titulo="Cociente a la jubilación con tres tipos de descuento y visto desde el inicio de la vida laboral"
          columnas={columnasDescuentos}
          filas={filasDescuentos}
          pie="Parte imputable a la jubilación, mortalidad del INE de la generación, sin viudedad ni complemento a mínimos."
        />
        <DataTable
          titulo="Con el MEI como cotización"
          columnas={columnasMei}
          filas={filasMei}
          pie="Parte imputable a la jubilación. El MEI se cuenta con el tipo vigente de cada año y solo en la parte de la cotización que corresponde a la jubilación."
        />
        <DataTable
          titulo={`Cohorte de ${String(ahora)} con otros crecimientos reales de los salarios`}
          columnas={columnasG}
          filas={filasG}
          pie="Cada fila tiene su propia carrera y su propia pensión inicial."
        />
        <SourceLine datos={j.datoResumen} titulo="Quien empieza a cotizar hoy" />
        <SourceLine
          datos={j.datoSensibilidad}
          titulo="Sensibilidad al crecimiento de los salarios"
        />
        <SourceLine datos={j.datosNormas} titulo="Base máxima y pensión máxima futuras" />
      </Collapsible>
    </section>
  );
}
