import { EnlaceFichero } from './Respaldo';
import { LIMITES } from './respaldo';
import { tituloApartado } from './apartados';

/** Apartado «Límites de la web» (fase RV: los límites generales se explican aquí una vez). */
export function SeccionLimites() {
  return (
    <section
      className="seccion prosa met-seccion"
      id="met-limites"
      aria-labelledby="met-limites-titulo"
    >
      <h2 id="met-limites-titulo" tabIndex={-1}>
        {tituloApartado('met-limites')}
      </h2>
      <p>
        Los límites generales de los datos y los cálculos se explican aquí una vez; los de cada
        cifra están en los desplegables de su sección. Cuando la norma admite más de una
        interpretación, el cálculo aplica la más extendida y lo indica junto al resultado. Junto a
        cada límite, el fichero donde consta:
      </p>
      <ul className="met-limites">
        {LIMITES.map((l) => (
          <li key={l.texto}>
            {l.texto} <span className="met-respaldo-para">Consta en </span>
            <EnlaceFichero fichero={l.fichero} />.
          </li>
        ))}
      </ul>
    </section>
  );
}
