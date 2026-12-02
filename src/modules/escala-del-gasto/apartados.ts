import type { EntradaIndice } from '../../components/anclas';

/**
 * Apartados de la página: el mismo texto pinta el encabezado (`<h2>`) de cada pestaña. Sin cifras.
 */
export const APARTADOS = {
  tiempo: { destino: 'gasto-en-tiempo-de-pensiones', titulo: 'Gasto anual en tiempo de pensiones' },
  recaudacion: {
    destino: 'saldo-sobre-recaudacion',
    titulo: 'Saldo de la Seguridad Social como porcentaje de los ingresos por un impuesto',
  },
} as const satisfies Record<string, EntradaIndice>;
