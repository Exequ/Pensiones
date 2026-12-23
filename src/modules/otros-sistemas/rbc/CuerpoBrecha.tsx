import { titularPuestoEspana } from '../titulares-paises';
import { useMemo } from 'react';
import { puntosAPorcentaje } from '../../historico/formatos';
import { Collapsible } from '../../../components/Collapsible';
import { DataTable, type Columna } from '../../../components/DataTable';
import { SourceLine } from '../../../components/SourceLine';
import { resumenCobertura } from '../../../engine/brecha-comparada';
import { formatearNumero, formatearPorcentaje, unirConY } from '../../../engine/formato';
import { GraficoBarrasPaises } from '../GraficoPaises';
import { CODIGO_ESPANA, nombrePais } from '../paises';
import { datosBrechaComparada } from './datos-brecha';
import { PERIMETRO_TEXTO } from './texto';

type Fila = Record<string, string | number | null>;

const pct = (fraccion: number) => formatearPorcentaje(fraccion, { decimales: 1 });
const pctPib = (fraccion: number) => formatearPorcentaje(fraccion, { decimales: 2 });
const millones = (valor: number) => formatearNumero(valor, { decimales: 0 });
const puntos = (valor: number) => formatearPorcentaje(valor / 100, { decimales: 1 });

const COLUMNAS_PAISES: readonly Columna<Fila>[] = [
  { clave: 'pais', titulo: 'País y año' },
  { clave: 'cotizaciones', titulo: 'Cotizaciones', tipo: 'numero', decimales: 0 },
  { clave: 'gasto', titulo: 'Gasto', tipo: 'numero', decimales: 0 },
  { clave: 'cobertura', titulo: 'Parte pagada', tipo: 'porcentaje', decimales: 1 },
  { clave: 'brechaPib', titulo: 'Diferencia (% PIB)', tipo: 'porcentaje', decimales: 2 },
];

const COLUMNAS_VARIANTES: readonly Columna<Fila>[] = [
  { clave: 'pais', titulo: 'País' },
  { clave: 'variante', titulo: 'Delimitación' },
  { clave: 'cobertura', titulo: 'Parte pagada', tipo: 'porcentaje', decimales: 1 },
  { clave: 'brechaPib', titulo: 'Diferencia (% PIB)', tipo: 'porcentaje', decimales: 2 },
];

const columnasAgeing = (inicio: string, fin: string): readonly Columna<Fila>[] => [
  { clave: 'pais', titulo: 'País' },
  { clave: 'inicio', titulo: `${inicio} (% del PIB)`, tipo: 'numero', decimales: 1 },
  { clave: 'fin', titulo: `${fin} (% del PIB)`, tipo: 'numero', decimales: 1 },
  {
    clave: 'cambio',
    titulo: 'Cambio (puntos)',
    tipo: 'numero',
    decimales: 1,
    conSigno: true,
  },
];

const columnasSaldo = (inicio: string, fin: string): readonly Columna<Fila>[] => [
  { clave: 'pais', titulo: 'País' },
  {
    clave: 'inicio',
    titulo: `Saldo en ${inicio} (% del PIB)`,
    tipo: 'numero',
    decimales: 1,
    conSigno: true,
  },
  {
    clave: 'fin',
    titulo: `Saldo en ${fin} (% del PIB)`,
    tipo: 'numero',
    decimales: 1,
    conSigno: true,
  },
];

const TITULO_GRAFICO = 'Parte del gasto contributivo pagada con cotizaciones, último año publicado';
const TITULO_TABLA = 'Cotizaciones, gasto contributivo y diferencia por país';
const tituloAgeing = (inicio: string, fin: string) =>
  `Gasto en pensiones en ${inicio} y en ${fin} según la Comisión Europea`;
const TITULO_SALDO = 'Saldo del sistema de pensiones según la Comisión Europea';

