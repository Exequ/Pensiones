import { Collapsible } from '../../components/Collapsible';
import { DataTable, type Columna } from '../../components/DataTable';
import { DefinitionById } from '../../components/DefinitionById';
import { HowToRead } from '../../components/HowToRead';
import { SourceLine } from '../../components/SourceLine';
import { buscarFila, DESCUENTO_POR_DEFECTO } from '../../engine/cobrado-cotizado';
import { formatearNumero, unirConY } from '../../engine/formato';
import { BloqueDefiniciones } from '../historico/BloqueDefiniciones';
import { APARTADOS } from './apartados';
import { DEFINICIONES_COBRADO, fuentesDefinicionCobrado } from './fuentes-cobrado';
import type { DatosCobrado } from './datos-cobrado';
import { anios, ETIQUETA_PERSONA, eurosMes, pctDescuento, puntos } from './etiquetas';

type FilaContraste = Record<string, string | number | null> & {
  caso: string;
  persona: string;
  sexo: string;
  medida: string;
  tirTema: number;
  tirM7: number;
  diferencia: number;
  dentro: string;
};

const COLUMNAS_CONTRASTE: readonly Columna<FilaContraste>[] = [
  { clave: 'caso', titulo: 'Caso' },
  { clave: 'persona', titulo: 'Persona tipo' },
  { clave: 'sexo', titulo: 'Sexo' },
  { clave: 'medida', titulo: 'Medida' },
  { clave: 'tirTema', titulo: 'TIR nominal publicada', tipo: 'porcentaje', decimales: 2 },
  { clave: 'tirM7', titulo: 'TIR nominal de M7', tipo: 'porcentaje', decimales: 2 },
  { clave: 'diferencia', titulo: 'Diferencia (puntos)', tipo: 'numero', decimales: 3 },
  { clave: 'dentro', titulo: 'Dentro de la tolerancia' },
];

const DENTRO: Readonly<Record<'si' | 'no' | 'no aplica', string>> = {
  si: 'Sí',
  no: 'No',
  'no aplica': 'No decide',
};

