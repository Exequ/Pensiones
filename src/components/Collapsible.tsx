import type { ReactNode } from 'react';
import type { EntradaIndice } from './anclas';
import {
  DentroDePlegable,
  TIPOS_PLEGABLE,
  useDentroDePlegable,
  type TipoPlegable,
} from './plegable';
import './Collapsible.css';

interface CollapsibleProps {
  /** Título corto del desplegable (el texto del `summary`, que es su nombre accesible). */
  readonly titulo: string;
  readonly children: ReactNode;
  /** Qué clase de contenido hay dentro: se ve al otro lado de la fila («Método», «Normas»…). */
  readonly tipo?: TipoPlegable | undefined;
  /**
   * De qué es el desplegable, cuando en la página hay varios con el mismo título: el nombre accesible
   * es «título: contexto» (empieza por el texto visible). No cambia lo que se ve.
   */
  readonly contexto?: string | undefined;
  /** `id` opcional del desplegable (para enlazarlo). */
  readonly id?: string;
  /** Clase adicional del contenedor. */
  readonly className?: string;
}

/**
 * Pliega su contenido tras `titulo` si no está ya dentro de un desplegable (fase RT); dentro de uno,
 * lo pinta tal cual. Lo usan las definiciones, que nunca se ven desplegadas al cargar la página.
 */
export function PlegableSiSuelto({
  titulo,
  tipo,
  encabezado,
  children,
}: {
  readonly titulo: string;
  readonly tipo?: TipoPlegable;
  /** Título que hace falta cuando no hay desplegable propio que lo diga. */
  readonly encabezado?: ReactNode;
  readonly children: ReactNode;
}) {
  const dentro = useDentroDePlegable();
  if (dentro)
    return (
      <>
        {encabezado}
        {children}
      </>
    );
  return (
    <Collapsible titulo={titulo} tipo={tipo}>
      {children}
    </Collapsible>
  );
}

/**
 * Desplegable de apoyo (fase RT): lo que no es imprescindible en la primera lectura («Cómo leerlo»,
 * «Definiciones y límites»…) va plegado en una fila con filetes que se pulsa entera (fase UX7, propuesta
 * F3). El título dice qué hay dentro y, si no es de los títulos fijos, lleva su tipo.
 *
 * Es un `<details>` nativo: cerrado por defecto, se abre con el teclado (Intro o Espacio sobre el
 * `summary`), su nombre accesible es el título y el contenido está siempre en el DOM (lo encuentran
 * la búsqueda del navegador, los lectores de pantalla al abrirlo y las pruebas de voz). Un enlace a un
 * encabezado de dentro lo abre (`irAEncabezado` en `anclas.ts`). Sin animación ni transición.
 */
export function Collapsible({ titulo, tipo, contexto, children, id, className }: CollapsibleProps) {
  // El nombre accesible contiene todo lo que se lee en la fila, el tipo incluido (WCAG 2.5.3).
  const visible = tipo === undefined ? titulo : `${titulo} ${TIPOS_PLEGABLE[tipo]}`;
  return (
    <details
      className={className === undefined ? 'plegable' : `plegable ${className}`}
      data-plegable=""
      {...(id === undefined ? {} : { id })}
    >
      <summary
        className="plegable-titulo"
        {...(contexto === undefined ? {} : { 'aria-label': `${visible}: ${contexto}` })}
      >
        <span className="plegable-nombre">{titulo}</span>
        {tipo === undefined ? null : (
          <>
            {' '}
            <span className="plegable-tipo">{TIPOS_PLEGABLE[tipo]}</span>
          </>
        )}
      </summary>
      <div className="plegable-contenido">
        <DentroDePlegable.Provider value>{children}</DentroDePlegable.Provider>
      </div>
    </details>
  );
}

/**
 * Apartado entero de una página en una fila cerrada (fase UX10): el encabezado, con el `id` al que
 * llevan el índice y los enlaces, es el título que se pulsa. Dentro, los desplegables siguen siéndolo.
 */
export function CollapsibleSection({
  apartado,
  children,
}: {
  readonly apartado: EntradaIndice;
  readonly children: ReactNode;
}) {
  return (
    <section className="plegable-seccion" aria-labelledby={apartado.destino}>
      <details className="plegable plegable-apartado" data-plegable="">
        <summary className="plegable-titulo">
          <h2 className="plegable-nombre" id={apartado.destino} tabIndex={-1}>
            {apartado.titulo}
          </h2>
        </summary>
        <div className="plegable-apartado-contenido prosa">{children}</div>
      </details>
    </section>
  );
}
