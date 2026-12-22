import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { MarginNote } from '../components/MarginNote';
import { PageHeader } from '../components/PageHeader';
import { PageIcon } from '../components/PageIcon';
import { GRUPOS_NAVEGACION } from '../modules/navegacion';
import { SECCIONES } from '../modules/secciones';
import { useTituloPagina } from './useTituloPagina';
import './Inicio.css';

/**
 * Bloque «Lo esencial» (fase RM): arrastra los cálculos de la brecha contributiva, de M7 y de M4, que
 * no deben engordar la carga inicial; se descarga en cuanto se pinta la portada.
 */
const MensajeCentral = lazy(() => import('./mensaje-central/MensajeCentral'));

/**
 * Contador de gasto público (fase RCG): va antes de «Lo esencial». Reúne los datos de la brecha
 * contributiva y de la COFOG, así que se descarga aparte de la portada.
 */
const ContadorGasto = lazy(() => import('./contador-gasto/ContadorGasto'));

/**
 * Secciones de cada grupo del menú, en su orden (los grupos salen de `GRUPOS_NAVEGACION`). Las
 * páginas generales («Fuentes») no tienen resumen y van en el pie.
 */
const GRUPOS_INDICE = GRUPOS_NAVEGACION.map((grupo) => ({
  grupo,
  secciones: grupo.enlaces.flatMap((e) => {
    const seccion = SECCIONES.find((s) => s.slug === e.slug);
    return seccion ? [seccion] : [];
  }),
})).filter((g) => g.secciones.length > 0);

/** Portada: presentación e índice de secciones, agrupado como el menú. */
export function Inicio() {
  useTituloPagina();
  return (
    <div className="contenedor pagina">
      <div className="articulo">
        <PageHeader
          antetitulo="Guía con datos"
          titulo="El sistema de pensiones español, explicado con datos"
          entradilla="Qué pensiones existen, cómo se calcula cada una, cómo se financia el sistema y qué dicen las estadísticas oficiales sobre su evolución. Cada cifra enlaza a su fuente e indica cuándo se consultó."
          nota={
            <MarginNote etiqueta="Sobre esta web">
              <p>Algunas secciones y datos pueden cambiar hasta la versión definitiva.</p>
            </MarginNote>
          }
        />
      </div>

      <Suspense
        fallback={
          <p className="contador-cargando texto-interfaz" role="status">
            Cargando el contador de gasto…
          </p>
        }
      >
        <ContadorGasto />
      </Suspense>

      <Suspense
        fallback={
          <p className="esencial-cargando texto-interfaz" role="status">
            Cargando lo esencial…
          </p>
        }
      >
        <MensajeCentral />
      </Suspense>

      <section className="seccion" aria-labelledby="titulo-indice">
        <h2 id="titulo-indice" className="indice-titulo">
          Índice
        </h2>
        <div className="indice-grupos">
          {GRUPOS_INDICE.map(({ grupo, secciones }) => {
            const idGrupo = `indice-grupo-${grupo.id}`;
            return (
              <div key={grupo.id} className="indice-grupo">
                {grupo.directo ? null : (
                  <p id={idGrupo} className="indice-grupo-titulo">
                    {grupo.titulo}
                  </p>
                )}
                <ol className="indice" {...(grupo.directo ? {} : { 'aria-labelledby': idGrupo })}>
                  {secciones.map((seccion) => (
                    <li key={seccion.slug} className="indice-elemento">
                      <PageIcon pagina={seccion.slug} className="indice-icono" />
                      <h3 className="indice-seccion">
                        <Link to={`/${seccion.slug}`}>{seccion.titulo}</Link>
                      </h3>
                      <p className="indice-resumen">{seccion.resumen}</p>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
