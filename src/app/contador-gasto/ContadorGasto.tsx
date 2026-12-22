import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Collapsible } from '../../components/Collapsible';
import { DataTable } from '../../components/DataTable';
import { Kicker } from '../../components/Kicker';
import { SegmentedPills } from '../../components/SegmentedPills';
import {
  eurosPorSegundo,
  etiquetaInicioDePeriodo,
  etiquetaSelectorPeriodo,
  gastoDesdeInicioDePeriodo,
  largosDeBarra,
  leerPeriodo,
  type Periodo,
} from '../../engine/contador-gasto';
import { formatearEuros, formatearNumero } from '../../engine/formato';
import { datosContador, type Partida } from './datos-contador';
import { FuentesCortas } from './FuentesCortas';
import { GraficoAcumulado } from './GraficoAcumulado';
import { NotaFuentes } from './NotaFuentes';
import { Rodillo } from './Rodillo';
import { useAhora } from './useAhora';
import './ContadorGasto.css';

/** Parámetro de la dirección con el periodo elegido (`anio` o `mes`); sin él vale `anio`. */
export const PARAMETRO_PERIODO = 'p';

/**
 * Contador de gasto público de la portada (fase RCG, idea del usuario): lo gastado desde las 00:00 del
 * 1 de enero del año en curso o del día 1 del mes en curso (hora de Madrid, a elegir; fase RCG3) en
 * cinco partidas, al ritmo del último año con dato de cada una. Pensiones, Sanidad y Educación van
 * siempre las primeras y a la vista, también en móvil. Cada partida es una barra, proporcional a la mayor,
 * con su cifra (fase UX4); las fuentes van juntas debajo y el gráfico del gasto acumulado del año, plegado.
 *
 * Accesibilidad: la cifra que cambia no la lee el lector de pantalla (`aria-hidden`, sin región
 * `aria-live`); en su lugar lee la cifra que había al abrir la página, en un texto que no se ve y no
 * cambia (fase AX1), y el ritmo. Se actualiza cada dos segundos con los dígitos
 * rodando (`Rodillo`); se detiene con la pestaña oculta (al volver salta al valor actual sin animar) y
 * con movimiento reducido cambia directo cada diez segundos (`useAhora`). Un botón lo pausa y lo reanuda
 * (fase RA5b; WCAG 2.2.2, «Poner en pausa, detener, ocultar»). Texto sin cifras escritas a mano.
 */
function FilaPartida({
  partida,
  periodo,
  ahora,
  alAbrir,
  animar,
  largo,
}: {
  readonly partida: Partida;
  readonly periodo: Periodo;
  readonly ahora: number;
  /** Instante en que se abrió la página: el de la cifra que lee el lector de pantalla. */
  readonly alAbrir: number;
  readonly animar: boolean;
  /** Largo de la barra, en tanto por ciento de la mayor. */
  readonly largo: number;
}) {
  const ritmo = eurosPorSegundo(partida.gastoAnualMillones, partida.anio);
  const acumulado = gastoDesdeInicioDePeriodo(
    periodo,
    partida.gastoAnualMillones,
    partida.anio,
    ahora,
  );
  return (
    <li className="contador-partida" data-partida={partida.id}>
      <h3 className="contador-nombre">{partida.nombre}</h3>
      <Rodillo
        className="contador-cifra"
        aria-hidden="true"
        data-contador={partida.id}
        texto={formatearEuros(Math.floor(acumulado))}
        animar={animar}
      />
      <p className="visualmente-oculto contador-al-abrir">
        Al abrir la página:{' '}
        {formatearEuros(
          Math.floor(
            gastoDesdeInicioDePeriodo(periodo, partida.gastoAnualMillones, partida.anio, alAbrir),
          ),
        )}
      </p>
      <svg className="contador-barra" aria-hidden="true" focusable="false">
        <rect width={`${largo.toFixed(2)}%`} height="100%" />
      </svg>
      <p className="contador-ritmo">
        {formatearNumero(ritmo, { decimales: 0 })} euros por segundo, al ritmo de {partida.anio}
      </p>
    </li>
  );
}

