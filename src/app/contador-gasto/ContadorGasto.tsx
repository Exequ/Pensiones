import { Collapsible } from '../../components/Collapsible';
import { DataTable } from '../../components/DataTable';
import { Kicker } from '../../components/Kicker';
import { SourceLine } from '../../components/SourceLine';
import {
  eurosPorSegundo,
  etiquetaInicioDeMes,
  gastoDesdeInicioDeMes,
} from '../../engine/contador-gasto';
import { formatearEuros, formatearNumero } from '../../engine/formato';
import { datosContador, type Partida } from './datos-contador';
import { useAhora } from './useAhora';
import './ContadorGasto.css';

/**
 * Contador de gasto público de la portada (fase RCG, idea del usuario): lo gastado desde las 00:00 del
 * día 1 del mes en curso (hora de Madrid) en siete partidas, al ritmo del último año con dato de cada
 * una. Pensiones, Sanidad y Educación van siempre las primeras y a la vista, también en móvil.
 *
 * Accesibilidad: la cifra que cambia no la lee el lector de pantalla (`aria-hidden`, sin región
 * `aria-live`); al lado va el ritmo en texto estático. Se detiene con la pestaña oculta y con
 * movimiento reducido se actualiza cada diez segundos (`useAhora`). Texto sin cifras escritas a mano.
 */
function FilaPartida({ partida, ahora }: { readonly partida: Partida; readonly ahora: number }) {
  const ritmo = eurosPorSegundo(partida.gastoAnualMillones, partida.anio);
  const acumulado = gastoDesdeInicioDeMes(partida.gastoAnualMillones, partida.anio, ahora);
  return (
    <li className="contador-partida" data-partida={partida.id}>
      <h3 className="contador-nombre">{partida.nombre}</h3>
      <p className="contador-cifra" aria-hidden="true" data-contador={partida.id}>
        {formatearEuros(Math.floor(acumulado))}
      </p>
      <p className="contador-ritmo">
        {formatearNumero(ritmo, { decimales: 0 })} euros por segundo, al ritmo de {partida.anio}
      </p>
      <SourceLine datos={partida.datos} titulo={partida.nombre} />
    </li>
  );
}

export default function ContadorGasto() {
  const ahora = useAhora();
  const d = datosContador();
  const porId = (id: Partida['id']): Partida => {
    const p = d.partidas.find((x) => x.id === id);
    if (p === undefined) throw new Error(`Falta la partida «${id}»`);
    return p;
  };
  const defensa = porId('defensa');
  const transporte = porId('transporte');
  const idi = porId('idi');
  const pensiones = porId('pensiones');
  const provisionales = d.partidas.filter((p) => p.provisional);
  const filas = d.partidas.map((p) => ({
    partida: p.nombre,
    anio: String(p.anio),
    gasto: p.gastoAnualMillones,
    ritmo: eurosPorSegundo(p.gastoAnualMillones, p.anio),
  }));
  const mismoAnioOtan = d.otan.anio === defensa.anio;

  return (
    <section className="contador" aria-labelledby="contador-titulo">
      <Kicker>Gasto público</Kicker>
      <h2 id="contador-titulo" className="contador-titulo">
        Gasto público desde el {etiquetaInicioDeMes(ahora)}
      </h2>
      <p className="contador-entrada">
        Lo gastado desde la medianoche del primer día del mes, hora de Madrid, al ritmo del último
        año con dato de cada partida.
      </p>

      <ul className="contador-partidas">
        {d.partidas.map((p) => (
          <FilaPartida key={p.id} partida={p} ahora={ahora} />
        ))}
      </ul>

      <Collapsible titulo="Definiciones y límites" className="contador-desplegable">
        <h3>Cómo se calcula</h3>
        <p>
          El ritmo es el gasto anual de cada partida entre los segundos de su año. La cifra es ese
          ritmo por los segundos transcurridos desde la medianoche del primer día del mes en curso,
          hora de Madrid, con el cambio de hora contado como segundos reales. Vuelve a cero al
          empezar cada mes.
        </p>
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

        <h3>Sanidad y Educación</h3>
        <p>
          {d.definiciones.sanidad.texto} {d.definiciones.educacion.texto}
        </p>
        <p>
          Las dos son gasto de todas las Administraciones Públicas: el Estado, las comunidades
          autónomas, las corporaciones locales y la Seguridad Social.
        </p>
        <SourceLine
          datos={[
            d.definiciones.sanidad.dato,
            d.definiciones.educacion.dato,
            d.definiciones.subsectores.dato,
            d.definiciones.sector.dato,
          ]}
          titulo="Definiciones de Sanidad y Educación"
        />

        <h3>Defensa</h3>
        <p>{d.definiciones.defensa.texto}</p>
        {mismoAnioOtan ? (
          <p>
            Con la definición de la OTAN el gasto es{' '}
            {d.otan.millones > defensa.gastoAnualMillones ? 'más alto' : 'distinto'}: en{' '}
            {d.otan.anio} fue de {formatearNumero(d.otan.millones, { decimales: 0 })} millones de
            euros (estimación de la OTAN), frente a{' '}
            {formatearNumero(defensa.gastoAnualMillones, { decimales: 0 })} millones con la de la
            COFOG. {d.definiciones.otanPensiones.texto}
          </p>
        ) : null}
        <SourceLine
          datos={[d.definiciones.defensa.dato, d.otan.dato, d.definiciones.otanPensiones.dato]}
          titulo="Definiciones de Defensa"
        />

        <h3>Transporte</h3>
        <p>
          Se usa el grupo de transporte de la COFOG, que forma parte de la división de asuntos
          económicos, en lugar de «infraestructuras», que la COFOG no tiene como categoría.{' '}
          {d.definiciones.transporte.texto}
        </p>
        <SourceLine datos={transporte.datos} titulo="Definición de Transporte" />

        <h3>I+D</h3>
        <p>
          {`Suma de las subfunciones de I+D de la COFOG (${d.subfuncionesIdi.map((s) => s.codigo).join(', ')}), del año ${String(idi.anio)}.`}
        </p>
        <SourceLine datos={idi.datos} titulo="Definición de I+D" />

        <h3>Intereses de la deuda</h3>
        <p>{d.definiciones.deuda.texto}</p>
        <SourceLine
          datos={d.definiciones.deuda.dato}
          titulo="Definición de Intereses de la deuda"
        />
      </Collapsible>
    </section>
  );
}
