/** Lógica de la fase UX6: ejemplos para empezar, línea de vida, barras de los requisitos y apartados. */
import { describe, expect, it } from 'vitest';
import { apartadoConErrores } from './apartados';
import { calcularTuPension } from './calcular';
import { ejemplosParaEmpezar } from './ejemplos';
import { lineaDeVida } from './linea-de-vida';
import { analizarTramos, formularioAEntrada } from './mapeador';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { barraDeRequisito } from './presentador';
import { FORMULARIO_BASE, FORMULARIO_INCAPACIDAD, FORMULARIO_VIUDEDAD } from './pruebas';
import { catalogoPorDefecto } from './referencias-datos';
import { tramoVacio } from './tramos';

const catalogo = catalogoPorDefecto();
const deps = {
  fabricaMotor: crearMotorDelRepositorio,
  leerReferencia: leerReferenciaDeRepositorio,
  catalogo,
};

describe('ejemplos para empezar (G4)', () => {
  const ejemplos = ejemplosParaEmpezar();

  it('son tres, sin nombres de persona y con la descripción de sus propias fechas', () => {
    expect(ejemplos.map((e) => e.titulo)).toEqual([
      'Jubilación ordinaria con carrera completa',
      'Jubilación anticipada voluntaria',
      'Jubilación demorada',
    ]);
    for (const e of ejemplos) {
      const f = e.aplicar(FORMULARIO_BASE);
      expect(e.descripcion).toBe(
        `Nace en ${f.nacimientoAnio}, cotiza desde ${f.inicioAnio} y se jubila en ${f.hechoCausanteAnio}.`,
      );
    }
  });

  it.each(ejemplos)('$titulo: el motor lo calcula y cumple los requisitos', (ejemplo) => {
    const r = calcularTuPension(ejemplo.aplicar(FORMULARIO_BASE), deps);
    expect(r.tipo === 'resultado' && r.modelo.cumpleRequisitos).toBe(true);
  });

  it('sustituyen los datos de otro caso: régimen, meses sin cotizar y tramos vuelven al inicio', () => {
    const f = ejemplos[1]!.aplicar(FORMULARIO_BASE);
    expect(f).toMatchObject({ regimen: 'general', tipoCarrera: 'simple', mesesSinCotizar: '0' });
    expect(f).toMatchObject({
      modalidad: 'anticipada-voluntaria',
      edadAnios: '64',
      edadMeses: '0',
    });
  });
});

describe('línea de vida (G6)', () => {
  /** Meses distintos de la carrera que recibe el motor. */
  const mesesDelMotor = (f: typeof FORMULARIO_BASE): number => {
    const m = formularioAEntrada(f, catalogo);
    if (!m.ok) throw new Error('formulario no válido');
    const meses = new Set<number>();
    for (const p of m.entrada.carrera) {
      const [a1 = 0, m1 = 0] = p.desde.split('-').map(Number);
      const [a2 = 0, m2 = 0] = p.hasta.split('-').map(Number);
      for (let x = a1 * 12 + m1; x <= a2 * 12 + m2; x++) meses.add(x);
    }
    return meses.size;
  };

  it('reparte la vida en proporción y cuenta los mismos meses que el motor', () => {
    const l = lineaDeVida(FORMULARIO_BASE, undefined)!;
    // Nace en 1961, cotiza desde los 25 años y se jubila a los 65.
    expect(l.posicionInicio).toBeCloseTo((25 / 65) * 100, 10);
    expect(l.segmentos).toHaveLength(1);
    expect(l.segmentos[0]!.desde + l.segmentos[0]!.ancho).toBeCloseTo(100, 10);
    expect(l.mesesCotizados).toBe(480);
    expect(l.mesesCotizados).toBe(mesesDelMotor(FORMULARIO_BASE));
  });

  it('con meses sin cotizar deja un hueco', () => {
    const f = { ...FORMULARIO_BASE, mesesSinCotizar: '24' };
    const l = lineaDeVida(f, undefined)!;
    expect(l.segmentos).toHaveLength(2);
    expect(l.mesesCotizados).toBe(456);
    expect(l.mesesCotizados).toBe(mesesDelMotor(f));
  });

  it('con la carrera por tramos usa los tramos, unidos si son seguidos', () => {
    const tramo = (desdeAnio: string, hastaAnio: string) => ({
      ...tramoVacio(),
      desdeMes: '1',
      desdeAnio,
      hastaMes: '12',
      hastaAnio,
      importe: '2000',
    });
    const f = {
      ...FORMULARIO_BASE,
      tipoCarrera: 'tramos' as const,
      tramos: [tramo('1990', '1999'), tramo('2000', '2004'), tramo('2010', '2020')],
    };
    const l = lineaDeVida(f, analizarTramos(f, catalogo))!;
    expect(l.segmentos).toHaveLength(2);
    expect(l.inicio).toEqual({ anio: 1990, mes: 1 });
    expect(l.mesesCotizados).toBe(26 * 12);
    expect(l.mesesCotizados).toBe(mesesDelMotor(f));
  });

  it('no hay línea si falta una fecha, si no están en orden o si no es una carrera propia', () => {
    expect(lineaDeVida(FORMULARIO_INCAPACIDAD, undefined)).toBeDefined();
    for (const f of [
      { ...FORMULARIO_BASE, nacimientoAnio: '' },
      { ...FORMULARIO_BASE, inicioAnio: '198' },
      { ...FORMULARIO_BASE, inicioAnio: '1950' },
      { ...FORMULARIO_BASE, inicioAnio: '2030' },
      { ...FORMULARIO_BASE, hechoCausanteAnio: '1960' },
      FORMULARIO_VIUDEDAD,
    ]) {
      expect(lineaDeVida(f, undefined)).toBeUndefined();
    }
  });
});

describe('barras de los requisitos (G5)', () => {
  const requisito = {
    id: 'x',
    descripcion: 'Requisito',
    valor: 180,
    exigido: 120,
    cumple: true,
    unidad: 'meses',
    parametros: [],
    articulo: '',
  };
  it('solo hay barra cuando lo acreditado y lo exigido se pueden comparar', () => {
    expect(barraDeRequisito(requisito)).toEqual({ barra: { valor: 180, exigido: 120 } });
    expect(barraDeRequisito({ ...requisito, valor: 60, cumple: false }).barra).toBeDefined();
    // De sí o no, sin exigencia o con un máximo en vez de un mínimo.
    expect(barraDeRequisito({ ...requisito, unidad: 'indicador' })).toEqual({});
    expect(barraDeRequisito({ ...requisito, exigido: 0 })).toEqual({});
    expect(barraDeRequisito({ ...requisito, valor: 60, cumple: true })).toEqual({});
  });
});

describe('apartado con errores (G3)', () => {
  it('abre el apartado del dato que hay que corregir', () => {
    expect(apartadoConErrores({}, [])).toBeUndefined();
    expect(apartadoConErrores({ nacimientoMes: 'x' }, [])).toBeUndefined();
    expect(apartadoConErrores({ mesesSinCotizar: 'x' }, [])).toBe('lagunas');
    expect(apartadoConErrores({ ceseActividadAnio: 'x' }, [])).toBe('lagunas');
    expect(apartadoConErrores({ ipcSupuesto: 'x' }, [])).toBe('opciones');
    expect(
      apartadoConErrores({}, [{ tramoId: 'a', numero: 1, campo: 'desdeMes', mensaje: 'x' }]),
    ).toBe('tramos');
  });
});
