import { superaDesde } from '../../../engine/titulares';
import { useState } from 'react';
import { DefinitionById } from '../../../components/DefinitionById';
import { SegmentedPills } from '../../../components/SegmentedPills';
import { GraficoSeries } from '../../historico/GraficoSeries';
import { decimal2, euros } from '../../historico/formatos';
import { CLASES_BEL, datosR14, type ClaseBel } from './datos-r14';
import { fuentesDefinicionR14 } from './fuentes-r14';
import { BloqueDefiniciones } from '../../historico/BloqueDefiniciones';

/** Pensión media de las altas entre la de las bajas, por clase (PEN-10 y PEN-11 del BEL). */
export default function CuerpoSustitucion() {
  const { sustitucion } = datosR14();
  const [clase, setClase] = useState<ClaseBel>('jubilacion');
  const d = sustitucion.porClase[clase];
  const etiqueta = CLASES_BEL.find((c) => c.clave === clase)?.etiqueta ?? clase;
  const rotulo = etiqueta.toLowerCase();
  const primero = d.cociente[0];
  const ultimo = d.cociente.at(-1);
  const altasUltimo = d.mediaAltas.find((p) => p.anio === ultimo?.anio)?.valor;
  const bajasUltimo = d.mediaBajas.find((p) => p.anio === ultimo?.anio)?.valor;
  const fuentes = [sustitucion.dato, ...sustitucion.notas];

  const deClase = clase === 'favor-familiar' ? rotulo : `de ${rotulo}`;
  const titularCociente =
    ultimo === undefined
      ? undefined
      : `En ${String(ultimo.anio)}, la pensión media de las altas ${deClase} es ${decimal2(ultimo.valor)} veces la de las bajas`;
  const titularMedias =
    superaDesde(
      `La pensión media de las altas ${deClase}`,
      'supera a la de las bajas',
      d.mediaAltas,
      d.mediaBajas,
    ) ??
    superaDesde(
      `La pensión media de las bajas ${deClase}`,
      'supera a la de las altas',
      d.mediaBajas,
      d.mediaAltas,
    );

  return (
    <>
      <div className="hist-selector">
        <SegmentedPills
          leyenda="Clase de pensión"
          opciones={CLASES_BEL.map((c) => ({ valor: c.clave, etiqueta: c.etiqueta }))}
          valor={clase}
          onCambio={setClase}
        />
      </div>
      <div className="paneles-graficos">
        <GraficoSeries
          titulo={`Pensión media de las altas entre la de las bajas: ${rotulo}`}
          titular={titularCociente}
          tipos={['calculo']}
          descripcion="Cálculo de la web con el importe medio de las altas y de las bajas del Boletín de Estadísticas Laborales del Ministerio de Trabajo. Unidad: razón (uno significa el mismo importe medio)."
          series={[
            {
              clave: 'cociente',
              etiqueta: 'Altas entre bajas',
              puntos: d.cociente,
              color: 'tinta',
            },
          ]}
          unidadEje="Razón"
          decimales={2}
          decimalesEje={2}
          fuentes={fuentes}
          nota={
            <p>
              Cociente de dos importes medios publicados, sin ajustar por la revalorización de las
              pensiones.
            </p>
          }
          comoLeerlo={
            <>
              {primero && ultimo && altasUltimo !== undefined && bajasUltimo !== undefined ? (
                <p>
                  En {ultimo.anio}, la pensión media de las altas de {rotulo} fue de{' '}
                  {euros(altasUltimo)} al mes y la de las bajas, de {euros(bajasUltimo)}: un
                  cociente de {decimal2(ultimo.valor)}. En {primero.anio} el cociente era{' '}
                  {decimal2(primero.valor)}.
                </p>
              ) : null}
              <p>
                El cociente compara las pensiones que entran con las que salen en el mismo año, que
                son grupos distintos de personas y de años de reconocimiento. No dice cuánto cambia
                el gasto total, que depende también del número de altas y de bajas.
              </p>
            </>
          }
        />
        <GraficoSeries
          titulo={`Pensión media de las altas y de las bajas: ${rotulo}`}
          titular={titularMedias}
          tipos={['observado']}
          descripcion="Importe medio mensual de las pensiones dadas de alta y de baja en cada año, tal como lo publica el Boletín de Estadísticas Laborales. Unidad: euros al mes."
          series={[
            { clave: 'altas', etiqueta: 'Altas', puntos: d.mediaAltas, color: 'pensiones' },
            { clave: 'bajas', etiqueta: 'Bajas', puntos: d.mediaBajas, color: 'pensiones-medio' },
          ]}
          unidadEje="Euros al mes"
          decimales={2}
          fuentes={fuentes}
          comoLeerlo={
            <p>
              Los importes están en euros corrientes de cada año, con el complemento a mínimos y sin
              las pagas extraordinarias.
            </p>
          }
        />
      </div>
      <BloqueDefiniciones>
        <DefinitionById id="efecto-sustitucion-pensiones" fuentes={fuentesDefinicionR14} />
      </BloqueDefiniciones>
    </>
  );
}
