import { lazy } from 'react';
import { Collapsible } from '../../../components/Collapsible';
import { APARTADOS } from '../apartados';
import { SeccionDiferida } from './Diferida';

const CuerpoPerimetro = lazy(() => import('./CuerpoPerimetro'));
const CuerpoFichas = lazy(() => import('./CuerpoFichas'));
const CuerpoPrincipios = lazy(() => import('./CuerpoPrincipios'));
const CuerpoAjuste = lazy(() => import('./CuerpoAjuste'));
const CuerpoFondos = lazy(() => import('./CuerpoFondos'));

/** Qué incluye cada medida del gasto en pensiones (fase R10b). */
export function SeccionPerimetro() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.perimetro}
      introduccion={
        <>
          <p>
            Las medidas de gasto de este apartado no cubren lo mismo. La tabla recoge, para cada
            medida, lo que dicen los documentos de su fuente sobre qué prestaciones y qué regímenes
            entran en el gasto.
          </p>
          <Collapsible titulo="Dónde está cada afirmación" tipo="metodo">
            <p>
              La ubicación de cada afirmación (apartado y página del documento) está en «Fuentes».
              Donde el documento no lo dice expresamente, la celda dice que no se indica.
            </p>
          </Collapsible>
        </>
      }
      Cuerpo={CuerpoPerimetro}
    />
  );
}

/** Fichas de Suecia, Italia, Estados Unidos y Canadá (fase R10b). */
export function SeccionFichas() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.fichas}
      introduccion={
        <p>
          Descripción de cuatro sistemas tal como la recogen sus fuentes oficiales o las
          instituciones internacionales: tipo de sistema, financiación, cálculo de la pensión
          inicial, revalorización, fondo de reserva y mecanismo de ajuste.
        </p>
      }
      Cuerpo={CuerpoFichas}
    />
  );
}

/** Cinco preguntas de diseño: Suecia, Estados Unidos y España (fase R10b). */
export function SeccionPrincipios() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.principios}
      introduccion={
        <p>
          Cinco preguntas descriptivas sobre el diseño de tres sistemas. Cada celda recoge la
          característica del sistema según su fuente; cuando la fuente no responde a la pregunta, la
          celda lo indica.
        </p>
      }
      Cuerpo={CuerpoPrincipios}
    />
  );
}

/** Países con mecanismo de ajuste automático (fase R10b). */
export function SeccionAjuste() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.ajuste}
      introduccion={
        <>
          <p>
            Algunos sistemas ajustan de forma automática las cotizaciones, las pensiones o ambas
            cuando cambian ciertos indicadores. La tabla describe qué mecanismo recoge la fuente de
            cada país, qué indicador lo activa y qué parte ajusta.
          </p>
          <Collapsible titulo="El caso de Canadá" tipo="explicacion">
            <p>
              En Canadá el mecanismo es mixto: se activa por defecto si los ministros de Finanzas no
              actúan.
            </p>
          </Collapsible>
        </>
      }
      Cuerpo={CuerpoAjuste}
    />
  );
}

/** Fondos colchón de Suecia, Canadá y Estados Unidos (fase R10b). */
export function SeccionFondos() {
  return (
    <SeccionDiferida
      apartado={APARTADOS.fondos}
      introduccion={
        <p>
          Descripción y cifra más reciente de los fondos de reserva de tres sistemas, cada una con
          su fecha, su unidad y su fuente. Las monedas y las fechas son distintas, de modo que las
          cifras no se comparan entre sí.
        </p>
      }
      Cuerpo={CuerpoFondos}
    />
  );
}
