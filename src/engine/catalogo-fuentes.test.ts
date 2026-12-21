import { describe, expect, it } from 'vitest';
import {
  agruparFuentes,
  dominioDe,
  organismoDe,
  type RegistroFuente,
  type ReglaOrganismo,
} from './catalogo-fuentes';

const REGLAS: ReglaOrganismo[] = [
  {
    id: 'ine',
    nombre: 'Instituto Nacional de Estadística',
    editores: ['\\(INE\\)'],
    dominios: ['ine.es'],
  },
  { id: 'boe', nombre: 'Boletín Oficial del Estado', editores: ['^Boletín'], dominios: ['boe.es'] },
];

const r = (parcial: Partial<RegistroFuente> & { url: string }): RegistroFuente => ({
  titulo: 'Título',
  editor: 'Editor',
  fecha: '2026-11-01',
  paginas: [],
  ...parcial,
});

describe('organismo de una fuente', () => {
  it('se deduce primero del editor, después del dominio y, si no, es «Otros»', () => {
    expect(organismoDe('Instituto Nacional de Estadística (INE)', 'https://x.org', REGLAS).id).toBe(
      'ine',
    );
    expect(organismoDe('Desconocido', 'https://servicios.ine.es/a', REGLAS).id).toBe('ine');
    expect(organismoDe('Desconocido', 'https://www.boe.es/b', REGLAS).id).toBe('boe');
    expect(organismoDe('Desconocido', 'https://ejemplo.org', REGLAS).id).toBe('otros');
    // El dominio no coincide por una terminación parcial («noine.es»).
    expect(organismoDe('Desconocido', 'https://noine.es', REGLAS).id).toBe('otros');
  });

  it('extrae el dominio sin «www.»', () => {
    expect(dominioDe('https://www.boe.es/x')).toBe('boe.es');
    expect(dominioDe('no es una url')).toBe('');
  });
});

describe('agrupación del catálogo', () => {
  it('varias direcciones con el mismo texto corto son una sola entrada, con las demás como adicionales', () => {
    const c = agruparFuentes(
      [
        r({ url: 'https://www.ine.es/2', editor: 'X (INE)', titulo: 'Tabla', paginas: ['b'] }),
        r({ url: 'https://www.ine.es/1', editor: 'X (INE)', titulo: 'Tabla', paginas: ['a'] }),
        r({ url: 'https://www.ine.es/3', editor: 'X (INE)', titulo: 'Otra' }),
      ],
      REGLAS,
      ['a', 'b'],
    );
    const fuentes = c.organismos[0]?.fuentes ?? [];
    expect(fuentes.map((f) => f.titulo)).toEqual(['X, Otra', 'X, Tabla']);
    expect(fuentes[0]?.urlsAdicionales).toBeUndefined();
    expect(fuentes[1]?.url).toBe('https://www.ine.es/1');
    expect(fuentes[1]?.urlsAdicionales).toEqual(['https://www.ine.es/2']);
    expect(fuentes[1]?.paginas).toEqual(['a', 'b']);
    expect(c.totalFuentes).toBe(2);
  });

  it('une las apariciones de una misma dirección, con la fecha más reciente y la unión de páginas', () => {
    const c = agruparFuentes(
      [
        r({
          url: 'https://www.ine.es/a',
          titulo: 'B',
          editor: 'INE (INE)',
          fecha: '2026-10-01',
          paginas: ['hucha'],
        }),
        r({
          url: 'https://www.ine.es/a',
          titulo: 'B',
          editor: 'INE (INE)',
          fecha: '2026-11-15T10:00:00Z',
          paginas: ['reformas'],
        }),
        r({
          url: 'https://www.ine.es/a',
          titulo: 'A',
          editor: 'INE (INE)',
          fecha: null,
          paginas: ['hucha'],
        }),
      ],
      REGLAS,
      ['reformas', 'hucha'],
    );
    expect(c.totalFuentes).toBe(1);
    const f = c.organismos[0]?.fuentes[0];
    expect(f?.titulo).toBe('INE, B');
    expect(f?.fechaConsulta).toBe('2026-11-15');
    expect(f?.paginas).toEqual(['reformas', 'hucha']);
  });

  it('ordena organismos por nombre («Otros» al final) y fuentes por título; informa de los editores en «Otros»', () => {
    const c = agruparFuentes(
      [
        r({ url: 'https://ejemplo.org/1', editor: 'Editor desconocido', titulo: 'Zeta' }),
        r({ url: 'https://www.ine.es/2', editor: 'X (INE)', titulo: 'Beta' }),
        r({ url: 'https://www.ine.es/1', editor: 'X (INE)', titulo: 'Alfa' }),
        r({ url: 'https://www.boe.es/1', editor: 'Boletín', titulo: 'Ley' }),
      ],
      REGLAS,
      [],
    );
    expect(c.organismos.map((o) => o.id)).toEqual(['boe', 'ine', 'otros']);
    expect(c.organismos[1]?.fuentes.map((f) => f.titulo)).toEqual(['X, Alfa', 'X, Beta']);
    expect(c.editoresEnOtros).toEqual(['Editor desconocido']);
  });

  it('es determinista: el orden de entrada no cambia el resultado', () => {
    const registros = [
      r({ url: 'https://www.ine.es/2', editor: 'X (INE)', titulo: 'Beta', paginas: ['b', 'a'] }),
      r({ url: 'https://www.ine.es/1', editor: 'X (INE)', titulo: 'Alfa' }),
    ];
    expect(agruparFuentes(registros, REGLAS, ['a', 'b'])).toEqual(
      agruparFuentes([...registros].reverse(), REGLAS, ['a', 'b']),
    );
  });
});