/** Apoyo plegado: cómo leer, qué miden las cifras, límites, supuestos, contraste (con la confianza) y definiciones. */
export function Lectura({ d }: { readonly d: DatosCobrado }) {
  const base = buscarFila(d.filas, {
    persona: 'B',
    sexo: 'hombres',
    viudedad: 'no',
    tipoCotizacion: 'imputable',
    mortalidad: 'ine_cohorte',
    complemento: 'sin',
  });
  const pension = (persona: 'A' | 'B' | 'C') =>
    buscarFila(d.filas, {
      persona,
      sexo: 'hombres',
      viudedad: 'no',
      tipoCotizacion: 'imputable',
      mortalidad: 'ine_cohorte',
      complemento: 'sin',
    }).pensionMensual;
  const r = d.tema9.resumen;
  const filasContraste: FilaContraste[] = d.tema9.filas.map((f) => ({
    caso: f.caso,
    persona: ETIQUETA_PERSONA[f.persona as keyof typeof ETIQUETA_PERSONA],
    sexo: f.sexo,
    medida: f.medida,
    tirTema: f.tirTema,
    tirM7: f.tirM7,
    diferencia: f.diferenciaPuntos,
    dentro: DENTRO[f.dentro],
  }));
  const descuentos = unirConY(d.tiposDescuento.map(pctDescuento));
  const tipoEjemplo = pctDescuento(d.tiposDescuento[DESCUENTO_POR_DEFECTO] ?? 0);

  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.lectura.destino}>
      <h2 id={APARTADOS.lectura.destino} tabIndex={-1}>
        {APARTADOS.lectura.titulo}
      </h2>
      <HowToRead>
        <ul>
          <li>
            Los dos importes de los ejemplos son valores actuales en la fecha de jubilación, con un
            interés real del {tipoEjemplo}. Cada cotización de los años anteriores se capitaliza con
            ese interés hasta los {base.edadJubilacion} años; cada pensión se descuenta con ese
            interés desde los {base.edadJubilacion} años hasta el año en que se cobra. El 0 % deja
            los euros de {d.parametro('anio-euros')} sin capitalizar ni descontar: un euro cotizado
            hace décadas pesa lo mismo que uno cobrado dentro de décadas.
          </li>
          <li>
            Lo cotizado no se pondera por la probabilidad de seguir con vida: la persona ya ha
            llegado a jubilarse, y sus cotizaciones pasadas son un hecho.
          </li>
          <li>
            Cada año de pensión se cuenta según la probabilidad de seguir con vida ese año (una
            renta vitalicia), con la mortalidad de la generación de la persona. La esperanza de vida
            a los {base.edadJubilacion} años ({anios(base.esperanzaVida)} años para el hombre del
            ejemplo) se muestra como referencia: contar la pensión durante exactamente esos años
            daría un valor mayor que la renta vitalicia cuando el interés es positivo, porque ignora
            que unas personas viven mucho menos y otras mucho más.
          </li>
          <li>
            La TIR es el interés real anual que tendría que dar una cuenta de ahorro para que,
            ingresando en ella las mismas cotizaciones, se pudiera pagar la misma pensión. No
            depende de ningún tipo de descuento.
          </li>
          <li>
            El cociente compara, en valor actual, la pensión que se espera cobrar con lo cotizado.
            Depende del tipo de descuento: sale más alto con el más bajo. Si la TIR es mayor que el
            tipo de descuento, el cociente es mayor que uno.
          </li>
          <li>
            «A la jubilación» es para quien ya ha llegado a jubilarse. «Desde el inicio de la vida
            laboral» cuenta también a quien muere antes de jubilarse, cotizó y no cobra: por eso
            sale más baja.
          </li>
          <li>
            El resultado cambia con la parte de la cotización que se cuenta, con la tabla de
            mortalidad y con el tipo de descuento: por eso se muestran como opciones.
          </li>
        </ul>
      </HowToRead>

      <h3>Qué miden las cifras</h3>
      <p>
        Las cifras son de tres personas tipo; la del conjunto de las altas de jubilación es la del
        cálculo publicado del apartado anterior.
      </p>
      <Collapsible titulo="Cómo leer un cociente" tipo="explicacion">
        <ul>
          <li>
            Miden lo que espera recibir una persona, no las cuentas del conjunto del sistema: su
            sostenibilidad está en «Proyecciones».
          </li>
          <li>
            Un cociente mayor que uno no indica quién paga la diferencia ni en qué proporción
            (cotizaciones de otras personas o impuestos).
          </li>
          <li>
            No son comparables con la rentabilidad de un plan de pensiones privado: el sistema
            público no invierte las cotizaciones y da además coberturas de seguro.
          </li>
        </ul>
      </Collapsible>

      <h3>Limitaciones</h3>
      <p>El cálculo deja fuera partes del sistema que cambian el resultado.</p>
      <Collapsible titulo="Qué partes quedan fuera" tipo="limites">
        <ul>
          <li>
            El cálculo no incluye el valor del seguro: la pensión de incapacidad, la protección de
            la familia si se muere joven ni la de vivir muchos más años de lo normal.
          </li>
          <li>
            La mortalidad general no recoge las diferencias por nivel de ingresos. La de
            pensionistas es una aproximación.
          </li>
          <li>La viudedad causada antes de la jubilación queda fuera.</li>
          <li>
            El reparto del tipo de cotización entre contingencias es un cálculo propio: ninguna
            norma lo fija.
          </li>
        </ul>
      </Collapsible>

      <h3>Personas tipo y supuestos</h3>
      <p>
        Nacidas en {base.cohorte}, empiezan a cotizar a los {base.edadAlta} años y se jubilan a los{' '}
        {base.edadJubilacion}, con {base.aniosCotizados} años cotizados sin lagunas.
      </p>
      <Collapsible titulo="Pensión inicial, viudedad y descuento" tipo="metodo">
        <ul>
          <li>
            {ETIQUETA_PERSONA.A}: pensión inicial de {eurosMes(pension('A'))} al mes, sin el
            complemento a mínimos. {ETIQUETA_PERSONA.B}: {eurosMes(pension('B'))}.{' '}
            {ETIQUETA_PERSONA.C}: {eurosMes(pension('C'))}, la pensión máxima.
          </li>
          <li>
            Euros constantes de {d.parametro('anio-euros')}, con el IPC. Las pensiones se
            revalorizan con el IPC y la ley no cambia.
          </li>
          <li>
            Viudedad: {pctDescuento(d.parametro('viudedad-porcentaje'))} de la base reguladora;
            cónyuge {d.parametro('viudedad-diferencia-edad')} años menor (hombre) o mayor (mujer),
            con pensión propia. Variante:{' '}
            {pctDescuento(d.parametro('viudedad-variante-porcentaje'))} desde que el cónyuge cumple{' '}
            {d.parametro('viudedad-variante-edad')} años.
          </li>
          <li>Tipos de descuento reales: {descuentos}.</li>
          <li>Sin hijos, sin otras rentas y sin complemento a mínimos en la medida principal.</li>
        </ul>
        <SourceLine datos={d.datoM7} titulo="Personas tipo y supuestos" />
      </Collapsible>

      <h3 id={APARTADOS.contraste.destino} tabIndex={-1}>
        {APARTADOS.contraste.titulo}
      </h3>
      <p data-testid="cc-confianza">
        Con la configuración de un cálculo publicado por el autor del tema 9 de un máster de la
        Universidad de Valencia, M7 reproduce su TIR nominal dentro de ±
        {formatearNumero(d.toleranciaTema9, { maxDecimales: 3 })} puntos en {r.dentro} de{' '}
        {r.comparaciones} comparaciones; la mayor diferencia es de {puntos(r.mayorDiferencia)}{' '}
        puntos. Por eso las salidas del modelo tienen confianza {d.confianza}.
      </p>
      <Collapsible titulo="Ver las comparaciones, caso a caso" tipo="tabla">
        <p>
          Deciden las bases mínima y máxima; la base media del cálculo publicado no se conoce y sus
          filas no cuentan.
        </p>
        <DataTable
          titulo="TIR nominal publicada y de M7 con la misma configuración"
          columnas={COLUMNAS_CONTRASTE}
          filas={filasContraste}
        />
        <SourceLine datos={d.datoTema9} titulo="Contraste con un cálculo publicado" />
      </Collapsible>

      <BloqueDefiniciones>
        {DEFINICIONES_COBRADO.map((id) => (
          <DefinitionById key={id} id={id} fuentes={fuentesDefinicionCobrado(d)} />
        ))}
      </BloqueDefiniciones>
    </section>
  );
}
