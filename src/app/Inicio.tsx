import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { MarginNote } from '../components/MarginNote';
import { PageHeader } from '../components/PageHeader';
import { PageIcon } from '../components/PageIcon';
import { ENLACE_DIRECTO, GRUPOS_NAVEGACION } from '../modules/navegacion';
import { SECCIONES } from '../modules/secciones';
import { GrupoDePersonas } from './portada/Personas';
import { PorDondeEmpezar } from './portada/PorDondeEmpezar';
import { useTituloPagina } from './useTituloPagina';
import './Inicio.css';

/**
 * Bloque «Lo esencial» (fase RM): arrastra los cálculos de la brecha contributiva, de M7 y de M4, que
 * no deben engordar la carga inicial; se descarga en cuanto se pinta la portada.
 */
const MensajeCentral = lazy(() => import('./mensaje-central/MensajeCentral'));

/**
 * Contador de gasto público (fase RCG): va tras «¿Por dónde empezar?». Reúne los datos de la brecha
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

/**
 * Portada (orden de la fase UX4): apertura con dibujo y botón, «Lo esencial», «¿Por dónde empezar?»,
 * contador de gasto e índice de secciones, agrupado como el menú.
 */
export function Inicio() {
  useTituloPagina();
  return (
    <div className="contenedor pagina">
      <div className="articulo">
        <PageHeader
          antetitulo="Guía con datos"
          titulo="El sistema de pensiones español, explicado con datos"
          entradilla="Qué pensiones existen, cómo se calcula cada una, cómo se financia el sistema y qué dicen las estadísticas oficiales sobre su evolución. Cada cifra enlaza a su fuente e indica cuándo se consultó."
          accion={
            <Link to={ENLACE_DIRECTO.ruta} className="portada-boton">
              {ENLACE_DIRECTO.titulo}
            </Link>
          }
          nota={
            <MarginNote etiqueta="Sobre esta web">
              <p>Algunas secciones y datos pueden cambiar hasta la versión definitiva.</p>
            </MarginNote>
          }
          dibujo={<GrupoDePersonas className="portada-dibujo" />}
        />
      </div>

      <Suspense
        fallback={
          <p className="esencial-cargando texto-interfaz" role="status">
            Cargando lo esencial…
          </p>
        }
      >
        <MensajeCentral />
      </Suspense>

      <PorDondeEmpezar />

      <Suspense
        fallback={
          <p className="contador-cargando texto-interfaz" role="status">
            Cargando el contador de gasto…
          </p>
        }
      >
        <ContadorGasto />
      </Suspense>

      <section className="seccion" aria-labelledby="titulo-indice">
        <h2 id="titulo-indice" className="indice-titulo">
          Índice
        </h2>
        <div className="indice-grupos">
          {GRUPOS_INDICE.map(({ grupo, secciones }) => {
            const idGrupo = `indice-grupo-${grupo.id}`;
            return (
              <div key={grupo.id} className="indice-grupo" data-grupo={grupo.id}>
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
                      <p className="indice-resumen">{seccion.fraseIndice}</p>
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
