import type { EntradaIndice } from '../../components/anclas';

/** Apartados de la página «Cobrado frente a cotizado»: el mismo texto pinta el encabezado y el índice. Sin cifras. */
export const APARTADOS = {
  ejemplos: { destino: 'cc-ejemplos', titulo: 'Dos ejemplos' },
  calculo: { destino: 'cc-calculo', titulo: 'Elige la persona y las opciones del cálculo' },
  devesa: { destino: 'cc-devesa', titulo: 'Un cálculo publicado con las altas de jubilación' },
  lectura: { destino: 'cc-lectura', titulo: 'Cómo leer estas cifras y sus límites' },
  contraste: { destino: 'cc-contraste', titulo: 'Contraste con un cálculo publicado' },
} as const satisfies Record<string, EntradaIndice>;

export const INDICE: readonly EntradaIndice[] = [
  APARTADOS.ejemplos,
  APARTADOS.calculo,
  APARTADOS.devesa,
  APARTADOS.lectura,
];
