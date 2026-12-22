import { formatearNumero } from '../../../engine/formato';
import { titularPasan } from '../../../engine/titulares';
import { useState } from 'react';
import { DataTable, type Columna } from '../../../components/DataTable';
import { DefinitionById } from '../../../components/DefinitionById';
import { SegmentedPills } from '../../../components/SegmentedPills';
import { SourceLine } from '../../../components/SourceLine';
import type { PuntoAnual } from '../../../engine/series-historicas';
import { GraficoSeries } from '../../historico/GraficoSeries';
import { entero } from '../../historico/formatos';
import { datosR14 } from './datos-r14';
import { fuentesDefinicionR14 } from './fuentes-r14';
import { BloqueDefiniciones } from '../../historico/BloqueDefiniciones';
import { Collapsible } from '../../../components/Collapsible';

const GRUPOS = [
  { valor: 'espanola', etiqueta: 'Nacionalidad española' },
  { valor: 'resto', etiqueta: 'Resto de afiliados' },
] as const;
type Grupo = (typeof GRUPOS)[number]['valor'];

type FilaTabla = {
  anio: string;
  afiliados: number;
  poblacion: number;
  tasa: number;
  variacion: number | null;
  efectoPoblacion: number | null;
  efectoTasa: number | null;
};

const COLUMNAS_NIVEL: readonly Columna<FilaTabla>[] = [
  { clave: 'anio', titulo: 'Año' },
  { clave: 'afiliados', titulo: 'Afiliados medios', tipo: 'numero', decimales: 0 },
  { clave: 'poblacion', titulo: 'Población a uno de julio', tipo: 'numero', decimales: 0 },
  { clave: 'tasa', titulo: 'Tasa de afiliación', tipo: 'porcentaje', decimales: 1 },
];

const COLUMNAS_VARIACION: readonly Columna<FilaTabla>[] = [
  { clave: 'anio', titulo: 'Año' },
  {
    clave: 'variacion',
    titulo: 'Variación de los afiliados',
    tipo: 'numero',
    decimales: 0,
    conSigno: true,
  },
  {
    clave: 'efectoPoblacion',
    titulo: 'Parte por la población',
    tipo: 'numero',
    decimales: 0,
    conSigno: true,
  },
  {
    clave: 'efectoTasa',
    titulo: 'Parte por la tasa',
    tipo: 'numero',
    decimales: 0,
    conSigno: true,
  },
];

