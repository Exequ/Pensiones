import { titularPasan, titularRango } from '../../../engine/titulares';
import { DefinitionById } from '../../../components/DefinitionById';
import { formatearNumero, unirConY } from '../../../engine/formato';
import { GraficoSeries } from '../../historico/GraficoSeries';
import { decimal2, entero } from '../../historico/formatos';
import { datosR14 } from './datos-r14';
import { fuentesDefinicionR14 } from './fuentes-r14';
import { BloqueDefiniciones } from '../../historico/BloqueDefiniciones';

/** Cociente de afiliados por pensión con las «Principales Series» del Ministerio de Trabajo. */
export default function CuerpoSerieLarga() {
  const { ratio } = datosR14();
  const primero = ratio.cociente[0];
  const ultimo = ratio.cociente.at(-1);
  const minimo = primero && ratio.cociente.reduce((m, p) => (p.valor < m.valor ? p : m), primero);
  const maximo = primero && ratio.cociente.reduce((m, p) => (p.valor > m.valor ? p : m), primero);
  const orfandad = ratio.notas.find((n) => /orfandad/i.test(n.quote ?? ''));
  const anioOrfandad = orfandad === undefined ? undefined : Number(orfandad.period);
  const fuentes = [
    ratio.afiliados.dato,
    ratio.contrasteAfiliados.datoSeguridadSocial,
    ratio.pensiones.dato,
    ...ratio.notas,
  ];
  const ca = ratio.contrasteAfiliados;
  const cp = ratio.contrastePensiones;
  const listaDiferencias = (d: typeof ca.distintos) =>
    unirConY(d.map((x) => `${x.anio} (${formatearNumero(x.diferencia, { conSigno: true })})`));

  return (
    <>
      <GraficoSeries
        titulo="Afiliados a último día de diciembre por pensión en vigor el primer día de enero siguiente"
        titular={titularRango(ratio.cociente, decimal2, 'afiliados por pensión')}
        tipos={['calculo']}
        ancho="completo"
        descripcion="Cálculo de la web con las Principales Series del Ministerio de Trabajo: afiliados de diciembre de cada año entre las pensiones contributivas en vigor en enero del año siguiente. Unidad: afiliados por pensión."
        series={[
          {
            clave: 'cociente',
            etiqueta: 'Afiliados por pensión',
            puntos: ratio.cociente,
            color: 'tinta',
          },
        ]}
        unidadEje="Afiliados por pensión"
        decimales={2}
        decimalesEje={1}
        fuentes={fuentes}
        {...(anioOrfandad === undefined
          ? {}
          : { rupturas: [{ anio: anioOrfandad, etiqueta: 'Cambio en el recuento de orfandad' }] })}
        nota={
          <p>
            Las dos series son de la misma fuente y con la misma definición en todos los años (con
            el valor de la Seguridad Social donde difiere el de las Principales Series); la regla
            vertical señala el cambio en la forma de contar las pensiones de orfandad y en favor de
            familiares que describe la nota de la fuente (cita en «Fuentes»).
          </p>
        }
        comoLeerlo={
          <>
            {primero && ultimo && minimo && maximo ? (
              <p>
                El cociente pasa de {decimal2(primero.valor)} en {primero.anio} a{' '}
                {decimal2(ultimo.valor)} en {ultimo.anio}. El valor más bajo de la serie es{' '}
                {decimal2(minimo.valor)} ({minimo.anio}) y el más alto, {decimal2(maximo.valor)} (
                {maximo.anio}).
              </p>
            ) : null}
            <p>
              El numerador cuenta situaciones de alta, no personas ni cotizantes efectivos; el
              denominador cuenta pensiones, no pensionistas. El cociente no mide cuánto se cotiza ni
              cuánto se paga, de modo que por sí solo no describe la situación financiera del
              sistema.
            </p>
          </>
        }
      />
      <GraficoSeries
        titulo="Afiliados a último día de diciembre y pensiones en vigor en enero"
        titular={titularPasan(
          { nombre: 'los afiliados', puntos: ratio.afiliados.puntos },
          { nombre: 'las pensiones', puntos: ratio.pensiones.puntos },
          (v) => formatearNumero(v / 1_000_000, { decimales: 1 }),
          'millones',
        )}
        tipos={['observado']}
        descripcion="Las dos series del cociente, tal como las publican las Principales Series del Ministerio de Trabajo. Unidad: millones."
        series={[
          {
            clave: 'afiliados',
            etiqueta: 'Afiliados (diciembre)',
            puntos: ratio.afiliados.puntos,
            color: 'cotizaciones',
          },
          {
            clave: 'pensiones',
            etiqueta: 'Pensiones (enero)',
            puntos: ratio.pensiones.puntos,
            color: 'pensiones',
          },
        ]}
        unidadEje="Millones"
        divisorEje={1_000_000}
        fuentes={[
          ratio.afiliados.dato,
          ratio.contrasteAfiliados.datoSeguridadSocial,
          ratio.pensiones.dato,
        ]}
        comoLeerlo={
          <p>
            La serie de pensiones de cada año es la de enero; en el cociente, los afiliados de
            diciembre de un año se dividen entre las pensiones de enero del año siguiente. En la
            tabla, las dos columnas están en su unidad: afiliados y pensiones.
          </p>
        }
      />
      <BloqueDefiniciones>
        <p className="como-leerlo-texto">
          Contraste con la Seguridad Social: los afiliados de diciembre coinciden con la serie de
          afiliados a último día de la Seguridad Social en{' '}
          {entero(ca.comunes - ca.distintos.length)} de {entero(ca.comunes)} años comunes
          {ca.distintos.length > 0
            ? `. Los años que difieren, con la diferencia en afiliados (Principales Series menos Seguridad Social), son ${listaDiferencias(ca.distintos)}; en ellos la serie usa el valor de la Seguridad Social, fuente primaria de la afiliación`
            : ''}
          . Las pensiones de enero coinciden con las pensiones en vigor a uno de enero de la
          Seguridad Social en {entero(cp.comunes - cp.distintos.length)} de {entero(cp.comunes)}{' '}
          años comunes
          {cp.distintos.length > 0
            ? `. Los años que difieren, con la diferencia en pensiones, son ${listaDiferencias(cp.distintos)}`
            : ''}
          .
        </p>
        <DefinitionById id="afiliados-por-pension-serie-larga" fuentes={fuentesDefinicionR14} />
      </BloqueDefiniciones>
    </>
  );
}
