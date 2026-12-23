import type { ReactNode } from 'react';
import { Field } from '../../components/Field';
import { InternalLink } from '../../components/InternalLink';
import { idComoFunciona, MODELO_DE, nombreModelo, type IdPestana } from './apartados';
import { textoDeModelo } from './textos-modelo';

/**
 * Nombre del modelo que calcula las cifras de un apartado, en pequeño bajo su encabezado: lleva al
 * desplegable que lo explica.
 */
export function NombreDelModelo({ pestana }: { pestana: IdPestana }) {
  return (
    <p className="proy-modelo">
      Cálculo del{' '}
      <InternalLink destino={idComoFunciona(pestana)}>{nombreModelo(pestana)}</InternalLink>
    </p>
  );
}

/**
 * Apartado plegable «Cómo funciona el modelo…», redactado en lenguaje llano a partir de la descripción
 * del modelo en `docs/modelos/`. No añade nada que esa descripción no diga, salvo qué es su nombre corto.
 */
export function ComoFunciona({ pestana, children }: { pestana: IdPestana; children: ReactNode }) {
  return (
    <details className="proy-funciona" id={idComoFunciona(pestana)}>
      <summary>Cómo funciona el {nombreModelo(pestana)}</summary>
      <div className="proy-funciona-contenido prosa">
        <p>
          <strong>Qué es {MODELO_DE[pestana].corto}.</strong> Es el nombre corto que da la web a
          este modelo, uno de los cálculos propios de los que salen las proyecciones de la página.
        </p>
        {children}
      </div>
    </details>
  );
}

/** Lista de variables con la descripción que figura en los metadatos del fichero de /data. */
export function ListaVariables({
  columnas,
}: {
  columnas: readonly { readonly id: string; readonly descripcion: string }[];
}) {
  return (
    <ul className="hist-estado-lista">
      {columnas.map((c) => (
        <li key={c.id}>{textoDeModelo(c.descripcion)}</li>
      ))}
    </ul>
  );
}

interface SelectorAnioProps {
  readonly etiqueta: string;
  readonly anios: readonly number[];
  readonly valor: number;
  readonly onCambio: (anio: number) => void;
}

/** Selector de año con la lista de años que hay en los datos. */
export function SelectorAnio({ etiqueta, anios, valor, onCambio }: SelectorAnioProps) {
  return (
    <div className="proy-selector">
      <Field etiqueta={etiqueta}>
        {(atributos) => (
          <select
            {...atributos}
            value={String(valor)}
            onChange={(e) => {
              onCambio(Number(e.target.value));
            }}
          >
            {anios.map((anio) => (
              <option key={anio} value={String(anio)}>
                {anio}
              </option>
            ))}
          </select>
        )}
      </Field>
    </div>
  );
}
