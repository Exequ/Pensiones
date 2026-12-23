import { useEffect, useState, type RefObject } from 'react';
import { formatearPorcentaje } from '../../engine/formato';
import { datosFinanciero } from './datos-financiero';
import { NombreDelModelo } from './Comunes';
import { FinancieroCalibracion } from './FinancieroCalibracion';
import { FinancieroComoFunciona } from './FinancieroComoFunciona';
import { FinancieroContraste } from './FinancieroContraste';
import { FinancieroEscenarios } from './FinancieroEscenarios';
import { FinancieroFondo } from './FinancieroFondo';
import { FinancieroGasto } from './FinancieroGasto';
import { FinancieroSaldos } from './FinancieroSaldos';
import { FinancieroSensibilidades } from './FinancieroSensibilidades';
import { MODELO } from './ids-datos';
import { ANCLA_FINANCIERO, ESCENARIO_BASE } from './ids-financiero';
import { APARTADOS } from './apartados';
import { TextoDividido } from '../../components/TextoDividido';
import { irAEncabezado } from '../../components/anclas';

/**
 * Pestaña «Gasto y saldos» (M4) de la página «Proyecciones» (Fase 5-B2). Se carga bajo demanda
 * (`lazy` en `Pagina.tsx`): arrastra la salida del modelo y los datos observados con los que se compara.
 */
export default function Financiero({
  tituloEnfocadoRef,
}: {
  /** `id` del encabezado de la reserva que tenía el foco al llegar el bloque (`Pagina.tsx`). */
  readonly tituloEnfocadoRef?: RefObject<string | null>;
}) {
  const [escenario, setEscenario] = useState<string>(ESCENARIO_BASE);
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

  return (
    <section className="seccion prosa" aria-labelledby={ANCLA_FINANCIERO}>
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
      <FinancieroEscenarios d={d} escenario={escenario} onCambio={setEscenario} />
      <FinancieroSensibilidades d={d} />
      <FinancieroGasto d={d} />
      <FinancieroCalibracion d={d} />
      <FinancieroSaldos d={d} />
      <FinancieroFondo d={d} />
      <FinancieroContraste d={d} />
      <FinancieroComoFunciona d={d} />
    </section>
  );
}
