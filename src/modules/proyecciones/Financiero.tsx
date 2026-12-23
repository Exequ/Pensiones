import { useEffect, type RefObject } from 'react';
import { formatearPorcentaje } from '../../engine/formato';
import { datosFinanciero } from './datos-financiero';
import { NombreDelModelo } from './Comunes';
import { FinancieroCalibracion } from './FinancieroCalibracion';
import { FinancieroComoFunciona } from './FinancieroComoFunciona';
import { FinancieroContraste } from './FinancieroContraste';
import { FinancieroEscenarios, SelectorEscenario } from './FinancieroEscenarios';
import { FinancieroFondo } from './FinancieroFondo';
import { FinancieroGasto } from './FinancieroGasto';
import { FinancieroSaldos } from './FinancieroSaldos';
import { FinancieroSensibilidades } from './FinancieroSensibilidades';
import { MODELO } from './ids-datos';
import { APARTADOS, type IdFinanciero } from './apartados';
import { TextoDividido } from '../../components/TextoDividido';
import { irAEncabezado } from '../../components/anclas';

/**
 * Pestañas «Gasto» y «Saldos y Fondo» (M4) de la página «Proyecciones» (Fase 5-B2; partidas en dos en la
 * fase UX10). Se cargan bajo demanda (`lazy` en `Pagina.tsx`): arrastran la salida del modelo y los datos
 * observados con los que se compara. El escenario elegido es el mismo en las dos.
 */
export default function Financiero({
  parte,
  escenario,
  onEscenario,
  tituloEnfocadoRef,
}: {
  readonly parte: IdFinanciero;
  readonly escenario: string;
  readonly onEscenario: (id: string) => void;
  /** `id` del encabezado de la reserva que tenía el foco al llegar el bloque (`Pagina.tsx`). */
  readonly tituloEnfocadoRef?: RefObject<string | null>;
}) {
  const d = datosFinanciero(escenario);
  // Un encabezado de la reserva tenía el foco (el lector ha llegado con el índice o con un enlace, también
  // desde otra página): se devuelve al mismo del bloque y se vuelve a llevar a la vista, porque el
  // contenido recién llegado lo ha movido.
  useEffect(() => {
    const enfocado = tituloEnfocadoRef?.current ?? null;
    if (enfocado === null) return;
    if (tituloEnfocadoRef) tituloEnfocadoRef.current = null;
    irAEncabezado(enfocado);
  }, [tituloEnfocadoRef]);

  const g = formatearPorcentaje(d.escenario.g, { maxDecimales: 2 });
  const ipc = formatearPorcentaje(d.escenario.ipc, { maxDecimales: 2 });

  if (parte === 'saldos')
    return (
      <section className="seccion prosa" aria-labelledby={APARTADOS.saldos.destino}>
        <h2 id={APARTADOS.saldos.destino} tabIndex={-1}>
          {APARTADOS.saldos.titulo}
        </h2>
        <NombreDelModelo pestana="saldos" />
        <SelectorEscenario d={d} escenario={escenario} onCambio={onEscenario} />
        <FinancieroSaldos d={d} />
        <FinancieroFondo d={d} />
      </section>
    );
  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.financiero.destino}>
      <h2 id={APARTADOS.financiero.destino} tabIndex={-1}>
        {APARTADOS.financiero.titulo}
      </h2>
      <NombreDelModelo pestana="gasto" />
      <TextoDividido titulo="Qué escenarios hay" tipo="explicacion">
        El modelo {MODELO.m4} junta la población ({MODELO.m1}), los cotizantes y las bases de
        cotización ({MODELO.m2}) y las pensiones en vigor ({MODELO.m3}) para calcular el gasto en
        pensiones contributivas, las cotizaciones, el MEI, el saldo contributivo y otras medidas de
        saldo, el Fondo de Reserva y la financiación adicional. El escenario de referencia es el de
        los demás modelos (crecimiento real de los salarios del {g} e IPC del {ipc}, con la
        legislación congelada); el selector de más abajo permite ver otros cuatro escenarios de
        sensibilidad.
      </TextoDividido>
      <TextoDividido titulo="Qué significa que sea un cálculo propio" tipo="explicacion">
        La pensión media se muestra en euros constantes, y el gasto y los saldos, en porcentaje del
        PIB; los demás importes están en euros corrientes (con inflación). Donde existe, se muestra
        el histórico observado, con línea continua, y la proyección del modelo, con trazo
        discontinuo. Un cálculo propio no es una previsión: describe qué resultaría con esos
        supuestos.
      </TextoDividido>
      <FinancieroEscenarios d={d} escenario={escenario} onCambio={onEscenario} />
      <FinancieroSensibilidades d={d} />
      <FinancieroGasto d={d} />
      <FinancieroCalibracion d={d} />
      <FinancieroContraste d={d} />
      <FinancieroComoFunciona d={d} />
    </section>
  );
}
