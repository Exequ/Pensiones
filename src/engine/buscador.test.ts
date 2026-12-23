import { describe, expect, it } from 'vitest';
import indice from '../contenido/buscador/indice.json';
import { buscar, palabrasDe, tituloDeGrafico, type EntradaBuscador } from './buscador';

const ENTRADAS: readonly EntradaBuscador[] = [
  { tipo: 'pagina', titulo: 'Tipos de pensión', pagina: 'tipos-de-pension', texto: 'Qué hay' },
  { tipo: 'apartado', titulo: 'Viudedad', pagina: 'tipos-de-pension', destino: 'a' },
  { tipo: 'grafico', titulo: 'Pensiones de viudedad por edad', pagina: 'reformas', destino: 'b' },
  { tipo: 'definicion', titulo: 'Carencia', pagina: 'como-se-calcula', destino: 'c' },
  { tipo: 'definicion', titulo: 'Carencia', pagina: 'mitos-y-realidades', destino: 'd' },
  { tipo: 'apartado', titulo: 'Ley', pagina: 'reformas', destino: 'e', texto: 'Factor nuevo' },
];
const titulos = (consulta: string, maximo = 8) =>
  buscar(consulta, ENTRADAS, maximo).map((e) => e.titulo);

describe('buscador', () => {
  it('no distingue tildes ni mayúsculas y encuentra mientras se escribe', () => {
    expect(palabrasDe('Pensión, ¿AÑO?')).toEqual(['pension', 'ano']);
    expect(titulos('VIUDE')).toEqual(['Viudedad', 'Pensiones de viudedad por edad']);
  });

  it('el plural encuentra el singular, y al revés', () => {
    expect(titulos('pensiones')).toEqual(['Tipos de pensión', 'Pensiones de viudedad por edad']);
    expect(titulos('pensión')).toEqual(titulos('pensiones'));
  });

  it('pide todas las palabras, sin contar las vacías', () => {
    expect(titulos('viudedad por edad')).toEqual(['Pensiones de viudedad por edad']);
    expect(titulos('la viudedad de Marte')).toEqual([]);
    expect(titulos('  ¿? ')).toEqual([]);
  });

  it('busca también en el texto que acompaña al título, con menos peso', () => {
    expect(titulos('factor')).toEqual(['Ley']);
  });

  it('una definición repetida en varias páginas sale una vez, y respeta el máximo', () => {
    expect(titulos('carencia')).toEqual(['Carencia']);
    expect(titulos('viudedad', 1)).toEqual(['Viudedad']);
  });

  it('el título de un gráfico va sin la opción elegida', () => {
    expect(tituloDeGrafico('Gasto  en pensiones · escenario base')).toBe('Gasto en pensiones');
  });

  it.each([
    ['viudedad', 'Viudedad'],
    ['factor de sostenibilidad', 'Ley 23/2013'],
    ['edad ordinaria', 'Edad ordinaria de jubilación por año'],
    ['base reguladora', 'Base reguladora'],
  ])('en el índice de la web, «%s» encuentra «%s»', (consulta, titulo) => {
    expect(
      buscar(consulta, indice as readonly EntradaBuscador[], 8).map((e) => e.titulo),
    ).toContain(titulo);
  });
});