export default function ContadorGasto() {
  const [pausado, setPausado] = useState(false);
  const { ahora, animar } = useAhora(pausado);
  const [alAbrir] = useState(() => Date.now());
  const [parametros, setParametros] = useSearchParams();
  const periodo = leerPeriodo(parametros.get(PARAMETRO_PERIODO));
  const elegir = (nuevo: Periodo): void => {
    const siguientes = new URLSearchParams(parametros);
    siguientes.set(PARAMETRO_PERIODO, nuevo);
    setParametros(siguientes, { replace: true });
  };
  const d = datosContador();
  const porId = (id: Partida['id']): Partida => {
    const p = d.partidas.find((x) => x.id === id);
    if (p === undefined) throw new Error(`Falta la partida «${id}»`);
    return p;
  };
  const defensa = porId('defensa');
  const pensiones = porId('pensiones');
  const provisionales = d.partidas.filter((p) => p.provisional);
  const filas = d.partidas.map((p) => ({
    partida: p.nombre,
    anio: String(p.anio),
    gasto: p.gastoAnualMillones,
    ritmo: eurosPorSegundo(p.gastoAnualMillones, p.anio),
  }));
  const mismoAnioOtan = d.otan.anio === defensa.anio;
  const inicio = etiquetaInicioDePeriodo(periodo, ahora);
  const largos = largosDeBarra(
    d.partidas.map((p) => eurosPorSegundo(p.gastoAnualMillones, p.anio)),
  );

  return (
    <section className="contador" aria-labelledby="contador-titulo">
      <Kicker>Gasto público</Kicker>
      <h2 id="contador-titulo" className="contador-titulo">
        Gasto público desde el {inicio}
      </h2>
      <p className="contador-entrada">
        Lo gastado desde la medianoche del {inicio}, hora de Madrid, al ritmo del último año con
        dato de cada partida.
      </p>

      <div className="contador-mandos">
        <SegmentedPills<Periodo>
          leyenda="Periodo del contador"
          ocultarLeyenda
          opciones={(['anio', 'mes'] as const).map((valor) => ({
            valor,
            etiqueta: etiquetaSelectorPeriodo(valor, ahora),
          }))}
          valor={periodo}
          onCambio={elegir}
        />
        <button
          type="button"
          className="contador-pausa"
          onClick={() => {
            setPausado((p) => !p);
          }}
        >
          {pausado ? 'Reanudar el contador' : 'Pausar el contador'}
        </button>
      </div>

      <ul className="contador-partidas">
        {d.partidas.map((p, i) => (
          <FilaPartida
            key={p.id}
            partida={p}
            periodo={periodo}
            ahora={ahora}
            alAbrir={alAbrir}
            animar={animar}
            largo={largos[i] ?? 0}
          />
        ))}
      </ul>

      <p className="contador-fuente">
        <NotaFuentes partidas={d.partidas} primera />
      </p>

      <Collapsible titulo="Ver el gráfico del año" className="contador-grafico">
        <GraficoAcumulado partidas={d.partidas} ahora={ahora} />
      </Collapsible>

      <Collapsible titulo="Definiciones y límites" className="contador-desplegable">
        <h3>Cómo se calcula</h3>
        <DataTable
          titulo="Gasto anual y ritmo de cada partida"
          columnas={[
            { clave: 'partida', titulo: 'Partida' },
            { clave: 'anio', titulo: 'Año del dato' },
            {
              clave: 'gasto',
              titulo: 'Gasto anual (millones de euros)',
              tipo: 'numero',
              decimales: 0,
            },
            { clave: 'ritmo', titulo: 'Euros por segundo', tipo: 'numero', decimales: 0 },
          ]}
          filas={filas}
        />
        {provisionales.length > 0 ? (
          <p>
            En {provisionales.map((p) => p.nombre).join(', ')}, Eurostat marca el último año como
            provisional.
          </p>
        ) : null}
        <p>
          Sanidad, Educación, Transporte y Defensa son gasto de todas las Administraciones Públicas:
          el Estado, las comunidades autónomas, las corporaciones locales y la Seguridad Social.
        </p>

        <h3>Pensiones</h3>
        <p>
          Suma de las pensiones contributivas de la Seguridad Social, su complemento a mínimos, las
          pensiones de Clases Pasivas y las pensiones no contributivas, según las obligaciones
          reconocidas en {pensiones.anio}. Quedan fuera la incapacidad temporal y las demás
          prestaciones que no son pensiones.
        </p>
        <DataTable
          titulo={`Pensiones: componentes del gasto de ${String(pensiones.anio)}`}
          columnas={[
            { clave: 'componente', titulo: 'Componente' },
            { clave: 'millones', titulo: 'Millones de euros', tipo: 'numero', decimales: 0 },
          ]}
          filas={d.componentesPensiones.map((c) => ({
            componente: c.nombre,
            millones: c.millones,
          }))}
        />
        <p>
          No se suman las transferencias del Estado a la Seguridad Social: financian este gasto y no
          son un gasto más, así que sumarlas lo contaría dos veces.
        </p>

        <h3>Sanidad</h3>
        <p>Gasto relacionado con la sanidad.</p>

        <h3>Educación</h3>
        <p>Gasto relacionado con la educación.</p>

        <h3>Transporte</h3>
        <p>Gasto relacionado con el transporte.</p>

        <h3>Defensa</h3>
        <p>Gasto relacionado con la defensa.</p>
        {mismoAnioOtan ? (
          <p>
            La definición de la COFOG da un gasto{' '}
            {d.otan.millones > defensa.gastoAnualMillones ? 'más bajo' : 'distinto'} que la de la
            Organización del Tratado del Atlántico Norte (OTAN): en {d.otan.anio} la OTAN estimó{' '}
            {formatearNumero(d.otan.millones, { decimales: 0 })} millones de euros, frente a{' '}
            {formatearNumero(defensa.gastoAnualMillones, { decimales: 0 })} millones con la COFOG.{' '}
            {d.definiciones.otanPensiones.texto}
          </p>
        ) : null}
        <p className="contador-fuente">
          Fuente: <FuentesCortas fuentes={[d.fuenteOtan]} />
        </p>
      </Collapsible>
    </section>
  );
}
