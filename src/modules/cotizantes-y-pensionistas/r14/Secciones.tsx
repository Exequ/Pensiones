import { lazy } from 'react';
import { SeccionDiferida } from '../../otros-sistemas/r10b/Diferida';
import { APARTADOS } from '../apartados';
import './R14.css';
import { Collapsible } from '../../../components/Collapsible';

const CuerpoSerieLarga = lazy(() => import('./CuerpoSerieLarga'));
const CuerpoNacionalidad = lazy(() => import('./CuerpoNacionalidad'));
const CuerpoSustitucion = lazy(() => import('./CuerpoSustitucion'));

/** Afiliados por pensión con la serie del Ministerio de Trabajo (fase R14). */
export function SeccionSerieLarga() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.serieLarga}
      claseSeccion="cotizantes-r14"
      introduccion={
        <>
          <p>Las series de la Seguridad Social del apartado anterior cubren menos años.</p>
          <Collapsible titulo="De dónde sale la serie larga" tipo="metodo">
            <p>
              El Ministerio de Trabajo publica en sus «Principales Series» los afiliados y las
              pensiones en vigor de cada mes desde los años ochenta. Con ellas se calcula aquí el
              cociente de afiliados por pensión con una sola definición y una sola fuente, que se
              muestra aparte y no se une a las series de la Seguridad Social.
            </p>
          </Collapsible>
        </>
      }
      Cuerpo={CuerpoSerieLarga}
    />
  );
}

/** Afiliados por nacionalidad y descomposición «población × tasa» (fase R14). */
export function SeccionNacionalidad() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.nacionalidad}
      claseSeccion="cotizantes-r14"
      introduccion={
        <>
          <p>
            La Seguridad Social publica los afiliados medios de cada mes según el país de
            nacionalidad.
          </p>
          <Collapsible titulo="Qué muestra este apartado" tipo="explicacion">
            <p>
              Este apartado separa los de nacionalidad española del resto, muestra cuánto aporta
              cada grupo a la variación anual del total y reparte esa variación entre el cambio de
              la población y el cambio de la tasa de afiliación de cada grupo.
            </p>
          </Collapsible>
        </>
      }
      Cuerpo={CuerpoNacionalidad}
    />
  );
}

/** Pensión media de las altas frente a la de las bajas (fase R14). */
export function SeccionSustitucion() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.sustitucion}
      claseSeccion="cotizantes-r14"
      introduccion={
        <>
          <p>Cada año entran en el sistema pensiones nuevas y salen otras.</p>
          <Collapsible titulo="Qué se llama «efecto sustitución»" tipo="definiciones">
            <p>
              El cociente entre la pensión media de las que entran y la de las que salen, por clase
              de pensión, es lo que esta página llama «efecto sustitución». Se calcula con la
              estadística de pensiones del Ministerio de Trabajo.
            </p>
          </Collapsible>
        </>
      }
      Cuerpo={CuerpoSustitucion}
    />
  );
}
