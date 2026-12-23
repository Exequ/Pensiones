import { lazy } from 'react';
import { decimal2, puntosAPorcentaje } from '../historico/formatos';
import { Afirmacion, Clave, type Mito } from './Afirmacion';
import { BloqueDiferido } from './BloqueDiferido';
import { datosGarvey } from './datos-garvey';
import { cuatroDecimales } from './formatos';

const CuerpoSolvencia = lazy(() => import('./CuerpoSolvencia'));

interface TarjetaProps {
  readonly mito: Mito;
  readonly indice: number;
  readonly total: number;
}

/**
 * «Más cotizantes, sistema más sano» (fases R11, RV, MT2 y MT3): el resultado de unos autores sobre un indicador
 * de solvencia, atribuido con «Según…», junto a la serie comparable de afiliados por pensionista.
 */
export function TarjetaSolvencia({ mito, indice, total }: TarjetaProps) {
  const { articulo, ratios, extremos: solvencia, crecimiento } = datosGarvey();
  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[{ slug: 'cotizantes-y-pensionistas' }, { slug: 'metodologia' }]}
      respuesta={
        <>
          <Clave>No necesariamente.</Clave> Según Garvey, Pérez-Salamero González, Ventura-Marco y
          Vidal-Meliá ({articulo.period}), entre {ratios.primero.anio} y {ratios.ultimo.anio} los
          cotizantes por pensionista subieron de {decimal2(ratios.primero.valor)} a{' '}
          {decimal2(ratios.ultimo.valor)}, pero el indicador de solvencia del sistema bajó de{' '}
          {cuatroDecimales(solvencia.primero.valor)} a {cuatroDecimales(solvencia.ultimo.valor)}. No
          significa que tener más cotizantes empeore la solvencia: los compromisos crecieron más que
          los activos.
        </>
      }
      resumen={
        <p>
          Según los autores, en ese periodo los compromisos crecieron un{' '}
          {puntosAPorcentaje(crecimiento.compromisos.valor, 2)} al año y los activos, un{' '}
          {puntosAPorcentaje(crecimiento.activos.valor, 2)}. Los compromisos son las pensiones ya
          reconocidas y los derechos acumulados por quienes cotizan.
        </p>
      }
      medible={
        <p>
          «Más sano» puede referirse a la solvencia, al saldo anual o a la capacidad de pagar las
          pensiones con las reglas vigentes; la tarjeta muestra el indicador de solvencia de los
          autores.
        </p>
      }
    >
      <BloqueDiferido Cuerpo={CuerpoSolvencia} />
    </Afirmacion>
  );
}
