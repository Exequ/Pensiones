import { lazy } from 'react';
import { Afirmacion, type Mito } from './Afirmacion';
import { BloqueDiferido } from './BloqueDiferido';

const CuerpoSolvencia = lazy(() => import('./CuerpoSolvencia'));

interface TarjetaProps {
  readonly mito: Mito;
  readonly indice: number;
  readonly total: number;
}

/**
 * «Más cotizantes, sistema más sano» (fase R11): la lectura de unos autores sobre un indicador de
 * solvencia, atribuida y sin veredicto, junto a la serie de afiliados por pensión ya publicada.
 */
export function TarjetaSolvencia({ mito, indice, total }: TarjetaProps) {
  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[{ slug: 'cotizantes-y-pensionistas' }, { slug: 'metodologia' }]}
      resumen={
        <p>
          Los datos permiten ver cómo ha evolucionado el cociente de afiliados por pensión y qué
          dice un estudio académico sobre la relación entre las personas cotizantes y las
          pensionistas y un indicador de solvencia del sistema.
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
