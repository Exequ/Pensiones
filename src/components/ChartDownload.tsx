import { useState } from 'react';

interface ChartDownloadProps {
  readonly titulo: string;
  readonly onImagen: () => Promise<void>;
  readonly onDatos: () => Promise<void>;
}

/** Panel «Descargar» de un gráfico: la imagen, con su fuente, y los datos de la tabla (fase UX10). */
export function ChartDownload({ titulo, onImagen, onDatos }: ChartDownloadProps) {
  const [estado, setEstado] = useState<'nada' | 'preparando' | 'lista' | 'fallo'>('nada');
  const pulsar = (accion: () => Promise<void>) => () => {
    setEstado('preparando');
    accion().then(
      () => {
        setEstado('lista');
      },
      () => {
        setEstado('fallo');
      },
    );
  };
  return (
    <div className="grafico-descarga">
      <button
        type="button"
        className="grafico-descarga-boton"
        aria-label={`Imagen (PNG): ${titulo}`}
        onClick={pulsar(onImagen)}
      >
        Imagen (PNG)
      </button>
      <button
        type="button"
        className="grafico-descarga-boton"
        aria-label={`Datos (CSV): ${titulo}`}
        onClick={pulsar(onDatos)}
      >
        Datos (CSV)
      </button>
      <p role="status">
        {estado === 'preparando' ? 'Preparando la descarga…' : null}
        {estado === 'lista' ? 'Descarga lista.' : null}
        {estado === 'fallo' ? 'No se ha podido descargar. Prueba a recargar la página.' : null}
      </p>
    </div>
  );
}
