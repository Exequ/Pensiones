import { lazy } from 'react';
import { APARTADOS } from '../apartados';
import { SeccionDiferida } from '../r10b/Diferida';

const CuerpoBrecha = lazy(() => import('./CuerpoBrecha'));

/** Qué parte del gasto contributivo pagan las cotizaciones en cinco países (fase RBC). */
export function SeccionBrecha() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.brecha}
      introduccion={
        <p>
          Cotizaciones frente al gasto en prestaciones contributivas de cada país, con la
          delimitación más parecida a la española.
        </p>
      }
      Cuerpo={CuerpoBrecha}
    />
  );
}