/** Cuerpo del apartado de la fase RBC (se carga al acercarse a él en la página). */
export default function CuerpoBrecha() {
  const d = datosBrechaComparada();
  const r = useMemo(() => resumenCobertura(d.filas, CODIGO_ESPANA), [d]);
  const espana = r.referencia;
  const menor = r.resto[0];
  const mayor = r.resto.at(-1);
  if (menor === undefined || mayor === undefined) throw new Error('Faltan países que comparar');
  const porBrecha = [...r.resto].sort((a, b) => a.brechaPib - b.brechaPib);
  const brechaMenor = porBrecha[0];
  const brechaMayor = porBrecha.at(-1);
  if (brechaMenor === undefined || brechaMayor === undefined) throw new Error('Faltan países');
  const otrosAnios = d.filas.filter((f) => f.anio !== espana.anio);
  const ageingOrden = [...d.ageing].sort((a, b) => b.cambio - a.cambio);
  const ageingEspana = d.ageing.find((a) => a.pais === CODIGO_ESPANA);
  if (ageingEspana === undefined) throw new Error('Falta España en el Ageing Report');
  const posicionAgeing = ageingOrden.findIndex((a) => a.pais === CODIGO_ESPANA) + 1;
  const v = (id: string) => millones(Math.abs(d.valor(id)));
  const { inicio, fin } = d.aniosAgeing;
  const TITULO_AGEING = tituloAgeing(inicio, fin);
  const saldoItalia = d.valor('it-saldo-publicado-2024');
  const saldoPortugal = d.valor('pt-saldo-previsional-publicado-2025');

  const filasTabla: Fila[] = d.filas.map((f) => ({
    pais: `${nombrePais(f.pais)}, ${String(f.anio)}`,
    cotizaciones: f.cotizaciones,
    gasto: f.gasto,
    cobertura: f.cobertura,
    brechaPib: f.brechaPib,
  }));
  const monedaEspana = d.filas.find((f) => f.pais === CODIGO_ESPANA)?.moneda ?? '';
  const otrasMonedas = d.filas.filter((f) => f.moneda !== monedaEspana);
  const pieTabla = `Cotizaciones y gasto en ${monedaEspana}${otrasMonedas
    .map((f) => `; ${nombrePais(f.pais)}, en ${f.moneda}`)
    .join('')}.`;
  const datosTodos = d.filas.flatMap((f) => f.datos);

  return (
    <div className="sistemas-brecha">
      <p>
        En España, las cotizaciones pagan el {pct(espana.cobertura)} del gasto contributivo
        {r.posicion === 1 ? ', la parte más baja de los países comparados' : ''}; en los demás,
        entre el {pct(menor.cobertura)} ({nombrePais(menor.pais)}) y el {pct(mayor.cobertura)} (
        {nombrePais(mayor.pais)}). Lo que falta es el {pctPib(espana.brechaPib)} del PIB en España y
        entre el {pctPib(brechaMenor.brechaPib)} y el {pctPib(brechaMayor.brechaPib)} en el resto.
      </p>
      <p className="hist-aviso">
        Cada país delimita sus cuentas de otra forma: el perímetro de cada uno está en «Qué entra en
        cada país».
        {otrosAnios.length > 0
          ? ` ${unirConY(otrosAnios.map((f) => nombrePais(f.pais)))}: último año publicado, ${unirConY(
              [...new Set(otrosAnios.map((f) => String(f.anio)))],
            )}.`
          : ''}
      </p>
      <GraficoBarrasPaises
        titulo={TITULO_GRAFICO}
        titular={titularPuestoEspana(
          (v) => `Las cotizaciones pagan el ${v} de las prestaciones contributivas en España`,
          d.filas.map((f) => ({ pais: f.pais, valor: f.cobertura * 100 })),
          puntosAPorcentaje,
          'porcentaje',
        )}
        tipos={['calculo']}
        descripcion="Cotizaciones entre gasto en prestaciones contributivas, en porcentaje. Cálculo de la web con las cuentas de cada país."
        unidadEje="% del gasto contributivo"
        decimales={1}
        fuentes={datosTodos}
        valores={d.filas.map((f) => ({ pais: f.pais, valor: f.cobertura * 100 }))}
        valorEspana={espana.cobertura * 100}
        tituloDiferencia="Diferencia con España (puntos)"
        comoLeerlo={
          <>
            <p>
              Cada barra es la parte del gasto en prestaciones contributivas que pagan las
              cotizaciones del mismo año. Por debajo de cien, el resto lo pone otra fuente de
              ingresos: el Estado, los fondos de reserva u otros recursos del sistema.
            </p>
            <p>
              El gasto se delimita como en España: prestaciones a las que dan derecho las
              cotizaciones, sin los suplementos hasta la pensión mínima según los ingresos y sin
              gastos de administración. Lo que cambia en cada país está en «Qué entra en cada país».
            </p>
          </>
        }
      />
      <DataTable
        titulo={TITULO_TABLA}
        columnas={COLUMNAS_PAISES}
        filas={filasTabla}
        pie={pieTabla}
      />
      <SourceLine datos={datosTodos} titulo={TITULO_TABLA} />

      <h3>Cómo se ajusta cada sistema</h3>
      <p>Cada sistema tiene sus reglas para ajustar pensiones, edad o cotizaciones.</p>
      <ul>
        {d.mecanismos.map((m) => (
          <li key={m.pais}>
            <strong>{nombrePais(m.pais)}.</strong> {m.frases.map((f) => String(f.valor)).join(' ')}{' '}
            <SourceLine
              datos={m.frases.map((f) => f.dato)}
              titulo={`Cómo se ajusta el sistema de ${nombrePais(m.pais)}`}
            />
          </li>
        ))}
      </ul>

      <h3>{TITULO_AGEING}</h3>
      <p>
        Según la Comisión Europea, con la legislación de su informe el gasto en pensiones de España
        pasa del {puntos(ageingEspana.gasto2022)} del PIB en {inicio} al{' '}
        {puntos(ageingEspana.gasto2050)} en {fin}
        {posicionAgeing === 1 ? ', el mayor aumento de los países comparados' : ''}.
      </p>
      <DataTable
        titulo={TITULO_AGEING}
        columnas={columnasAgeing(inicio, fin)}
        filas={d.ageing.map((a) => ({
          pais: nombrePais(a.pais),
          inicio: a.gasto2022,
          fin: a.gasto2050,
          cambio: a.cambio,
        }))}
        pie={`El año ${fin} es una proyección con la legislación vigente cuando se hizo el informe, no un dato observado. Gasto público bruto en pensiones, contributivas y no contributivas.`}
      />
      <SourceLine datos={d.ageing.flatMap((a) => a.datos.slice(0, 2))} titulo={TITULO_AGEING} />

      <Collapsible titulo="Qué entra en cada país" tipo="definiciones">
        {d.filas.map((f) => (
          <p key={f.pais}>
            <strong>{nombrePais(f.pais)}.</strong> {PERIMETRO_TEXTO[f.pais]}
          </p>
        ))}
        <h4>Otras delimitaciones</h4>
        <DataTable
          titulo="Resultado con otras delimitaciones"
          columnas={COLUMNAS_VARIANTES}
          filas={d.variantes.map((x) => ({
            pais: nombrePais(x.pais),
            variante: x.variante,
            cobertura: x.fila.cobertura,
            brechaPib: x.fila.brechaPib,
          }))}
        />
        <SourceLine
          datos={d.variantes.flatMap((x) => x.datos)}
          titulo="Resultado con otras delimitaciones"
        />
        <h4>Lo que publica cada fuente</h4>
        <p>
          Según Itinerari Previdenziali, en Italia las cotizaciones quedaron{' '}
          {v('it-saldo-publicado-2024')} millones de euros{' '}
          {saldoItalia < 0 ? 'por debajo' : 'por encima'} del gasto en pensiones en{' '}
          {d.cifra('it-saldo-publicado-2024').periodo}. Su gasto incluye las integraciones al mínimo
          ({v('it-integraciones-minimo-2024')} millones) y las maggiorazioni sociali (
          {v('it-maggiorazioni-2024')} millones), que el cálculo de arriba quita, como quita el
          complemento a mínimos en España, y la aportación de la GIAS a las pensiones de los
          funcionarios ({v('it-gias-funcionarios-2024')} millones), que mantiene, como mantiene
          todas las pensiones de Clases Pasivas. Sus cotizaciones no cuentan la aportación del
          Estado como empleador de los funcionarios ({v('it-contributo-stato-2024')} millones).
        </p>
        <p>
          Según el Conselho das Finanças Públicas, el sistema contributivo de la Seguridad Social
          portuguesa tuvo en {d.cifra('pt-saldo-previsional-publicado-2025').periodo} un{' '}
          {saldoPortugal < 0 ? 'déficit' : 'superávit'} de{' '}
          {v('pt-saldo-previsional-publicado-2025')} millones de euros, con rendimientos y otros
          ingresos además de las cotizaciones, y la caja de los funcionarios, cerrada a nuevas
          altas, recibió {v('pt-cga-aportacion-estado-2025')} millones del presupuesto del Estado
          para su equilibrio.
        </p>
        <p>
          Según los Servicios Científicos del Bundestag, las subvenciones federales al seguro
          general de pensiones fueron de {v('de-wd-subvenciones-2025')} millones de euros en{' '}
          {d.cifra('de-wd-subvenciones-2025').periodo}, entre su estimación de las prestaciones sin
          cotización detrás en la delimitación estricta ({v('de-wd-nbl-estricta-2025')} millones) y
          en la amplia ({v('de-wd-nbl-amplia-2025')} millones). Las cotizaciones alemanas incluyen
          las que paga el Estado federal por la crianza de hijos (
          {v('de-cotizacion-federal-crianza-2025')} millones).
        </p>
        <p>
          Según la Agencia sueca de pensiones, la cotización general de los trabajadores se compensa
          con una deducción en el impuesto, de modo que en la práctica la financia el Estado, y la
          diferencia entre cotizaciones y pagos la cubren los fondos de reserva del propio sistema.
          Las cotizaciones suecas incluyen {v('se-cotizacion-estatal-2025')} millones de coronas que
          paga el Estado por prestaciones y periodos sin salario.
        </p>
        <SourceLine
          datos={[
            'it-saldo-publicado-2024',
            'pt-saldo-previsional-publicado-2025',
            'pt-cga-aportacion-estado-2025',
            'de-wd-subvenciones-2025',
            'de-wd-nbl-estricta-2025',
            'de-wd-nbl-amplia-2025',
            'se-cotizacion-general-compensada',
            'se-fondos-ap',
          ].map((id) => d.cifra(id).dato)}
          titulo="Lo que publica cada fuente"
        />
        <h4>{TITULO_SALDO}</h4>
        <p>
          La Comisión Europea calcula un saldo del sistema que cuenta como ingresos las aportaciones
          del Estado que cada país asigna por ley a su sistema; en España, el{' '}
          {puntos(Number(d.aportacionEstadoEspana.valor))} del PIB en{' '}
          {d.aportacionEstadoEspana.periodo}, con las transferencias para Clases Pasivas. Por eso,
          en esa medida, el déficit de España es menor que la diferencia calculada arriba.
        </p>
        <DataTable
          titulo={TITULO_SALDO}
          columnas={columnasSaldo(inicio, fin)}
          filas={d.ageing.map((a) => ({
            pais: nombrePais(a.pais),
            inicio: a.saldo2022,
            fin: a.saldo2050,
          }))}
        />
        <SourceLine
          datos={[...d.ageing.flatMap((a) => a.datos.slice(2)), d.aportacionEstadoEspana.dato]}
          titulo={TITULO_SALDO}
        />
      </Collapsible>
    </div>
  );
}
