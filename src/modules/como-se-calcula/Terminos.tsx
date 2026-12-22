import { Definition } from '../../components/Definition';
import { BloqueDefiniciones } from '../historico/BloqueDefiniciones';
import { ID_TERMINOS, TITULO_TERMINOS } from './apartados';

/**
 * Términos que se usan en toda la página, definidos antes de la primera vez que aparecen. Sin cifras:
 * los valores concretos están en las tablas de parámetros y en los ejemplos.
 */
const TERMINOS: readonly { readonly termino: string; readonly texto: string }[] = [
  {
    termino: 'Hecho causante',
    texto:
      'El momento que da origen a la pensión: la fecha de la jubilación, la de la declaración de la incapacidad o la del fallecimiento. El motor aplica la norma vigente en el año del hecho causante.',
  },
  {
    termino: 'Base de cotización',
    texto:
      'Importe mensual sobre el que se cotiza a la Seguridad Social. Tiene un mínimo y un máximo que se fijan cada año.',
  },
  {
    termino: 'Base reguladora',
    texto:
      'Importe mensual de referencia que resulta de las bases de cotización de determinados meses. Sobre ella se aplican los porcentajes; no es todavía la pensión.',
  },
  {
    termino: 'Carencia',
    texto: 'Tiempo mínimo cotizado que la norma exige para tener derecho a una pensión.',
  },
  {
    termino: 'Porcentaje y coeficiente',
    texto:
      'El porcentaje se aplica a la base reguladora para obtener la pensión. Un coeficiente reductor (jubilación anticipada) o un porcentaje adicional (jubilación demorada) modifica ese resultado.',
  },
  {
    termino: 'Laguna',
    texto:
      'Mes del periodo de cálculo en el que no había obligación de cotizar. En el Régimen General, la norma lo completa con una parte de la base mínima.',
  },
  {
    termino: 'Pensión máxima',
    texto:
      'Límite superior de la cuantía inicial de las pensiones contributivas. Se fija cada año.',
  },
  {
    termino: 'Pensión mínima y complemento a mínimos',
    texto:
      'La pensión mínima es la cuantía que la norma asigna a cada situación. Si la pensión calculada queda por debajo y se cumplen los requisitos de rentas, se añade un complemento hasta alcanzarla.',
  },
  {
    termino: 'Interpretación de la norma',
    texto:
      'Punto en el que la norma admite más de una lectura. El cálculo aplica la más extendida y, cuando la otra cambia el importe de una pensión, lo indica junto al resultado.',
  },
];

export function Terminos() {
  return (
    <section
      className="seccion prosa como-terminos"
      id={ID_TERMINOS}
      aria-labelledby={`${ID_TERMINOS}-titulo`}
    >
      <h2 id={`${ID_TERMINOS}-titulo`} tabIndex={-1}>
        {TITULO_TERMINOS}
      </h2>
      <p>Las palabras que se repiten en las cuatro prestaciones se definen aquí una vez.</p>
      <BloqueDefiniciones>
        <div className="como-definiciones">
          {TERMINOS.map((t) => (
            <Definition key={t.termino} termino={t.termino}>
              {t.texto}
            </Definition>
          ))}
        </div>
      </BloqueDefiniciones>
    </section>
  );
}
