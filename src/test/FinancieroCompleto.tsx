import { useState } from 'react';
import Financiero from '../modules/proyecciones/Financiero';
import { ESCENARIO_BASE } from '../modules/proyecciones/ids-financiero';

/** «Gasto» y «Saldos y Fondo» de «Proyecciones», una tras otra y con el mismo escenario, como en la página. */
export function FinancieroCompleto() {
  const [escenario, setEscenario] = useState<string>(ESCENARIO_BASE);
  return (
    <>
      <Financiero parte="gasto" escenario={escenario} onEscenario={setEscenario} />
      <Financiero parte="saldos" escenario={escenario} onEscenario={setEscenario} />
    </>
  );
}
