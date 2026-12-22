import { PeopleRatio } from '../../components/PeopleRatio';
import { recorrido } from '../../engine/titulares';
import { DataTable } from '../../components/DataTable';
import { Definition } from '../../components/Definition';
import { MarginNote } from '../../components/MarginNote';
import { SourceLine } from '../../components/SourceLine';
import { extremos } from '../../engine/series-historicas';
import { GraficoSeries } from '../historico/GraficoSeries';
import { decimal2 } from '../historico/formatos';
import { datosCotizantes } from '../historico/datos-cotizantes';
import {
  DEFINICIONES_RELACION,
  MARCA_FECHAS_DISTINTAS,
  MARCA_MISMA_FECHA,
} from './definiciones-relacion';
import { APARTADOS } from './apartados';
import { Collapsible } from '../../components/Collapsible';

/** Relación entre afiliados y pensiones o pensionistas con las definiciones disponibles. */
export function Relacion() {
  const { relacion } = datosCotizantes();

  const filas = DEFINICIONES_RELACION.map((f) => {
    const serie = relacion[f.serie];
    const { primero, ultimo } = extremos(serie.puntos);
    return {
      definicion: f.definicion,
      cuenta: f.cuenta,
      numerador: f.numerador,
      fechaNumerador: f.fechaNumerador,
      denominador: f.denominador,
      fechaDenominador: f.fechaDenominador,
      marca: f.mismaFecha ? MARCA_MISMA_FECHA : MARCA_FECHAS_DISTINTAS,
      periodo:
        primero.anio === ultimo.anio ? String(ultimo.anio) : `${primero.anio} a ${ultimo.anio}`,
      ultimo: ultimo.valor,
      anioUltimo: String(ultimo.anio),
    };
  });

  const ultimoPension = (s: { puntos: readonly { anio: number; valor: number }[] }) =>
    s.puntos.at(-1);
  const pD = ultimoPension(relacion.porPensionDiciembre);
  const pA = ultimoPension(relacion.porPensionUltimoDia);
  const sD = ultimoPension(relacion.porPensionistaDiciembre);
  const sM = ultimoPension(relacion.porPensionistaMediaAnual);

  // Figuras de personas: el primer año y el último de la misma serie que dibuja el gráfico.
  const serieFiguras = extremos(relacion.porPensionistaDiciembre.puntos);
  const extremosPersona = [serieFiguras.primero, serieFiguras.ultimo].map((p) => ({
    rotulo: String(p.anio),
    valor: p.valor,
  }));

  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.relacion.destino}>
      <h2 id={APARTADOS.relacion.destino} tabIndex={-1}>
        {APARTADOS.relacion.titulo}
      </h2>
      <p>
        La relación entre afiliados y pensiones se calcula dividiendo una cifra de afiliados entre
        una de pensiones o de pensionistas.
      </p>
      <Collapsible titulo="Tres elecciones que cambian el resultado" tipo="metodo">
        <p>
          El resultado depende de tres elecciones: si el denominador cuenta pensiones o personas, si
          los afiliados son los de un mes concreto o la media del año, y en qué fecha se toma cada
          cifra. La Seguridad Social no publica esta razón como tal en sus ficheros: son cocientes
          calculados a partir de datos publicados. Aquí se muestran las seis definiciones
          disponibles, con la fecha de referencia de cada serie.
        </p>
      </Collapsible>
      <Definition termino="Razón entre afiliados y pensiones">
        Número de afiliados (numerador) dividido entre el de pensiones o pensionistas (denominador).
        Una razón de {decimal2(pD?.valor ?? 0)}, por ejemplo, significa que hay esa cantidad de
        afiliados por cada pensión en vigor.
      </Definition>
      <Definition termino="Afiliado">
        Una situación de alta en la Seguridad Social (la fuente cuenta relaciones laborales en alta,
        con pluriempleo), no una persona: quien tiene más de un alta cuenta más de una vez. Por eso
        la razón no es el número de cotizantes por pensionista.
      </Definition>
      <MarginNote etiqueta="Fechas de referencia">
        <p>
          La marca «{MARCA_MISMA_FECHA}» describe las parejas cuyo numerador y denominador se miden
          en fechas contiguas (el último día de diciembre y el primer día de enero siguiente), sin
          desfase de meses.
        </p>
        <Collapsible titulo="Por qué solo hay un año por pensionista" tipo="limites">
          <p>
            La definición por pensionista con esa pareja de fechas solo existe para un año, porque
            la Seguridad Social publica el número de pensionistas por mes únicamente del año en
            curso.
          </p>
        </Collapsible>
      </MarginNote>

      <div className="hist-definiciones">
        <DataTable
          titulo="Definiciones de la relación entre afiliados y pensiones o pensionistas"
          columnas={[
            { clave: 'definicion', titulo: 'Definición' },
            { clave: 'cuenta', titulo: 'El denominador cuenta' },
            { clave: 'numerador', titulo: 'Numerador' },
            { clave: 'fechaNumerador', titulo: 'Fecha de referencia del numerador' },
            { clave: 'denominador', titulo: 'Denominador' },
            { clave: 'fechaDenominador', titulo: 'Fecha de referencia del denominador' },
            { clave: 'marca', titulo: 'Fechas de referencia' },
            { clave: 'periodo', titulo: 'Años con dato' },
            { clave: 'anioUltimo', titulo: 'Último año' },
            { clave: 'ultimo', titulo: 'Valor del último año', tipo: 'numero', decimales: 2 },
          ]}
          filas={filas}
        />
        <SourceLine
          datos={[
            relacion.porPensionDiciembre.dato,
            relacion.porPensionUltimoDia.dato,
            relacion.porPensionistaUltimoDia.dato,
          ]}
          titulo="Definiciones de la relación entre afiliados y pensiones o pensionistas"
        />
      </div>

      <h3 id="relacion-perimetro">Perímetro</h3>
      <p>
        Los afiliados son los de los regímenes de la Seguridad Social y las pensiones son las
        contributivas del Sistema de la Seguridad Social, que gestionan el Instituto Nacional de la
        Seguridad Social y el Instituto Social de la Marina.
      </p>
      <Collapsible titulo="Qué queda fuera de estas series" tipo="limites">
        <p>
          El Régimen de Clases Pasivas del Estado es otro régimen, con su propia norma, y sus
          pensiones no figuran en estas series: la razón no recoge a ese colectivo ni en el
          numerador ni en el denominador.
        </p>
        <p>
          Los afiliados incluyen las situaciones de suspensión, los convenios especiales y los
          sistemas especiales: los datos de afiliación no los separan. La definición con cotizantes
          efectivos (sin suspendidos ni convenio especial) queda como dato pendiente.
        </p>
      </Collapsible>

      <GraficoSeries
        titulo="Afiliados por cada pensión contributiva"
        titular={recorrido({
          sujeto: 'La relación',
          puntos: relacion.porPensionDiciembre.puntos,
          valor: decimal2,
          unidad: 'afiliados por pensión',
        })}
        tipos={['calculo']}
        descripcion="Tres definiciones. Unidad: afiliados por pensión."
        series={[
          {
            clave: 'dic',
            color: 'tinta',
            etiqueta: 'Afiliados de diciembre',
            puntos: relacion.porPensionDiciembre.puntos,
          },
          {
            clave: 'media',
            color: 'neutro-medio',
            etiqueta: 'Afiliados medios del año',
            puntos: relacion.porPensionMediaAnual.puntos,
          },
          {
            clave: 'alt',
            color: 'apagado',
            etiqueta: 'Último día de diciembre y primer día de enero',
            puntos: relacion.porPensionUltimoDia.puntos,
          },
        ]}
        unidadEje="Afiliados por pensión"
        incluirCero={false}
        decimales={2}
        decimalesEje={1}
        fuentes={[
          relacion.porPensionDiciembre.dato,
          relacion.porPensionMediaAnual.dato,
          relacion.porPensionUltimoDia.dato,
        ]}
        nota="Cálculo de la web (cociente de dos series publicadas)."
        comoLeerlo={
          <>
            <p>
              En el último año las tres definiciones dan {decimal2(pD?.valor ?? 0)},{' '}
              {decimal2(pA?.valor ?? 0)} y{' '}
              {decimal2(ultimoPension(relacion.porPensionMediaAnual)?.valor ?? 0)} afiliados por
              pensión. Un valor más alto significa más afiliados por cada pensión en vigor; uno más
              bajo, menos.
            </p>
            <p>
              Las diferencias entre líneas proceden solo de la fecha y del tipo de cifra elegidos,
              no de datos distintos. La razón no dice cuánto se cotiza ni cuánto se cobra, ni
              cuántas personas afiliadas cotizan de forma efectiva.
            </p>
          </>
        }
      />

      <GraficoSeries
        titulo="Afiliados por cada pensionista"
        titular={recorrido({
          sujeto: 'La relación',
          puntos: relacion.porPensionistaDiciembre.puntos,
          valor: decimal2,
          unidad: 'afiliados por pensionista',
        })}
        tipos={['calculo']}
        apoyo={
          <PeopleRatio grupos={extremosPersona} numerador="afiliados" denominador="pensionista" />
        }
        descripcion="Dos definiciones y un punto de la tercera. Unidad: afiliados por pensionista (persona)."
        series={[
          {
            clave: 'dic',
            color: 'tinta',
            etiqueta: 'Afiliados de diciembre',
            puntos: relacion.porPensionistaDiciembre.puntos,
          },
          {
            clave: 'media',
            color: 'neutro-medio',
            etiqueta: 'Afiliados medios del año',
            puntos: relacion.porPensionistaMediaAnual.puntos,
          },
          {
            clave: 'alt',
            color: 'apagado',
            etiqueta: 'Último día de diciembre y primer día de enero',
            puntos: relacion.porPensionistaUltimoDia.puntos,
          },
        ]}
        unidadEje="Afiliados por pensionista"
        incluirCero={false}
        decimales={2}
        decimalesEje={1}
        fuentes={[
          relacion.porPensionistaDiciembre.dato,
          relacion.porPensionistaMediaAnual.dato,
          relacion.porPensionistaUltimoDia.dato,
        ]}
        nota="Cálculo de la web (cociente de dos series publicadas). La tercera definición solo tiene un año."
        comoLeerlo={
          <>
            <p>
              En el último año las definiciones con serie completa dan {decimal2(sD?.valor ?? 0)} y{' '}
              {decimal2(sM?.valor ?? 0)} afiliados por pensionista. Cuenta personas, no pensiones:
              quien cobra dos pensiones cuenta una vez.
            </p>
            <p>
              Para la misma fecha hay más afiliados por pensionista que por pensión, porque hay
              menos pensionistas que pensiones. La comparación entre ambos gráficos solo tiene
              sentido si se mantiene el mismo denominador.
            </p>
          </>
        }
      />
    </section>
  );
}
