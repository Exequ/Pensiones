import { useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { buscar, type EntradaBuscador, type TipoEntrada } from '../engine/buscador';
import { RUTAS_NAVEGACION, type SlugNavegable } from '../modules/navegacion';
import { SECCIONES } from '../modules/secciones';
import { PageIcon } from './PageIcon';
import './SearchBox.css';

const MAXIMO_DE_RESULTADOS = 8;

const QUE_ES: Readonly<Record<TipoEntrada, string>> = {
  pagina: '',
  apartado: '',
  grafico: ': gráfico',
  definicion: ': definición',
};

/** Lo que se puede pedir a la calculadora no está en su título ni en su descripción. */
const PALABRAS_DE_LA_CALCULADORA =
  'calculadora simulador cuánto cobraré jubilación anticipada demorada parcial activa flexible incapacidad viudedad orfandad autónomos';

const PAGINAS: readonly EntradaBuscador[] = RUTAS_NAVEGACION.map((r) => ({
  tipo: 'pagina',
  titulo: r.titulo,
  pagina: r.slug,
  texto: [
    r.resumenMenu,
    SECCIONES.find((s) => s.slug === r.slug)?.fraseIndice,
    r.slug === 'tu-pension' ? PALABRAS_DE_LA_CALCULADORA : undefined,
  ].join(' '),
}));

const enlaceDe = (slug: SlugNavegable) => RUTAS_NAVEGACION.find((r) => r.slug === slug);

/** Segunda línea de un resultado: la descripción de la página o en qué página está. */
function detalleDe(e: EntradaBuscador): string {
  const pagina = enlaceDe(e.pagina);
  return e.tipo === 'pagina'
    ? (pagina?.resumenMenu ?? '')
    : `${pagina?.titulo ?? ''}${QUE_ES[e.tipo]}`;
}

interface SearchBoxProps {
  readonly id: string;
  readonly campo: RefObject<HTMLInputElement | null>;
  readonly onElegir: () => void;
}

/**
 * Buscador de la web (fase UX10, propuesta B4): páginas, apartados, gráficos y definiciones por su título.
 * El índice es un fichero de la propia web que se carga al abrirlo; nada sale del navegador. Las flechas
 * recorren los resultados e Intro abre el primero.
 */
export function SearchBox({ id, campo, onElegir }: SearchBoxProps) {
  const [consulta, setConsulta] = useState('');
  const [entradas, setEntradas] = useState<readonly EntradaBuscador[]>(PAGINAS);
  const lista = useRef<HTMLUListElement>(null);
  const idCampo = useId();

  useEffect(() => {
    let vigente = true;
    import('../contenido/buscador/indice.json').then(
      (m) => {
        if (vigente) setEntradas([...PAGINAS, ...(m.default as readonly EntradaBuscador[])]);
      },
      () => {
        // Sin el índice, el buscador encuentra las páginas.
      },
    );
    return () => {
      vigente = false;
    };
  }, []);

  const resultados = buscar(consulta, entradas, MAXIMO_DE_RESULTADOS);
  const vacia = consulta.trim() === '';
  const enlaces = () => [...(lista.current?.querySelectorAll('a') ?? [])];
  const alPulsar = (evento: KeyboardEvent) => {
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
    const todos = enlaces();
    const actual = todos.findIndex((a) => a === document.activeElement);
    const siguiente = actual + (evento.key === 'ArrowDown' ? 1 : -1);
    if (siguiente >= todos.length) return;
    evento.preventDefault();
    if (siguiente < 0) campo.current?.focus();
    else todos[siguiente]?.focus();
  };

  return (
    // Las flechas son un atajo: los resultados son enlaces y se recorren también con el tabulador.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div id={id} className="buscador" onKeyDown={alPulsar}>
      <form
        role="search"
        className="buscador-formulario"
        onSubmit={(evento) => {
          evento.preventDefault();
          enlaces()[0]?.click();
        }}
      >
        <label htmlFor={idCampo}>Busca en páginas, gráficos y definiciones</label>
        <input
          ref={campo}
          id={idCampo}
          type="search"
          autoComplete="off"
          value={consulta}
          onChange={(evento) => {
            setConsulta(evento.target.value);
          }}
        />
      </form>
      <p
        role="status"
        className={vacia || resultados.length > 0 ? 'visualmente-oculto' : undefined}
      >
        {vacia
          ? null
          : resultados.length === 0
            ? `Nada con «${consulta.trim()}». Prueba con otra palabra.`
            : `Resultados: ${String(resultados.length)}`}
      </p>
      <ul ref={lista} className="buscador-resultados">
        {resultados.map((e) => (
          <li key={`${e.pagina}-${e.tipo}-${e.titulo}`} className="buscador-resultado">
            <PageIcon pagina={e.pagina} className="buscador-icono" />
            <span className="buscador-textos">
              <Link
                to={`/${e.pagina}`}
                state={
                  e.destino === undefined
                    ? null
                    : {
                        busqueda: {
                          destino: e.destino,
                          ...(e.tipo === 'grafico' ? { grafico: e.titulo } : {}),
                        },
                      }
                }
                onClick={onElegir}
              >
                {e.titulo}
              </Link>
              <span>{detalleDe(e)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
