import { BarraCelda } from './BarraCelda';
import './FigureList.css';

interface FigureListProps {
  /** Nombre de la lista para el lector de pantalla. */
  readonly etiqueta: string;
  readonly cifras: readonly {
    readonly nombre: string;
    readonly valor: number;
    readonly texto: string;
  }[];
}

/** Serie corta de cifras de un párrafo, alineadas y con su barra (fase UX10, propuesta D5). */
export function FigureList({ etiqueta, cifras }: FigureListProps) {
  const maximo = Math.max(...cifras.map((c) => c.valor));
  return (
    <ul className="lista-cifras" aria-label={etiqueta}>
      {cifras.map((c) => (
        <li key={c.nombre}>
          <span>{c.nombre}</span>
          <BarraCelda fraccion={c.valor / maximo} />
          <span className="lista-cifras-valor">{c.texto}</span>
        </li>
      ))}
    </ul>
  );
}