/** Afiliados medios por nacionalidad, aportación de cada grupo y descomposición «población × tasa». */
export default function CuerpoNacionalidad() {
  const { nacionalidad: n, poblacion: p } = datosR14();
  const [grupo, setGrupo] = useState<Grupo>('espanola');
  const serie = (f: (x: (typeof n.filas)[number]) => number | null): PuntoAnual[] =>
    n.filas.flatMap((x) => {
      const v = f(x);
      return v === null ? [] : [{ anio: x.anio, valor: v }];
    });
  const enMillones = (v: number) => formatearNumero(v / 1_000_000, { decimales: 1 });
  const titularNivel = titularPasan(
    { nombre: 'los afiliados de nacionalidad española', puntos: serie((x) => x.espanola) },
    { nombre: 'el resto', puntos: serie((x) => x.resto) },
    enMillones,
    'millones',
  );
  const primera = n.filas[0];
  const ultima = n.filas.at(-1);
  const [varEspanola, varResto] = [ultima?.variacionEspanola ?? 0, ultima?.variacionResto ?? 0];
  const titularAportacion =
    ultima === undefined || varEspanola <= 0 || varResto <= 0
      ? undefined
      : `En ${String(ultima.anio)}, los afiliados de nacionalidad española aumentan en ${formatearNumero(varEspanola / 1000, { decimales: 0 })} mil y el resto, en ${formatearNumero(varResto / 1000, { decimales: 0 })} mil`;
  const fuentesNac = [n.total.dato, n.espanola.dato, ...n.notas.slice(0, 2)];
  const descomposicion = grupo === 'espanola' ? p.descomposicionEspanola : p.descomposicionResto;
  const filasTabla: FilaTabla[] = descomposicion.map((f) => ({
    anio: String(f.anio),
    afiliados: f.afiliados,
    poblacion: f.poblacion,
    tasa: f.tasa,
    variacion: f.variacion,
    efectoPoblacion: f.efectoPoblacion,
    efectoTasa: f.efectoTasa,
  }));
  const rotuloGrupo = GRUPOS.find((g) => g.valor === grupo)?.etiqueta.toLowerCase() ?? grupo;
  const tituloNivel = `Afiliados, población y tasa de afiliación: ${rotuloGrupo}`;
  const tituloTabla = `Variación de los afiliados por población y por tasa: ${rotuloGrupo}`;
  const fuentesTabla = [
    grupo === 'espanola' ? n.espanola.dato : n.total.dato,
    ...(grupo === 'espanola' ? [] : [n.espanola.dato]),
    grupo === 'espanola' ? p.espanola.dato : p.extranjera.dato,
  ];

  return (
    <>
      <div className="paneles-graficos">
        <GraficoSeries
          titulo="Afiliados medios anuales de nacionalidad española y resto de afiliados"
          titular={titularNivel}
          tipos={['observado', 'calculo']}
          descripcion="Media de los doce meses de cada año de los afiliados medios en alta laboral, tabla de afiliados por país de nacionalidad de la Seguridad Social. El resto es el total menos los de nacionalidad española. Unidad: millones de afiliados."
          series={[
            {
              clave: 'espanola',
              color: 'cotizaciones',
              etiqueta: 'Nacionalidad española',
              puntos: serie((x) => x.espanola),
            },
            {
              clave: 'resto',
              etiqueta: 'Resto',
              puntos: serie((x) => x.resto),
              color: 'cotizaciones-medio',
            },
          ]}
          unidadEje="Millones de afiliados"
          divisorEje={1_000_000}
          decimalesEje={0}
          fuentes={fuentesNac}
          nota={
            <p>
              Afiliados medios: situaciones de alta, no personas ni cotizantes efectivos. El resto
              incluye otras nacionalidades, apátridas y afiliados cuya nacionalidad no consta
              (detalle en «Fuentes»).
            </p>
          }
          comoLeerlo={
            primera && ultima ? (
              <p>
                Entre {primera.anio} y {ultima.anio}, los afiliados medios de nacionalidad española
                pasan de {entero(primera.espanola)} a {entero(ultima.espanola)} y el resto, de{' '}
                {entero(primera.resto)} a {entero(ultima.resto)}. La nacionalidad es la que consta
                en la afiliación: quien adquiere la nacionalidad española pasa de un grupo al otro.
              </p>
            ) : (
              <p>Sin datos.</p>
            )
          }
        />
        <GraficoSeries
          titulo="Aportación de cada grupo a la variación anual de los afiliados medios"
          titular={titularAportacion}
          tipos={['calculo']}
          descripcion="Variación de un año al siguiente de los afiliados medios de nacionalidad española y del resto; las dos suman la variación del total. Cálculo de la web. Unidad: miles de afiliados."
          tipo="barras-agrupadas"
          series={[
            {
              clave: 'espanola',
              color: 'cotizaciones',
              etiqueta: 'Nacionalidad española',
              puntos: serie((x) => x.variacionEspanola),
            },
            {
              clave: 'resto',
              etiqueta: 'Resto',
              puntos: serie((x) => x.variacionResto),
              color: 'cotizaciones-medio',
            },
          ]}
          unidadEje="Miles de afiliados"
          divisorEje={1000}
          fuentes={fuentesNac}
          comoLeerlo={
            <p>
              Cada par de barras reparte la variación del total de afiliados medios de un año entre
              los dos grupos. Es un reparto por nacionalidad; otros cortes (edad, sexo o régimen)
              reparten la misma variación de otra manera y no se suman con este. La adquisición de
              la nacionalidad pasa afiliados de un grupo a otro sin que cambie el total.
            </p>
          }
        />
      </div>
      <BloqueDefiniciones>
        <DefinitionById id="aportacion-por-nacionalidad" fuentes={fuentesDefinicionR14} />
      </BloqueDefiniciones>

      <h3>Población y tasa de afiliación</h3>
      <p>
        La variación de los afiliados de cada grupo se reparte entre el cambio de su población
        residente y el cambio de su tasa de afiliación (afiliados entre población).
      </p>
      <p>Población de dieciséis a sesenta y cuatro años.</p>
      <Collapsible titulo="Qué población se usa" tipo="metodo">
        <p>
          La población es la del INE a uno de julio, en edad de trabajar, de modo que el
          envejecimiento no entra en la tasa. La tabla combina dos fuentes con definiciones
          distintas; la definición recoge sus límites.
        </p>
      </Collapsible>
      <div className="hist-selector">
        <SegmentedPills
          leyenda="Grupo"
          opciones={GRUPOS.map((g) => ({ valor: g.valor, etiqueta: g.etiqueta }))}
          valor={grupo}
          onCambio={setGrupo}
        />
      </div>
      <DataTable titulo={tituloNivel} columnas={COLUMNAS_NIVEL} filas={filasTabla} />
      <SourceLine datos={fuentesTabla} titulo={tituloNivel} />
      <DataTable
        titulo={tituloTabla}
        columnas={COLUMNAS_VARIACION}
        filas={filasTabla.filter((f) => f.variacion !== null)}
      />
      <SourceLine datos={fuentesTabla} titulo={tituloTabla} />
      <BloqueDefiniciones>
        <DefinitionById id="descomposicion-poblacion-por-tasa" fuentes={fuentesDefinicionR14} />
      </BloqueDefiniciones>

      <h3>Afiliados y cotizantes</h3>
      <p>Los afiliados de este apartado no son cotizantes efectivos.</p>
      <Collapsible titulo="Qué cuenta la estadística de bases" tipo="limites">
        <p>
          La estadística de bases de cotización del Régimen General de la Seguridad Social cuenta
          como cotizantes a las personas que han cotizado al menos un día del mes, y clasifica las
          bases medias por tipo de contrato y por jornada completa o parcial. Las fuentes de esta
          página no desglosan los afiliados por contrato ni por jornada.
        </p>
      </Collapsible>
      <SourceLine datos={n.notas.slice(2)} titulo="Afiliados y cotizantes" />
    </>
  );
}
