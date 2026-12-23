import { Collapsible } from '../../components/Collapsible';
import { nombreDeFichero } from './nombres';
import { REPOSITORIO, RESPALDO, type IdApartado } from './respaldo';

/** Enlace a un fichero del repositorio (rama principal), con su nombre legible. */
export function EnlaceFichero({ fichero, nombre }: { fichero: string; nombre?: string }) {
  return (
    <a href={`${REPOSITORIO}/blob/main/${fichero}`} rel="noopener noreferrer">
      {nombre ?? nombreDeFichero(fichero)}
    </a>
  );
}

/** «Dónde consta»: los ficheros del repositorio que respaldan lo que dice un apartado. */
export function Respaldo({ apartado }: { apartado: IdApartado }) {
  const entradas = RESPALDO[apartado];
  if (entradas.length === 0) return null;
  return (
    <div className="met-respaldo">
      <h3 id={`met-${apartado}-respaldo`}>Dónde consta</h3>
      <Collapsible titulo="Ver los ficheros" tipo="lista">
        <ul aria-labelledby={`met-${apartado}-respaldo`}>
          {entradas.map((r) => (
            <li key={`${r.fichero}|${r.contiene}`}>
              <EnlaceFichero fichero={r.fichero} />{' '}
              <span className="met-respaldo-para">{r.para}</span>
            </li>
          ))}
        </ul>
      </Collapsible>
    </div>
  );
}
