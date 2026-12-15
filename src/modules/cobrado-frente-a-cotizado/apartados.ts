import type { EntradaIndice } from '../../components/anclas';

/** Apartados de la página «Cobrado frente a cotizado»: el mismo texto pinta el encabezado y el índice. Sin cifras. */
export const APARTADOS = {
  ejemplos: { destino: 'cc-ejemplos', titulo: 'Dos ejemplos' },
  calculo: { destino: 'cc-calculo', titulo: 'Elige la persona y las opciones del cálculo' },
  noCotizado: { destino: 'cc-no-cotizado', titulo: '¿Quién recibe más dinero no cotizado?' },
  joven: { destino: 'cc-joven', titulo: 'Quien empieza a cotizar hoy' },
  devesa: { destino: 'cc-devesa', titulo: 'Un cálculo publicado con las altas de jubilación' },
  lectura: { destino: 'cc-lectura', titulo: 'Cómo leer estas cifras y sus límites' },
  contraste: { destino: 'cc-contraste', titulo: 'Contraste con un cálculo publicado' },
} as const satisfies Record<string, EntradaIndice>;

export const INDICE: readonly EntradaIndice[] = [
  APARTADOS.ejemplos,
  APARTADOS.calculo,
  APARTADOS.noCotizado,
  APARTADOS.joven,
  APARTADOS.devesa,
  APARTADOS.lectura,
];
