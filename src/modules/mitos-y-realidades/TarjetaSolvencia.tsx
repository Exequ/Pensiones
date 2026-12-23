import { lazy } from 'react';
import { Afirmacion, Clave, type Mito } from './Afirmacion';
import { BloqueDiferido } from './BloqueDiferido';

const CuerpoSolvencia = lazy(() => import('./CuerpoSolvencia'));

interface TarjetaProps {
  readonly mito: Mito;
  readonly indice: number;
  readonly total: number;
}

/**
 * «Más cotizantes, sistema más sano» (fase R11; conclusión directa en la fase RV): el resultado de unos
 * autores sobre un indicador de solvencia, atribuido con «Según…», junto a la serie de afiliados por
 * pensión ya publicada.
 */
export function TarjetaSolvencia({ mito, indice, total }: TarjetaProps) {
  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[{ slug: 'cotizantes-y-pensionistas' }, { slug: 'metodologia' }]}
      respuesta={
        <>
          <Clave>No necesariamente.</Clave> Según el balance actuarial de un grupo de autores
          académicos (Garvey, Pérez-Salamero González, Ventura-Marco y Vidal-Meliá), bajo sus
          hipótesis de mejor estimación, el indicador de solvencia del sistema baja en los años de
          su tabla aunque sube la relación entre cotizantes y pensionistas.
        </>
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
