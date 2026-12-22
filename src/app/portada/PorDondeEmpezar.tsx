import { Link } from 'react-router-dom';
import { RUTAS_NAVEGACION, type SlugNavegable } from '../../modules/navegacion';
import { PersonaDePuerta, type IdPuerta } from './Personas';
import './PorDondeEmpezar.css';

interface Puerta {
  readonly id: IdPuerta;
  readonly titulo: string;
  /** Páginas a las que lleva, con su nombre del menú. */
  readonly paginas: readonly SlugNavegable[];
}

/** Tres puertas según lo que busca quien llega (fase UX4, propuesta C6). */
const PUERTAS: readonly Puerta[] = [
  {
    id: 'calcular',
    titulo: 'Estima cuánto cobrarás',
    paginas: ['tu-pension', 'como-se-calcula'],
  },
  {
    id: 'entender',
    titulo: 'Entiende cómo se pagan las pensiones',
    paginas: ['financiacion-y-deficit', 'hucha'],
  },
  {
    id: 'comprobar',
    titulo: 'Comprueba algo que has oído',
    paginas: ['mitos-y-realidades', 'escala-del-gasto'],
  },
];

function enlaceDe(slug: SlugNavegable) {
  const enlace = RUTAS_NAVEGACION.find((e) => e.slug === slug);
  if (enlace === undefined) throw new Error(`Puerta a una página desconocida: ${slug}`);
  return enlace;
}

export function PorDondeEmpezar() {
  return (
    <section className="seccion" aria-labelledby="titulo-puertas">
      <h2 id="titulo-puertas">¿Por dónde empezar?</h2>
      <ul className="puertas">
        {PUERTAS.map((puerta) => (
          <li key={puerta.id} className="puerta">
            <PersonaDePuerta puerta={puerta.id} className="puerta-dibujo" />
            <h3 className="puerta-titulo">{puerta.titulo}</h3>
            <ul className="puerta-enlaces">
              {puerta.paginas.map(enlaceDe).map((e) => (
                <li key={e.slug}>
                  <Link to={e.ruta} className="enlace-suelto">
                    {e.titulo}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
