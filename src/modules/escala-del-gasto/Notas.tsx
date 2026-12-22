import { Collapsible } from '../../components/Collapsible';

/** Nota de magnitud: visible junto a cualquier resultado de la conversión. */
export const NOTA_MAGNITUD =
  'El resultado es una escala de magnitud; los gastos y las pensiones tienen finalidad y financiación distintas.';

/**
 * Notas de lectura de la pestaña del tiempo equivalente: magnitud, perímetros y criterios distintos,
 * solo flujos anuales y resultados mayores que el año. Sin cifras ni nombres de ficheros.
 */
export function NotasDeLectura() {
  return (
    <div className="escala-notas" role="note" aria-label="Qué hay que tener en cuenta">
      <h3>Qué hay que tener en cuenta</h3>
      <ul>
        <li>{NOTA_MAGNITUD}</li>
        <li>
          El numerador y el denominador no son el mismo gasto: sus perímetros y sus criterios de
          registro son distintos, las definiciones de arriba los detallan y la conversión no los
          concilia.
        </li>
      </ul>
      <Collapsible titulo="Qué gasto hay a cada lado de la división" tipo="metodo">
        <ul>
          <li>
            El numerador es gasto de todas las Administraciones Públicas, clasificado por función
            con el criterio del sistema europeo de cuentas (SEC). El denominador es gasto
            contributivo de la Seguridad Social, con el criterio de la ejecución del presupuesto.
          </li>
          <li>
            Las cinco clases de pensión del denominador corresponden a grupos de la división de
            protección social (incapacidad, vejez y supervivientes); no consta que los perímetros
            coincidan. La fila de esa división lleva una nota de perímetro y no se oculta.
          </li>
          <li>
            Solo se convierten flujos anuales entre sí y del mismo año. Los saldos, como la deuda o
            el valor de un fondo, no se convierten.
          </li>
          <li>
            Si el gasto de una división supera el gasto en pensiones del año, el resultado tiene más
            días que el año: no se pasa a años.
          </li>
          <li>
            Los nombres de las divisiones son los que usa en español la Intervención General de la
            Administración del Estado (IGAE); la fuente de las cifras los publica en inglés. La
            tabla sigue el orden de su código, no el del tamaño del gasto.
          </li>
        </ul>
      </Collapsible>
    </div>
  );
}
