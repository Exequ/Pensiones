import { describe, expect, it } from 'vitest';
import { csvDeTabla, direccionDeLaPagina, nombreDeFichero } from './descargaGrafico';

describe('descarga de un gráfico', () => {
  it('el nombre del fichero sale del título, sin tildes y sin cortar palabras', () => {
    expect(nombreDeFichero('¿Cuánto cuesta el año?', 'csv')).toBe('cuanto-cuesta-el-ano.csv');
    const largo = nombreDeFichero('pensiones '.repeat(20), 'png');
    expect(largo).toMatch(/^(pensiones-)+pensiones\.png$/);
    expect(largo.length).toBeLessThanOrEqual(84);
    expect(nombreDeFichero('¿?', 'png')).toBe('grafico.png');
  });

  it('el CSV va con punto y coma, coma decimal y los porcentajes en tanto por ciento', () => {
    const csv = csvDeTabla(
      [
        { clave: 'anio', titulo: 'Año' },
        { clave: 'valor', titulo: 'Valor', tipo: 'numero' },
        { clave: 'parte', titulo: 'Parte', tipo: 'porcentaje' },
        { clave: 'nota', titulo: 'Nota; breve' },
      ],
      [
        { anio: '2024', valor: 1680.5, parte: 0.125, nota: 'con "comillas"' },
        { anio: '2025', valor: 0.1 + 0.2, parte: null, nota: null },
      ],
    );
    expect(csv.split('\r\n')).toEqual([
      'Año;Valor;Parte (%);"Nota; breve"',
      '2024;1680,5;12,5;"con ""comillas"""',
      '2025;0,3;;',
      '',
    ]);
  });

  it('la dirección no lleva los datos escritos en la calculadora', () => {
    const web = 'https://ejemplo.es/Pensiones/';
    expect(direccionDeLaPagina(`${web}#/tu-pension?v=1&nac=1961-11&base=2500`)).toBe(
      `${web}#/tu-pension`,
    );
    expect(direccionDeLaPagina(`${web}#/proyecciones?pestana=gasto`)).toBe(
      `${web}#/proyecciones?pestana=gasto`,
    );
    expect(direccionDeLaPagina(web)).toBe(`${web}#/`);
  });
});
