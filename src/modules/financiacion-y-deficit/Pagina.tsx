import { useState } from 'react';
import { useTituloPagina } from '../../app/useTituloPagina';
import { SegmentedPills } from '../../components/SegmentedPills';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import { EnlaceFinanciero } from '../proyecciones/EnlaceFinanciero';
import '../historico/Historico.css';
import { Ejecucion } from './Ejecucion';
import { GastoPib } from './GastoPib';
import { Saldos } from './Saldos';
import type { Unidad } from './unidad';
import { OnThisPage } from '../../components/OnThisPage';
import { PageHeader } from '../../components/PageHeader';
import { INDICE } from './apartados';

const seccion = buscarSeccion('financiacion-y-deficit');

/** Módulo «financiacion-y-deficit»: ejecución del presupuesto, saldos y gasto sobre el PIB. */
export default function FinanciacionYDeficit() {
  useTituloPagina(seccion.titulo);
  const [unidad, setUnidad] = useState<Unidad>('millones');
  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <PageHeader
          pagina="financiacion-y-deficit"
          antetitulo={antetituloSeccion('financiacion-y-deficit')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
        />
        <OnThisPage entradas={INDICE} />
        <div className="hist-selector">
          <SegmentedPills
            leyenda="Importes de los gráficos de ingresos, gastos y saldos"
            opciones={[
              { valor: 'millones', etiqueta: 'Millones de euros' },
              { valor: 'porcentaje', etiqueta: 'Porcentaje del PIB' },
            ]}
            valor={unidad}
            onCambio={setUnidad}
          />
        </div>
        <Ejecucion unidad={unidad} />
        <Saldos unidad={unidad} />
        <GastoPib />
        <EnlaceFinanciero origen="financiacion" />
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
