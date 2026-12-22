import { Collapsible } from '../../components/Collapsible';
import { DataTable } from '../../components/DataTable';
import { SourceLine } from '../../components/SourceLine';
import { formatearNumero } from '../../engine/formato';
import { valorEn } from '../../engine/series-historicas';
import { ComoLeerlo } from '../historico/ComoLeerlo';
import { millonesEuros } from '../historico/formatos';
import { ANCLA_PRESTAMOS_PRACTICA } from './apartados';
import { hechosPrestamos } from './hechos-prestamos';

const millones1 = (v: number): string =>
  `${formatearNumero(v, { decimales: 1 })} millones de euros`;

/**
 * «Qué significan en la práctica» (fase RM2): condiciones de los préstamos del Estado, lo devuelto,
 * los plazos ampliados, la consolidación en las Administraciones Públicas y el saldo con el que la
 * Seguridad Social tendría que devolverlos. Solo hechos con su fuente; las cifras salen de /data.
 */
export function PrestamosEnLaPractica() {
  const h = hechosPrestamos();
  const ultimoSaldo = h.saldo.noFinanciero.at(-1);
  const ultimoSin = h.saldo.sinTransferencias.at(-1);
  const filas = h.saldo.noFinanciero.map((p) => ({
    anio: String(p.anio),
    saldo: p.valor,
    transferencias: valorEn(h.saldo.transferencias, p.anio) ?? null,
    sin: valorEn(h.saldo.sinTransferencias, p.anio) ?? null,
  }));
  const titulo =
    'Saldo no financiero de la Seguridad Social y transferencias corrientes del Estado, por año';

  return (
    <>
      <h3 id={ANCLA_PRESTAMOS_PRACTICA} tabIndex={-1}>
        Qué significan en la práctica
      </h3>
      <ul>
        <li>
          Entre {h.anexoRecientes.desde} y {h.anexoRecientes.hasta}, el Estado concedió a la
          Seguridad Social {h.numeroRecientes} préstamos por {millones1(h.anexoRecientes.importe)}
          {h.sinIntereses ? ', sin intereses' : ''}
          {h.plazoAnios === null
            ? ''
            : ` y con un plazo máximo de ${String(h.plazoAnios)} años para devolver cada uno, contado desde el año siguiente al de su concesión`}
          . El importe y la norma de cada uno están en la tabla del anexo, más abajo.
        </li>
        <li>
          {h.devuelto === 0
            ? `A fin de ${String(h.anioDeclaracion)}, la Seguridad Social no había devuelto nada: su deuda con el Estado, ${millones1(h.saldoDeclaracion)}, es la suma de lo prestado entre ${String(h.antiguos.desde)} y ${String(h.antiguos.hasta)} (${millones1(h.antiguos.importe)}) y entre ${String(h.recientes.desde)} y ${String(h.recientes.hasta)} (${millones1(h.recientes.importe)}).`
            : `A fin de ${String(h.anioDeclaracion)}, la Seguridad Social había devuelto ${millones1(h.devuelto)} de lo prestado; su deuda con el Estado era de ${millones1(h.saldoDeclaracion)}.`}
          {h.primerVencimiento === null
            ? ''
            : ` El plazo del primero de los préstamos recientes termina en ${String(h.primerVencimiento)}.`}{' '}
          A fin de {h.deudaUltima.anio}, la deuda de la Seguridad Social es de{' '}
          {millonesEuros(h.deudaUltima.valor)}, según el Banco de España.
        </li>
        <li>
          Los préstamos de los años noventa con plazo de devolución se han prorrogado y los que no
          lo tienen no se han devuelto, según el Tribunal de Cuentas. En {h.plazoAmpliado.desde}, un
          real decreto-ley dio un nuevo plazo de {h.plazoAmpliado.anios} años, a partir de ese año,
          para cancelar varios de ellos.
        </li>
        <li>
          El Estado y la Seguridad Social forman parte del mismo sector de la contabilidad nacional,
          Administraciones Públicas: el Estado, en la administración central, y la Seguridad Social,
          en los fondos de la Seguridad Social. La deuda pública se consolida entre esos
          subsectores: en la deuda del conjunto de las Administraciones Públicas, lo que la
          Seguridad Social debe al Estado se anula con lo que el Estado tiene prestado.
        </li>
        <li>
          Para devolverlos sin pedir otro préstamo ni vender activos, la Seguridad Social tendría
          que cerrar algún año con superávit no financiero. Entre {h.saldo.desde} y {h.saldo.hasta},
          su saldo no financiero fue negativo en {h.saldo.aniosNegativos} de los {h.saldo.anios}{' '}
          años, aun contando como ingreso las transferencias del Estado
          {ultimoSaldo === undefined || ultimoSin === undefined
            ? '.'
            : `: en ${String(ultimoSaldo.anio)}, ${millonesEuros(ultimoSaldo.valor)} con ellas y ${millonesEuros(ultimoSin.valor)} sin ellas.`}
        </li>
      </ul>
      <SourceLine
        datos={[...h.datos.condiciones, ...h.datos.devuelto, ...h.datos.consolidacion]}
        titulo="Qué significan en la práctica los préstamos del Estado"
      />
      <div className="hist-definiciones">
        <DataTable
          titulo={titulo}
          columnas={[
            { clave: 'anio', titulo: 'Año' },
            {
              clave: 'saldo',
              titulo: 'Saldo no financiero (millones de euros al año)',
              tipo: 'numero',
              decimales: 0,
            },
            {
              clave: 'transferencias',
              titulo: 'Transferencias corrientes del Estado (millones de euros al año)',
              tipo: 'numero',
              decimales: 0,
            },
            {
              clave: 'sin',
              titulo: 'Saldo sin las transferencias (millones de euros al año)',
              tipo: 'numero',
              decimales: 0,
            },
          ]}
          filas={filas}
        />
        <SourceLine datos={h.datos.saldo} titulo={titulo} />
        <ComoLeerlo>
          <p>
            El saldo no financiero es la diferencia entre los ingresos y los gastos no financieros
            del presupuesto de la Seguridad Social (derechos y obligaciones reconocidos); los
            préstamos del Estado no cuentan como ingreso. La última columna resta las transferencias
            corrientes del Estado: es un cálculo de la web.
          </p>
        </ComoLeerlo>
      </div>
      <Collapsible titulo="Por qué no suma en la deuda del conjunto" tipo="explicacion">
        <p>
          La consolidación es la regla de la deuda pública según el protocolo de déficit excesivo,
          definida por Eurostat con el sistema europeo de cuentas: la deuda de las Administraciones
          Públicas se consolida entre sus subsectores y dentro de cada uno. Por eso, un préstamo del
          Estado a la Seguridad Social figura en la deuda del subsector Seguridad Social, pero no en
          la del conjunto de las Administraciones Públicas.
        </p>
      </Collapsible>
    </>
  );
}
