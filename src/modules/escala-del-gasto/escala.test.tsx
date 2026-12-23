/**
 * Fase RC «Escala del gasto en pensiones»: el conversor con los datos, el orden por código, las notas
 * de perímetro y de magnitud, los estados «no convertible», el estado en la dirección y la ausencia de
 * cifras y de nombres de fichero escritos a mano en el texto visible.
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { definicionPorId } from '../../contenido/definiciones';
import { diasDelAnio, equivalenteEnTiempo } from '../../engine/escala-gasto';
import { valorEn } from '../../engine/series-historicas';
import { CODIGOS_DIVISION, datosEscala, DIVISION_PROTECCION_SOCIAL } from './datos-escala';
import { datosRecaudacion } from './datos-recaudacion';
import { escribirEstado, leerEstado, TODAS_LAS_DIVISIONES } from './estado-url';
import { DEFINICIONES_ESCALA_TIEMPO, fuentesDefinicionEscalaTiempo } from './fuentes-escala';
import {
  DEFINICIONES_DE_SALDO,
  DEFINICIONES_ESCALA_RECAUDACION,
  fuentesDefinicionEscalaRecaudacion,
} from './fuentes-recaudacion';
import { leerImporte, tiempoEnFrase } from './formato-tiempo';
import Pagina from './Pagina';

function Ubicacion() {
  const { search } = useLocation();
  return <output data-testid="ubicacion">{search}</output>;
}

const pintar = (ruta = '/escala-del-gasto') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Pagina />
      <Ubicacion />
    </MemoryRouter>,
  );

describe('datos del conversor', () => {
  const d = datosEscala();

  it('hay diez divisiones, por el orden de su código, con el rótulo de la fuente', () => {
    expect(d.divisiones.map((x) => x.codigo)).toEqual([...CODIGOS_DIVISION]);
    for (const x of d.divisiones) {
      expect(x.rotulo.length).toBeGreaterThan(3);
      expect(x.puntos.length).toBeGreaterThan(10);
    }
  });

  it('los años del selector tienen las diez divisiones y el gasto en pensiones', () => {
    expect(d.aniosConvertibles.length).toBeGreaterThan(3);
    for (const a of d.aniosConvertibles) {
      expect(valorEn(d.gastoPensiones, a)).toBeGreaterThan(0);
      for (const x of d.divisiones) expect(valorEn(x.puntos, a)).toBeGreaterThan(0);
    }
    for (const a of d.aniosImporte) expect(valorEn(d.gastoPensiones, a)).toBeGreaterThan(0);
    expect(d.aniosImporte.length).toBeGreaterThanOrEqual(d.aniosConvertibles.length);
  });

  it('el denominador es la suma de las dos filas de la ejecución y lleva sus dos fuentes', () => {
    expect(d.datosPensiones).toHaveLength(2);
    for (const dato of d.datosPensiones) expect(dato.source.url).toMatch(/^https?:/);
  });

  it('la conversión de cada división coincide con la fórmula calculada aparte', () => {
    const anio = d.aniosConvertibles.at(-1) ?? 0;
    const p = valorEn(d.gastoPensiones, anio) ?? NaN;
    for (const x of d.divisiones) {
      const g = valorEn(x.puntos, anio) ?? NaN;
      const r = equivalenteEnTiempo({
        gasto: g,
        anioGasto: anio,
        gastoPensiones: p,
        anioPensiones: anio,
      });
      expect(r.convertible).toBe(true);
      if (!r.convertible) continue;
      expect(r.diasExactos).toBeCloseTo((g / p) * diasDelAnio(anio), 9);
    }
  });

  it('un año sin dato del concepto no se convierte (no se interpola)', () => {
    const sin = d.aniosImporte.find((a) => !d.aniosConvertibles.includes(a));
    if (sin === undefined) return;
    const x = d.divisiones[0];
    expect(
      equivalenteEnTiempo({
        gasto: valorEn(x?.puntos ?? [], sin),
        anioGasto: sin,
        gastoPensiones: valorEn(d.gastoPensiones, sin),
        anioPensiones: sin,
      }),
    ).toEqual({ convertible: false, motivo: 'sin-dato-del-concepto' });
  });
});

describe('datos de recaudación', () => {
  const d = datosRecaudacion();
  it('hay cuatro categorías, cuatro definiciones de saldo y años con todos los datos', () => {
    expect(d.impuestos).toHaveLength(4);
    expect(d.saldos).toHaveLength(4);
    expect(d.anios.length).toBeGreaterThan(5);
    expect(d.saldos.filter((s) => s.criterio === 'sec')).toHaveLength(1);
  });
});

describe('estado en la dirección', () => {
  it('lee y escribe pestaña, año y división; lo que no es válido se descarta', () => {
    const e = leerEstado(new URLSearchParams('pestana=recaudacion&anio=2020&concepto=GF10'));
    expect(e).toEqual({ pestana: 'recaudacion', anio: 2020, concepto: 'GF10' });
    expect(escribirEstado(e).toString()).toBe('pestana=recaudacion&anio=2020&concepto=GF10');
    const malo = leerEstado(new URLSearchParams('pestana=x&anio=20&concepto=GF11'));
    expect(malo).toEqual({ pestana: 'tiempo', anio: null, concepto: TODAS_LAS_DIVISIONES });
    expect(escribirEstado(malo).toString()).toBe('');
  });
});

describe('formato del tiempo y del importe', () => {
  it('concuerda el singular y el plural', () => {
    expect(tiempoEnFrase({ dias: 1, horas: 1, minutos: 1 })).toBe('1 día, 1 hora y 1 minuto');
    expect(tiempoEnFrase({ dias: 2, horas: 0, minutos: 30 })).toBe('2 días, 0 horas y 30 minutos');
  });
  it('lee importes en es-ES y rechaza el resto', () => {
    expect(leerImporte('1.250,5')).toBe(1250.5);
    expect(leerImporte('1250')).toBe(1250);
    expect(leerImporte('')).toBeNull();
    expect(leerImporte('12a')).toBeNull();
    expect(leerImporte('1,2,3')).toBeNull();
    expect(leerImporte('-5')).toBeNull();
  });
});

describe('página', () => {
  it('muestra las diez divisiones por orden de código, con la nota de perímetro solo en protección social', async () => {
    pintar();
    const tabla = await screen.findByRole('table', { name: /por división/ });
    const codigos = within(tabla)
      .getAllByRole('row')
      .slice(1)
      .map((f) => within(f).getByRole('rowheader').textContent);
    expect(codigos).toEqual([...CODIGOS_DIVISION]);
    const filaPS = within(tabla)
      .getAllByRole('row')
      .find((f) => f.textContent.startsWith(DIVISION_PROTECCION_SOCIAL));
    expect(filaPS?.textContent).toContain('Incluye las pensiones del denominador');
    // El mismo aviso acompaña al calendario de esa división.
    expect(screen.getAllByText(/Incluye las pensiones del denominador/)).toHaveLength(2);
    expect(within(tabla).getAllByText(/Incluye las pensiones del denominador/)).toHaveLength(1);
  });

  it('dibuja un calendario por división, con un cuadro por día y el tiempo escrito', async () => {
    const { container } = pintar();
    const tabla = await screen.findByRole('table', { name: /por división/ });
    const figura = screen.getByRole('figure', { name: /Calendario del gasto/ });
    const items = within(figura).getAllByRole('listitem');
    expect(items).toHaveLength(CODIGOS_DIVISION.length);
    const d = datosEscala();
    const anio = d.aniosConvertibles.at(-1) ?? 0;
    const p = valorEn(d.gastoPensiones, anio) ?? NaN;
    items.forEach((item, i) => {
      const x = d.divisiones[i];
      const r = equivalenteEnTiempo({
        gasto: valorEn(x?.puntos ?? [], anio),
        anioGasto: anio,
        gastoPensiones: p,
        anioPensiones: anio,
      });
      if (!r.convertible) throw new Error('sin convertir');
      expect(item.textContent).toContain(x?.nombre);
      expect(item.textContent).toContain(tiempoEnFrase(r.tiempo));
      // Cuadros rellenos: los días enteros y, si sobran horas o minutos, uno en parte.
      const rellenos = [...item.querySelectorAll('path.escala-cal-lleno')]
        .map((n) => n.getAttribute('d') ?? '')
        .join('');
      expect(rellenos.match(/M/g) ?? []).toHaveLength(Math.ceil(r.minutosTotales / 1440));
    });
    // El dibujo no se anuncia: el tiempo va en texto y en la tabla.
    for (const svg of container.querySelectorAll('.escala-cal-lienzo svg')) {
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    }
    expect(within(tabla).getByRole('columnheader', { name: /original/ })).toBeTruthy();
    for (const x of d.divisiones) {
      const celda = within(tabla).getByRole('cell', { name: x.rotulo });
      expect(celda.getAttribute('lang')).toBe('en');
    }
  });

  it('muestra la nota de magnitud, la de perímetros distintos y la de flujos anuales', async () => {
    pintar();
    await screen.findByRole('table', { name: /por división/ });
    expect(
      screen.getAllByText(
        /El resultado es una escala de magnitud; los gastos y las pensiones tienen finalidad y financiación distintas\./,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText(/sus perímetros y sus criterios de registro son distintos/i),
    ).toBeTruthy();
    expect(screen.getByText(/Solo se convierten flujos anuales entre sí/)).toBeTruthy();
  });

  it('ninguna división viene preseleccionada y el selector de año no ofrece años sin datos', async () => {
    pintar();
    await screen.findByRole('table', { name: /por división/ });
    const division = screen.getByLabelText('División');
    expect((division as HTMLSelectElement).value).toBe(TODAS_LAS_DIVISIONES);
    const anio = screen.getByLabelText<HTMLSelectElement>('Año');
    const ofrecidos = [...anio.options].map((o) => Number(o.value));
    expect(ofrecidos).toEqual([...datosEscala().aniosConvertibles]);
  });

  it('el enlace compartible fija el año y la división, y cambiarlos actualiza la dirección', async () => {
    const d = datosEscala();
    const anio = d.aniosConvertibles[0] ?? 0;
    pintar(`/escala-del-gasto?anio=${anio}&concepto=GF10`);
    await screen.findByRole('table', { name: /por división/ });
    expect(screen.getByLabelText<HTMLSelectElement>('Año').value).toBe(String(anio));
    expect(screen.getByLabelText<HTMLSelectElement>('División').value).toBe('GF10');
    expect(
      within(screen.getByRole('table', { name: /por división/ })).getAllByRole('row'),
    ).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('División'), { target: { value: 'GF01' } });
    await waitFor(() => {
      expect(screen.getByTestId('ubicacion').textContent).toContain('concepto=GF01');
    });
  });

  it('un año de la dirección sin datos vuelve al último año con datos', async () => {
    pintar('/escala-del-gasto?anio=1900');
    await screen.findByRole('table', { name: /por división/ });
    expect(screen.getByLabelText<HTMLSelectElement>('Año').value).toBe(
      String(datosEscala().aniosConvertibles.at(-1)),
    );
  });

  it('el importe propio usa el mismo cálculo y no guarda nada', async () => {
    pintar();
    await screen.findByRole('table', { name: /por división/ });
    const campo = screen.getByLabelText('Importe anual (euros)');
    fireEvent.change(campo, { target: { value: 'abc' } });
    expect(screen.getByText(/El importe no es válido/)).toBeTruthy();
    fireEvent.change(campo, { target: { value: '0' } });
    expect(
      screen.getByText(/equivale, con el gasto en pensiones de .*, a 0 días, 0 horas y 0 minutos/),
    ).toBeTruthy();
    const d = datosEscala();
    const anio = d.aniosImporte.at(-1) ?? 0;
    const p = valorEn(d.gastoPensiones, anio) ?? NaN;
    // Un importe igual al gasto de un día medio (en euros) equivale a un día.
    const euros = Math.round((p * 1_000_000) / diasDelAnio(anio));
    fireEvent.change(campo, { target: { value: String(euros) } });
    expect(screen.getByText(/a 1 día, 0 horas y [01] minutos?\./)).toBeTruthy();
    expect(localStorage.length).toBe(0);
  });

  it('la pestaña de recaudación muestra todas las definiciones y marca como no convertibles las de otro criterio', async () => {
    pintar('/escala-del-gasto?pestana=recaudacion');
    const tabla = await screen.findByRole('table', {
      name: /porcentaje de los ingresos por impuestos/,
    });
    const filas = within(tabla).getAllByRole('row').slice(1);
    expect(filas).toHaveLength(4);
    const sec = filas.filter((f) => f.textContent.includes('Sistema europeo de cuentas'));
    expect(sec).toHaveLength(1);
    const presupuestarias = filas.filter((f) => f.textContent.includes('Presupuestario'));
    expect(presupuestarias).toHaveLength(3);
    for (const f of presupuestarias) {
      expect(within(f).getAllByText('No convertible')).toHaveLength(4);
    }
    expect(within(sec[0] as HTMLElement).queryByText('No convertible')).toBeNull();
    expect(within(sec[0] as HTMLElement).getAllByText(/%/).length).toBe(4);
  });
});

describe('definiciones y textos', () => {
  it('cada definición nueva existe y todas sus referencias tienen fuente', () => {
    const ids = [...DEFINICIONES_ESCALA_TIEMPO, ...DEFINICIONES_ESCALA_RECAUDACION];
    for (const id of ids) {
      const def = definicionPorId(id);
      const resolver = DEFINICIONES_ESCALA_TIEMPO.includes(id)
        ? fuentesDefinicionEscalaTiempo
        : fuentesDefinicionEscalaRecaudacion;
      for (const ref of def.datos) expect(resolver(ref, id), `${id}: ${ref}`).toBeDefined();
    }
    for (const id of DEFINICIONES_DE_SALDO) {
      for (const ref of definicionPorId(id).datos) {
        expect(fuentesDefinicionEscalaRecaudacion(ref, id), `${id}: ${ref}`).toBeDefined();
      }
    }
    for (const ref of definicionPorId('gasto-pensiones-contributivas-con-complemento').datos) {
      expect(
        fuentesDefinicionEscalaTiempo(ref, 'gasto-pensiones-contributivas-con-complemento'),
      ).toBeDefined();
    }
  });

  it('el texto visible no lleva cifras escritas a mano ni nombres de fichero ni códigos de conjunto', async () => {
    const { container } = pintar();
    await screen.findByRole('table', { name: /por división/ });
    const texto = [
      ...container.querySelectorAll('.escala-cuerpo > p, .escala-notas, .escala-importe > p'),
    ]
      .map((n) => n.textContent)
      .join(' ');
    expect(texto).not.toMatch(/gov_10a|\.json|data\//);
    // Las únicas cifras visibles proceden de los datos: no hay dígitos en los párrafos fijos.
    const fijos = [...container.querySelectorAll('.escala-notas li')].map((n) => n.textContent);
    for (const t of fijos) expect(t).not.toMatch(/\d/);
  });
});
