import { Link } from 'react-router-dom';
import { MESES_DEL_ANIO } from '../../engine/fondo-reserva';
import { formatearPorcentaje } from '../../engine/formato';
import { titularCoberturaDelFondo } from '../../engine/titulares';
import { decimal1 } from '../historico/formatos';
import { APARTADOS as APARTADOS_PROYECCIONES } from '../proyecciones/apartados';
import { GraficoProyeccion } from '../proyecciones/GraficoProyeccion';
import type { SerieProyectada } from '../proyecciones/grafico-proyeccion';
import { ANCLA_SALDOS, RUTA_PROYECCIONES } from '../proyecciones/ids-financiero';
import { APARTADOS } from './apartados';
import { fondoProyectado } from './datos-fondo-proyectado';

const REFERENCIA = {
  etiqueta: `Un año de gasto: ${String(MESES_DEL_ANIO)} meses`,
  valor: MESES_DEL_ANIO,
};

const porcentaje = (fraccion: number): string => formatearPorcentaje(fraccion, { maxDecimales: 1 });

/** Cuándo cubriría el Fondo un año de gasto, según el modelo financiero de la web (fase UX10). */
export function SeccionUnAnio() {
  const { cobertura: c, dato, modelo, escenario } = fondoProyectado();
  const segun = `la proyección del modelo ${modelo}`;
  const series: SerieProyectada[] = [
    {
      clave: 'meses',
      etiqueta: 'Meses que cubre el Fondo',
      proyeccion: c.meses,
      origen: 'modelo',
      color: 'fondo-reserva',
    },
  ];
  const supuestos = `crecimiento real de los salarios del ${porcentaje(escenario.g)} e IPC del ${porcentaje(escenario.ipc)}, con la legislación congelada`;
  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.unAnio.destino}>
      <h2 id={APARTADOS.unAnio.destino} tabIndex={-1}>
        {APARTADOS.unAnio.titulo}
      </h2>
      <p>
        {c.primerAnioEntero === null ? (
          <>
            <strong>Nunca hasta {c.ultimoAnio}, con la ley actual.</strong> El Fondo no llega a{' '}
            {REFERENCIA.valor} meses de gasto en ningún año de la proyección.
          </>
        ) : (
          <>
            <strong>En {c.primerAnioEntero}, con la ley actual.</strong> Es el primer año de la
            proyección en que llega a {REFERENCIA.valor} meses de gasto.
          </>
        )}
      </p>
      <GraficoProyeccion
        titulo="Meses de gasto en pensiones que cubre el Fondo de Reserva: proyección, escenario base"
        titular={titularCoberturaDelFondo(c.maximo, segun)}
        descripcion={`Valor del Fondo a fin de año entre el gasto del año en pensiones contributivas, por doce. Escenario base: ${supuestos}. Unidad: meses de gasto.`}
        series={series}
        referencia={REFERENCIA}
        unidadEje="Meses de gasto"
        decimales={1}
        incluirCero
        alto={380}
        fuentes={dato}
        nota="Cálculo de la web con el valor del Fondo y el gasto del modelo, los dos en euros corrientes."
        comoLeerlo={
          <>
            <p>
              Si la línea llegara a la de {REFERENCIA.valor} meses, el Fondo podría pagar un año
              entero de pensiones contributivas. Sube mientras el Fondo recibe dinero más deprisa de
              lo que crece el gasto
              {c.primeraDisposicion === null
                ? ''
                : ` y baja después de ${String(c.maximo.anio)}, por lo que sale del Fondo para cubrir déficit, desde ${String(c.primeraDisposicion)}`}
              .
            </p>
            <p>
              El Fondo crece en el modelo con la cotización del MEI y con una rentabilidad
              constante, a partir de su precio de adquisición. El valor de cada año y los demás
              escenarios están en{' '}
              <Link to={RUTA_PROYECCIONES} state={{ ancla: ANCLA_SALDOS }}>
                «{APARTADOS_PROYECCIONES.saldos.titulo}», en «Proyecciones»
              </Link>
              .
            </p>
          </>
        }
      />
      {c.primeraDisposicion === null ? null : (
        <p>
          Si no saliera dinero del Fondo, en {c.ultimoAnio} cubriría{' '}
          {decimal1(c.mesesSinDisposiciones)} meses, sin contar los rendimientos de ese dinero.
        </p>
      )}
    </section>
  );
}
