import { useTituloPagina } from '../../app/useTituloPagina';
import { Collapsible } from '../../components/Collapsible';
import { DataTable } from '../../components/DataTable';
import { SourceLine } from '../../components/SourceLine';
import { DefinicionBaseDeCotizacion } from '../historico/BaseDeCotizacion';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { fechaEnTexto } from './cuantias';
import { datosTipos } from './datos-tipos';
import { FichaPrestacion } from './FichaPrestacion';
import { ResumenPrestaciones } from './ResumenPrestaciones';
import { SeccionComplementos } from './SeccionComplementos';
import './TiposDePension.css';
import { APARTADOS, INDICE } from './apartados';
import { OnThisPage } from '../../components/OnThisPage';
import { PageHeader } from '../../components/PageHeader';

const seccion = buscarSeccion('tipos-de-pension');

/**
 * Módulo «tipos-de-pension»: una ficha por prestación (qué es, quién puede cobrarla, requisitos,
 * cuantías mínimas y máximas vigentes y cuántas hay; las normas, en «Fuentes»). Los textos normativos y las cifras
 * proceden de /data; la página no los escribe.
 */
export default function TiposDePension() {
  useTituloPagina(seccion.titulo);
  const d = datosTipos();

  const filasResumen = d.fichas.map((f) => {
    const principal = f.enVigor[0];
    return {
      prestacion: f.config.titulo,
      modalidad: f.config.modalidad === 'contributiva' ? 'Contributiva' : 'No contributiva',
      numero: principal?.numero ?? null,
      media: principal?.media ?? null,
      fecha: fechaEnTexto(f.fechaVigor, f.config.clase !== null),
    };
  });

  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <PageHeader
          pagina="tipos-de-pension"
          antetitulo={antetituloSeccion('tipos-de-pension')}
          titulo={seccion.titulo}
          entradilla={seccion.resumen}
        />
        <OnThisPage entradas={INDICE} />

        <section className="seccion prosa" aria-labelledby={APARTADOS.panorama.destino}>
          <h2 id={APARTADOS.panorama.destino} tabIndex={-1}>
            {APARTADOS.panorama.titulo}
          </h2>
          <p>
            Las contributivas se cuentan en diciembre del último año publicado y las no
            contributivas, en la nómina del último mes de la fuente. Los dos recuentos son de
            pensiones, no de personas.
          </p>
          <Collapsible titulo="De dónde sale cada pensión media" tipo="metodo">
            <p>
              Vienen de fuentes distintas: la pensión media de las contributivas es la que publica
              la Seguridad Social y la de las no contributivas es el importe bruto de la nómina
              entre el número de pensiones.
            </p>
          </Collapsible>
          <ResumenPrestaciones fichas={d.fichas} />
          <p className="tipos-pie">
            Cuántas pensiones hay no dice cuántas personas las cobran ni cuál es la cuantía de una
            pensión nueva: la media incluye pensiones de todas las fechas de alta.
          </p>
          <SourceLine
            datos={d.fichas.flatMap((f) => (f.enVigor[0] ? [f.enVigor[0].dato] : []))}
            titulo="Pensiones en vigor y pensión media de cada prestación"
          />
          <Collapsible titulo="La comparación en una tabla" tipo="tabla">
            <DataTable
              titulo="Pensiones en vigor y pensión media de cada prestación"
              columnas={[
                { clave: 'prestacion', titulo: 'Prestación' },
                { clave: 'modalidad', titulo: 'Modalidad' },
                { clave: 'numero', titulo: 'Pensiones', tipo: 'numero', decimales: 0 },
                { clave: 'media', titulo: 'Pensión media al mes', tipo: 'euros', decimales: 2 },
                { clave: 'fecha', titulo: 'Fecha' },
              ]}
              filas={filasResumen}
            />
          </Collapsible>
        </section>

        <section className="seccion prosa" aria-labelledby={APARTADOS.fichas.destino}>
          <h2 id={APARTADOS.fichas.destino} tabIndex={-1}>
            {APARTADOS.fichas.titulo}
          </h2>
          <p>
            Cada ficha resume qué es la prestación, quién puede cobrarla y qué exige. Las cuantías
            mínimas y máximas son las vigentes en {d.anioCuantias}.
          </p>
          <DefinicionBaseDeCotizacion />
          {d.fichas.map((f) => (
            <FichaPrestacion key={f.config.id} ficha={f} />
          ))}
        </section>

        <SeccionComplementos />

        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
