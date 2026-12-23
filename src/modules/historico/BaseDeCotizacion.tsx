import { Collapsible } from '../../components/Collapsible';
import { DefinitionById } from '../../components/DefinitionById';
import { SourceLine } from '../../components/SourceLine';
import { datoBase } from './datos-base';

/**
 * Definición de «base de cotización» (fase AU1), la misma en todas las páginas que la piden o la usan.
 * Suelta, va plegada tras «Definición: Base de cotización».
 */
export function DefinicionBaseDeCotizacion() {
  return (
    <DefinitionById
      id="base-de-cotizacion"
      fuentes={(referencia) => datoBase(referencia.split('#')[1] ?? '')}
    />
  );
}

/**
 * Dónde figura la base de cotización: la nómina y el informe de bases de Import@ss, con su enlace. Con
 * `deOtraPersona` (viudedad y orfandad) solo se explica la nómina, porque el informe es el de quien entra.
 */
export function DondeVerLaBase({ deOtraPersona = false }: { readonly deOtraPersona?: boolean }) {
  const informe = datoBase('importass-informe-bases');
  const titulo = deOtraPersona
    ? 'Dónde ver la base de cotización'
    : 'Dónde ver tu base de cotización';
  return (
    <Collapsible titulo={titulo} tipo="explicacion">
      <ul>
        <li>
          <strong>En la nómina.</strong> Está al final, en el cuadro «Determinación de las bases de
          cotización a la Seguridad Social»: es el total de «Contingencias comunes», en la columna
          «Base». Suma el sueldo del mes y la parte proporcional de las pagas extraordinarias.
        </li>
        {deOtraPersona ? null : (
          <li>
            <strong>En Import@ss.</strong> El{' '}
            <a href={informe.source.url} rel="noopener noreferrer">
              informe de bases de cotización
            </a>{' '}
            de la Tesorería General de la Seguridad Social da la base de cada mes que has estado de
            alta, también como autónomo. Hay que identificarse, y se puede descargar en PDF.
          </li>
        )}
      </ul>
      <SourceLine
        datos={deOtraPersona ? [datoBase('nomina-bases')] : [datoBase('nomina-bases'), informe]}
        titulo={titulo}
      />
    </Collapsible>
  );
}
