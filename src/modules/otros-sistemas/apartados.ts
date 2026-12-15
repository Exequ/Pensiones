import type { EntradaIndice } from '../../components/anclas';

/**
 * Apartados de la página: el mismo texto pinta el encabezado (`<h2>`) y su entrada en el índice
 * «En esta página». Sin cifras.
 */
export const APARTADOS = {
  comparar: {
    destino: 'comparar',
    titulo: 'Qué países se comparan y por qué no son directamente comparables',
  },
  gasto: { destino: 'gasto', titulo: 'Gasto en pensiones sobre el PIB según cada fuente' },
  perimetro: { destino: 'perimetro', titulo: 'Qué incluye cada medida del gasto' },
  brecha: {
    destino: 'cotizaciones-y-gasto',
    titulo: '¿Cuánto del gasto en pensiones contributivas pagan las cotizaciones en otros países?',
  },
  edad: { destino: 'edad', titulo: 'Edad de jubilación' },
  reposicion: { destino: 'reposicion', titulo: 'Tasa de reposición teórica' },
  estructura: { destino: 'estructura', titulo: 'Cómo se organizan los sistemas' },
  fichas: { destino: 'fichas', titulo: 'Fichas de Suecia, Italia, Estados Unidos y Canadá' },
  principios: {
    destino: 'principios',
    titulo: 'Cinco preguntas de diseño: Suecia, Estados Unidos y España',
  },
  ajuste: { destino: 'ajuste', titulo: 'Países con mecanismo de ajuste automático' },
  fondos: { destino: 'fondos', titulo: 'Fondos colchón' },
} as const satisfies Record<string, EntradaIndice>;

export const INDICE: readonly EntradaIndice[] = Object.values(APARTADOS);
