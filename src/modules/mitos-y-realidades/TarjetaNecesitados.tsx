/**
 * Tarjeta «Las pensiones sirven para ayudar a los más necesitados» (fase RN). Toda cifra sale de /data a
 * través de `datos-necesitados.ts`; el texto no lleva dígitos.
 */
import type { Columna } from '../../components/DataTable';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { InternalLink } from '../../components/InternalLink';
import { formatearPorcentaje } from '../../engine/formato';
import { APARTADOS } from '../cobrado-frente-a-cotizado/apartados';
import { euros, millonesEuros } from '../historico/formatos';
import { Afirmacion, Clave, type Mito } from './Afirmacion';
import { TablaConFuente } from './bloques';
import { datosNecesitados } from './datos-necesitados';

interface TarjetaProps {
  readonly mito: Mito;
  readonly indice: number;
  readonly total: number;
}

type FilaTexto = Record<string, string | number | null>;

const RUTA_COBRADO = '/cobrado-frente-a-cotizado';
const porcentaje = (fraccion: number): string => formatearPorcentaje(fraccion, { decimales: 1 });

export function TarjetaNecesitados({ mito, indice, total }: TarjetaProps) {
  const d = datosNecesitados();
  const r = d.reparto;
  const [hombre, mujer] = d.ejemplo;
  if (hombre === undefined || mujer === undefined) throw new Error('Falta el ejemplo del modelo');
  const partida = (id: string) => {
    const p = r.partidas.find((x) => x.id === id);
    if (p === undefined) throw new Error(`Falta la partida «${id}»`);
    return p;
  };
  const contributivas = partida('contributivas');
  const clasesPasivas = partida('clases-pasivas');
  const descuento = formatearPorcentaje(d.descuento, { maxDecimales: 2 });
  const mayoria = r.sujetasARentas.esMayoria;

  const filas: FilaTexto[] = [
    {
      partida: 'Pensiones contributivas de la Seguridad Social, sin el complemento a mínimos',
      importe: contributivas.importe,
      parte: contributivas.fraccion,
    },
    {
      partida: 'Pensiones de Clases Pasivas',
      importe: clasesPasivas.importe,
      parte: clasesPasivas.fraccion,
    },
    {
      partida: 'Complemento a mínimos de las pensiones contributivas',
      importe: partida('complemento-minimos').importe,
      parte: partida('complemento-minimos').fraccion,
    },
    {
      partida: 'Pensiones no contributivas',
      importe: partida('no-contributivas').importe,
      parte: partida('no-contributivas').fraccion,
    },
    { partida: 'Gasto en pensiones', importe: r.total, parte: 1 },
  ];
  const columnas: Columna<FilaTexto>[] = [
    { clave: 'partida', titulo: 'Clase de pensión' },
    { clave: 'importe', titulo: 'Millones de euros al año', tipo: 'numero', decimales: 0 },
    { clave: 'parte', titulo: 'Parte del gasto en pensiones', tipo: 'porcentaje', decimales: 1 },
  ];

  return (
    <Afirmacion
      mito={mito}
      indice={indice}
      total={total}
      enlaces={[
        { slug: 'cobrado-frente-a-cotizado' },
        { slug: 'financiacion-y-deficit' },
        { slug: 'tipos-de-pension' },
      ]}
      respuesta={
        <>
          <Clave>{mayoria ? 'En su mayor parte, sí.' : 'En su mayor parte, no.'}</Clave> En {r.anio}
          , el {porcentaje(r.sujetasARentas.fraccion)} del gasto en pensiones (
          {millonesEuros(r.sujetasARentas.importe)}) va a las pensiones no contributivas y a los
          complementos a mínimos, las dos partidas principales que exigen rentas bajas.
        </>
      }
      resumen={
        <>
          <p data-testid="mn-resumen">
            El {porcentaje(r.restoDelGasto.fraccion)} restante son pensiones contributivas: las de
            la Seguridad Social ({porcentaje(contributivas.fraccion)}), que se calculan con lo
            cotizado, y las de Clases Pasivas ({porcentaje(clasesPasivas.fraccion)}
            ). Las contributivas también redistribuyen en parte.
          </p>
          <p data-testid="mn-ejemplo">
            Un ejemplo con el cálculo de la web (modelo {d.modelo}): quien cobra la pensión máxima
            tras una carrera completa recibe a lo largo de su vida {euros(hombre.noCotizado)}{' '}
            (hombre) o {euros(mujer.noCotizado)} (mujer) de dinero no cotizado, en valor actual al{' '}
            {descuento} real; la cifra depende de la parte de la cotización que se atribuye a la
            jubilación, la única que se cuenta aquí. Una pensión no contributiva vale{' '}
            {euros(hombre.pncValorActual)} y {euros(mujer.pncValorActual)}.
          </p>
          <p className="mito-enlace-destacado">
            <InternalLink pagina={RUTA_COBRADO} destino={APARTADOS.noCotizado.destino}>
              Ver el cálculo en «{APARTADOS.noCotizado.titulo}»
            </InternalLink>
          </p>
          <p data-testid="mn-redistribucion">
            Entre las piezas que redistribuyen están las pensiones mínimas, que suben con un
            complemento las pensiones bajas; las pensiones no contributivas, que no exigen haber
            cotizado; y el tope de la pensión máxima, que limita la pensión de quien más cotiza.
          </p>
        </>
      }
      medible={
        <p>
          El gasto en pensiones es lo que se paga en un año en pensiones: las contributivas de la
          Seguridad Social, el complemento a mínimos, las de Clases Pasivas y las no contributivas.
          No cuentan las transferencias del Estado, que son financiación del gasto y no gasto, ni la
          incapacidad temporal ni otras prestaciones que no son pensiones. «Más necesitados» se mide
          aquí con el criterio de la norma: rentas por debajo de un límite.
        </p>
      }
      tituloDetalle="Confianza del modelo"
      detalle={
        <p>
          El dinero no cotizado de las personas tipo sale del modelo {d.modelo} y depende del
          reparto del tipo de cotización entre contingencias y del tipo de descuento. Por eso las
          salidas del modelo tienen confianza {d.confianzaM7}.
        </p>
      }
    >
      <TablaConFuente
        titulo={`Gasto en pensiones por clase, ${String(r.anio)}`}
        columnas={columnas}
        filas={filas}
        fuentes={d.datosGasto}
        pie="Cálculo de la web con la ejecución del presupuesto de la Seguridad Social a diciembre y la del Estado para Clases Pasivas (provisional)."
      />
      <ComoLeerlo>
        <p>
          Cada fila es lo que se pagó en pensiones de esa clase durante el año; la última suma las
          cuatro. El complemento a mínimos y las pensiones no contributivas son las partidas
          principales que exigen rentas por debajo de un límite; dentro de las contributivas también
          lo piden algunas, como la viudedad con porcentaje aumentado y la de favor de familiares.
          El ejemplo de arriba compara dos valores actuales a la fecha de jubilación, al {descuento}{' '}
          real, de una persona tipo de {d.cohorte}: lo que cobra por encima de lo que cotizó, y el
          valor de una pensión no contributiva sin haber cotizado nada.
        </p>
      </ComoLeerlo>
    </Afirmacion>
  );
}
