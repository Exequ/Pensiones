import * as Plot from '@observablehq/plot';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Dato } from '../engine/esquema-datos';
import { DataTable, type Columna, type ValorCelda } from './DataTable';
import { ListaFuentes } from './SourceLine';
import { fuentesUnicas } from './fuentes';
import { dividirNota } from '../engine/notas-plegables';
import { textoPlanoDeNota } from './textoNota';
import { crearGrupoDialogos, useDialogoModal, useDialogoUnico } from './dialogoModal';
import { aplicarEstiloCasa } from './estiloGrafico';
import { ChartReader } from './ChartReader';
import type { LecturaGrafico } from './lecturaGrafico';
import { DataTypeTags } from './DataTypeTags';
import type { TipoDato } from './tiposDato';
import { DentroDePlegable } from './plegable';
import { ChartDownload } from './ChartDownload';
import { ATRIBUTO_LINEA, dibujarLineas } from './dibujarLinea';
import { ETIQUETA_TIPO, ordenarTipos } from './tiposDato';
import './Chart.css';

export interface ContextoGrafico {
  /** Ancho disponible en píxeles. */
  readonly ancho: number;
  /** Alto en píxeles (el gráfico ampliado es más alto). */
  readonly alto: number;
}

interface ChartProps<F extends Record<string, ValorCelda>> {
  /** Título técnico: qué es el gráfico. Va en el figcaption, bajo el titular si lo hay. */
  titulo: string;
  /**
   * Titular (fase UX5): el resultado del gráfico en pocas palabras, calculado con sus datos. Sin él
   * (no hay una conclusión clara o los datos ya no la cumplen), el título hace de titular.
   */
  titular?: string | undefined;
  /** Qué son las cifras: dato observado, cálculo de la web o proyección. */
  tipos: readonly TipoDato[];
  /** Subtítulo: qué se mide y en qué unidades. */
  descripcion?: ReactNode;
  /** Opciones de Observable Plot. Recibe el ancho para adaptar marcas y márgenes. */
  opciones: (contexto: ContextoGrafico) => Plot.PlotOptions;
  /** Alto en píxeles (por defecto, 320). */
  alto?: number;
  /** Valores que se leen al señalar el gráfico o recorrerlo con las flechas (pueden depender del ancho). */
  lectura: LecturaGrafico | ((ancho: number) => LecturaGrafico);
  /** Alternativa accesible: los mismos datos en una tabla. Obligatoria. */
  tabla: {
    readonly titulo?: string;
    readonly columnas: readonly Columna<F>[];
    readonly filas: readonly F[];
    readonly filaDestacada?: number;
  };
  /** Datos con fuente. */
  fuentes?: Dato | readonly Dato[];
  /** Nota adicional bajo el gráfico (p. ej., «Datos ficticios»). */
  nota?: ReactNode;
  /** Frases de la nota que se ven sin abrir nada (por defecto, la primera). */
  frasesVisiblesNota?: number;
  /** «Cómo leerlo»: qué mide, qué significa subir o bajar y qué no dice. */
  comoLeerlo?: ReactNode;
  /** Dibujo de apoyo entre el título y el gráfico (la fila de personas). */
  apoyo?: ReactNode;
}

const ANCHO_INICIAL = 640;
/** El gráfico ampliado gana alto en proporción al normal (el ancho lo da el diálogo). */
const FACTOR_ALTO_AMPLIADO = 1.5;

/** Gráficos ampliados: solo uno abierto a la vez. */
const GRUPO_GRAFICOS = crearGrupoDialogos();

