import './BarraCelda.css';

/** Barra fina proporcional a una cifra que va escrita al lado (tablas y listas de cifras). Es de apoyo. */
export function BarraCelda({ fraccion }: { readonly fraccion: number }) {
  return (
    <svg className="barra-celda" aria-hidden="true" focusable="false">
      <rect width={`${String(Math.round(fraccion * 1000) / 10)}%`} height="100%" />
    </svg>
  );
}