function useAncho(ref: React.RefObject<HTMLElement | null>): number {
  const [ancho, setAncho] = useState(ANCHO_INICIAL);
  useEffect(() => {
    const nodo = ref.current;
    if (!nodo) return;
    const medir = () => {
      const medido = Math.floor(nodo.getBoundingClientRect().width);
      if (medido > 0) setAncho(medido);
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => {
      observador.disconnect();
    };
  }, [ref]);
  return ancho;
}

interface LienzoProps {
  readonly titulo: string;
  readonly opciones: (contexto: ContextoGrafico) => Plot.PlotOptions;
  readonly alto: number;
  readonly lectura: LecturaGrafico | ((ancho: number) => LecturaGrafico);
  readonly ampliado?: boolean;
}

/**
 * El SVG de Observable Plot, dibujado al ancho del contenedor (medido con ResizeObserver), con la
 * lectura punto a punto encima. El gráfico ampliado se dibuja de nuevo con su propio ancho: no es un
 * escalado del pequeño.
 */
function LienzoGrafico({ titulo, opciones, alto, lectura, ampliado = false }: LienzoProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLDivElement>(null);
  const ancho = useAncho(contenedor);
  // La línea se dibuja una vez, la primera que se llega al gráfico; no al cambiar una opción.
  const yaDibujada = useRef(ampliado);
  const altoEfectivo = ampliado ? Math.round(alto * FACTOR_ALTO_AMPLIADO) : alto;

  const grafico = useMemo(() => {
    const nodo = Plot.plot({
      ...aplicarEstiloCasa(opciones({ ancho, alto: altoEfectivo }), ancho, altoEfectivo),
      ariaLabel: titulo,
      ariaDescription: 'Los datos del gráfico están disponibles en la tabla que lo acompaña.',
    });
    nodo.setAttribute('role', 'img');
    // El SVG es una imagen con nombre propio y tabla alternativa: las etiquetas ARIA
    // internas que añade Plot (aria-label en <g>) no aportan y no son válidas ahí.
    for (const interno of nodo.querySelectorAll('[aria-label]')) {
      if (interno.getAttribute('aria-label') === 'line') interno.setAttribute(ATRIBUTO_LINEA, '');
      interno.removeAttribute('aria-label');
    }
    return nodo;
  }, [opciones, ancho, altoEfectivo, titulo]);

  useEffect(() => {
    lienzo.current?.replaceChildren(grafico);
    const dejar = yaDibujada.current
      ? undefined
      : dibujarLineas(grafico, () => {
          yaDibujada.current = true;
        });
    return () => {
      dejar?.();
      grafico.remove();
    };
  }, [grafico]);

  return (
    <div
      className={ampliado ? 'grafico-lienzo grafico-lienzo--ampliado' : 'grafico-lienzo'}
      ref={contenedor}
    >
      <div ref={lienzo} />
      <ChartReader
        titulo={titulo}
        lectura={typeof lectura === 'function' ? lectura(ancho) : lectura}
        escalaX={grafico.scale('x')}
        escalaY={grafico.scale('y')}
        ancho={ancho}
        alto={altoEfectivo}
      />
    </div>
  );
}

type Panel = 'tabla' | 'lectura' | 'fuente' | 'descarga';

interface PieProps {
  readonly titulo: string;
  readonly tabla: ReactNode;
  /** Rótulo del panel de texto: «Cómo leerlo», o «Notas» si solo hay notas. */
  readonly rotuloLectura: string;
  readonly textoLectura: ReactNode;
  readonly fuentes?: Dato | readonly Dato[] | undefined;
  readonly panelInicial?: Panel | null;
  /** Panel «Descargar» (el gráfico ampliado no lo lleva). */
  readonly descarga?: ReactNode;
  /** Botón «Ampliar» (el gráfico ampliado no lo lleva). */
  readonly ampliar?: ReactNode;
}

/**
 * Fila de botones bajo el gráfico, la misma en toda la web: tabla, cómo leerlo, fuente, descargar y ampliar. Abre
 * una cosa cada vez, justo debajo. El contenido de la tabla y de «Cómo leerlo» está siempre en el DOM.
 */
function PieGrafico({
  titulo,
  tabla,
  rotuloLectura,
  textoLectura,
  fuentes,
  panelInicial = null,
  descarga,
  ampliar,
}: PieProps) {
  const id = useId();
  const [abierto, setAbierto] = useState<Panel | null>(panelInicial);
  const lista = fuentes === undefined ? [] : Array.isArray(fuentes) ? fuentes : [fuentes as Dato];
  const referencias = fuentesUnicas(lista);
  const boton = (panel: Panel, rotulo: string) => (
    <button
      type="button"
      className={`grafico-boton grafico-boton--${panel}`}
      aria-expanded={abierto === panel}
      aria-controls={`${id}-${panel}`}
      aria-label={`${rotulo}: ${titulo}`}
      onClick={() => {
        setAbierto((a) => (a === panel ? null : panel));
      }}
    >
      {rotulo}
    </button>
  );
  return (
    <div className="grafico-pie">
      <div className="grafico-botones">
        {boton('tabla', 'Tabla')}
        {textoLectura ? boton('lectura', rotuloLectura) : null}
        {referencias.length > 0
          ? boton('fuente', referencias.length === 1 ? 'Fuente' : 'Fuentes')
          : null}
        {descarga ? boton('descarga', 'Descargar') : null}
        {ampliar}
      </div>
      <div
        id={`${id}-tabla`}
        className="grafico-panel grafico-panel--tabla"
        hidden={abierto !== 'tabla'}
      >
        {tabla}
      </div>
      {textoLectura ? (
        <div
          id={`${id}-lectura`}
          className="grafico-panel grafico-panel--lectura"
          hidden={abierto !== 'lectura'}
        >
          <div className="como-leerlo-texto">
            <DentroDePlegable.Provider value>{textoLectura}</DentroDePlegable.Provider>
          </div>
        </div>
      ) : null}
      {referencias.length > 0 ? (
        <div
          id={`${id}-fuente`}
          className="grafico-panel grafico-panel--fuente"
          hidden={abierto !== 'fuente'}
        >
          {abierto === 'fuente' ? <ListaFuentes fuentes={referencias} /> : null}
        </div>
      ) : null}
      {descarga ? (
        <div
          id={`${id}-descarga`}
          className="grafico-panel grafico-panel--descarga"
          hidden={abierto !== 'descarga'}
        >
          {abierto === 'descarga' ? descarga : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Gráfico con el estilo de la casa: <figure> con <figcaption> (qué son las cifras, titular, título
 * técnico y qué mide), el SVG de Observable Plot, que se lee punto a punto con ratón, dedo o teclado, y
 * la fila de botones con la tabla equivalente, «Cómo leerlo», la fuente, «Descargar» y «Ampliar». El gráfico
 * ampliado se abre en un diálogo modal con el mismo contenido y con el estado actual de los controles
 * de la página (recibe las mismas opciones).
 */
export function Chart<F extends Record<string, ValorCelda>>({
  titulo,
  titular,
  tipos,
  descripcion,
  opciones,
  alto = 320,
  lectura,
  tabla,
  fuentes,
  nota,
  comoLeerlo,
  frasesVisiblesNota = 1,
  apoyo,
}: ChartProps<F>) {
  const botonAmpliar = useRef<HTMLButtonElement>(null);
  const { abierto, abrir, cerrar } = useDialogoUnico(GRUPO_GRAFICOS, botonAmpliar);
  // Fase RT: de una nota larga se ve la primera frase (el aviso); el resto va en «Cómo leerlo», o en
  // «Notas» si no hay «Cómo leerlo». El gráfico ampliado muestra la nota entera.
  const textoNota = typeof nota === 'string' ? nota : textoPlanoDeNota(nota);
  const notaDividida =
    textoNota !== null && textoNota.trim() !== ''
      ? dividirNota(textoNota, undefined, frasesVisiblesNota)
      : null;
  const notaVisible = notaDividida ? notaDividida.visible : nota;
  const restoNota = notaDividida && notaDividida.resto !== '' ? <p>{notaDividida.resto}</p> : null;
  const tablaDatos = (
    <DataTable
      titulo={tabla.titulo ?? titulo}
      columnas={tabla.columnas}
      filas={tabla.filas}
      deGrafico
      {...(tabla.filaDestacada === undefined ? {} : { filaDestacada: tabla.filaDestacada })}
    />
  );

  return (
    <>
      <figure className="grafico">
        <figcaption className="grafico-leyenda">
          <DataTypeTags tipos={tipos} />
          {titular === undefined ? null : <span className="grafico-titular">{titular}</span>}
          <span
            className={
              titular === undefined ? 'grafico-titulo grafico-titulo--solo' : 'grafico-titulo'
            }
          >
            {titulo}
          </span>
          {descripcion ? <span className="grafico-descripcion">{descripcion}</span> : null}
        </figcaption>
        {apoyo}
        <LienzoGrafico titulo={titulo} opciones={opciones} alto={alto} lectura={lectura} />
        {notaVisible ? <p className="grafico-nota">{notaVisible}</p> : null}
        <PieGrafico
          titulo={titulo}
          tabla={tablaDatos}
          rotuloLectura={comoLeerlo ? 'Cómo leerlo' : 'Notas'}
          textoLectura={
            comoLeerlo || restoNota ? (
              <>
                {restoNota}
                {comoLeerlo}
              </>
            ) : null
          }
          fuentes={fuentes}
          descarga={
            <ChartDownload
              titulo={titulo}
              onDatos={async () => {
                const { descargarDatos } = await import('./descargaGrafico');
                descargarDatos(tabla.titulo ?? titulo, tabla.columnas, tabla.filas);
              }}
              onImagen={async () => {
                const { descargarImagen } = await import('./descargaGrafico');
                const lista = fuentes === undefined ? [] : [fuentes].flat();
                await descargarImagen({
                  titulo,
                  titular,
                  etiquetas: ordenarTipos(tipos).map((t) => ETIQUETA_TIPO[t]),
                  descripcion: textoPlanoDeNota(descripcion) ?? undefined,
                  nota:
                    typeof notaVisible === 'string'
                      ? notaVisible
                      : (textoPlanoDeNota(notaVisible) ?? undefined),
                  fuentes: fuentesUnicas(lista).map((f) => f.texto),
                  opciones,
                  alto,
                });
              }}
            />
          }
          ampliar={
            <button
              ref={botonAmpliar}
              type="button"
              className="grafico-boton grafico-ampliar"
              aria-haspopup="dialog"
              aria-expanded={abierto}
              aria-label={`Ampliar: ${titulo}`}
              onClick={abierto ? cerrar : abrir}
            >
              Ampliar
            </button>
          }
        />
      </figure>
      {abierto ? (
        <DialogoGrafico titulo={titulo} titular={titular} onCerrar={cerrar}>
          <DataTypeTags tipos={tipos} />
          {descripcion ? <p className="grafico-dialogo-descripcion">{descripcion}</p> : null}
          <div
            className="grafico-dialogo-desplazable"
            role="region"
            aria-label={`Gráfico ampliado: ${titulo}`}
            tabIndex={0}
          >
            <LienzoGrafico
              titulo={titulo}
              opciones={opciones}
              alto={alto}
              lectura={lectura}
              ampliado
            />
          </div>
          {nota ? <p className="grafico-nota">{nota}</p> : null}
          <PieGrafico
            titulo={titulo}
            tabla={tablaDatos}
            rotuloLectura="Cómo leerlo"
            textoLectura={comoLeerlo}
            fuentes={fuentes}
            panelInicial="tabla"
          />
        </DialogoGrafico>
      ) : null}
    </>
  );
}

/** Diálogo modal del gráfico ampliado, con el patrón de foco del desplegable de fuentes. */
function DialogoGrafico({
  titulo,
  titular,
  onCerrar,
  children,
}: {
  readonly titulo: string;
  readonly titular: string | undefined;
  readonly onCerrar: () => void;
  readonly children: ReactNode;
}) {
  const idTitulo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const cerrarBoton = useRef<HTMLButtonElement>(null);
  useDialogoModal(dialogo, cerrarBoton, onCerrar);

  return (
    <dialog ref={dialogo} className="grafico-dialogo" aria-labelledby={idTitulo}>
      <div className="grafico-dialogo-cabecera">
        <div className="grafico-dialogo-titulos">
          {titular === undefined ? null : <p className="grafico-dialogo-titular">{titular}</p>}
          <p id={idTitulo} className="grafico-dialogo-titulo">
            {titulo}
          </p>
        </div>
        <button
          ref={cerrarBoton}
          type="button"
          className="grafico-dialogo-cerrar"
          onClick={onCerrar}
        >
          Cerrar
        </button>
      </div>
      <div className="grafico-dialogo-contenido">{children}</div>
    </dialog>
  );
}
