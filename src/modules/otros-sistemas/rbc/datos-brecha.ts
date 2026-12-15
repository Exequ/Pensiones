/**
 * Datos del apartado «¿Cuánto del gasto en pensiones contributivas pagan las cotizaciones en otros
 * países?» (fase RBC). Único módulo del apartado que importa un fichero de /data
 * (data/internacional/brecha-contributiva-paises.json, que escribe scripts/etl/rbc_brecha_comparada.py).
 * El fichero se valida con el esquema al cargarlo; los cálculos están en src/engine/brecha-comparada.ts.
 */
import brechaJson from '../../../../data/internacional/brecha-contributiva-paises.json';
import type { DatoRotulado } from '../../../components/fuentes';
import {
  brechaPais,
  cambioPuntos,
  totalPartidas,
  type BrechaPais,
} from '../../../engine/brecha-comparada';
import { memorizar } from '../../historico/cargar';
import { cargarItems, elemento, type ArchivoItems, type Item } from '../r10b/items';
import {
  AGEING,
  MECANISMOS,
  PERIMETROS,
  PUBLICADOS,
  VARIANTES,
  type PerimetroPais,
  type Seleccion,
} from './ids';

export const FICHERO_BRECHA_COMPARADA = 'data/internacional/brecha-contributiva-paises.json';

export interface FilaPais extends BrechaPais {
  readonly moneda: string;
  /** Datos con fuente de las partidas y del PIB. */
  readonly datos: readonly DatoRotulado[];
}

export interface FilaVariante {
  readonly pais: string;
  readonly variante: string;
  readonly fila: BrechaPais;
  readonly datos: readonly DatoRotulado[];
}

export interface FilaAgeing {
  readonly pais: string;
  readonly gasto2022: number;
  readonly gasto2050: number;
  readonly cambio: number;
  readonly saldo2022: number;
  readonly saldo2050: number;
  readonly datos: readonly DatoRotulado[];
}

export interface Mecanismo {
  readonly pais: string;
  readonly frases: readonly Item[];
}

export interface DatosBrechaComparada {
  readonly archivo: ArchivoItems;
  readonly filas: readonly FilaPais[];
  readonly variantes: readonly FilaVariante[];
  readonly ageing: readonly FilaAgeing[];
  readonly aportacionEstadoEspana: Item;
  readonly mecanismos: readonly Mecanismo[];
  /** Años de la comparación del Ageing Report (los de sus datos). */
  readonly aniosAgeing: { readonly inicio: string; readonly fin: string };
  /** Cifra suelta de las que publica cada fuente (para las frases atribuidas). */
  readonly cifra: (id: string) => Item;
  readonly valor: (id: string) => number;
}

function numero(item: Item): number {
  if (typeof item.valor !== 'number') throw new Error(`«${item.id}» no es numérico`);
  return item.valor;
}

function construir(archivo: ArchivoItems): DatosBrechaComparada {
  const cifra = (id: string) => elemento(archivo, id);
  const valor = (id: string) => numero(cifra(id));
  const datosDe = (ids: readonly string[]) => ids.map((id) => cifra(id).dato);
  const total = (s: Seleccion) =>
    totalPartidas({ sumar: s.sumar.map(valor), restar: (s.restar ?? []).map(valor) });
  const idsDe = (s: Seleccion) => [...s.sumar, ...(s.restar ?? [])];

  const fila = (p: PerimetroPais, cotizaciones: Seleccion, gasto: Seleccion) =>
    brechaPais({
      pais: p.pais,
      anio: Number(cifra(p.pib).periodo),
      cotizaciones: total(cotizaciones),
      gasto: total(gasto),
      pib: valor(p.pib),
    });

  const filas = PERIMETROS.map((p): FilaPais => {
    const anios = new Set(
      [...idsDe(p.cotizaciones), ...idsDe(p.gasto)].map((id) => cifra(id).periodo),
    );
    if (anios.size !== 1 || !anios.has(cifra(p.pib).periodo)) {
      throw new Error(`Las partidas de ${p.pais} no son todas del mismo año que su PIB`);
    }
    return {
      ...fila(p, p.cotizaciones, p.gasto),
      moneda: cifra(p.pib).unidad,
      datos: datosDe([...idsDe(p.cotizaciones), ...idsDe(p.gasto), p.pib]),
    };
  });

  const variantes = VARIANTES.map((v): FilaVariante => {
    const base = PERIMETROS.find((p) => p.pais === v.pais);
    if (base === undefined) throw new Error(`Variante sin país: ${v.pais}`);
    const cot = v.cotizaciones ?? base.cotizaciones;
    const gas = v.gasto ?? base.gasto;
    return {
      pais: v.pais,
      variante: v.variante,
      fila: fila(base, cot, gas),
      datos: datosDe([...idsDe(cot), ...idsDe(gas)]),
    };
  });

  const ageing = AGEING.map((a): FilaAgeing => {
    const g22 = valor(a.gasto2022);
    const g50 = valor(a.gasto2050);
    return {
      pais: a.pais,
      gasto2022: g22,
      gasto2050: g50,
      cambio: cambioPuntos(g22, g50),
      saldo2022: valor(a.saldo2022),
      saldo2050: valor(a.saldo2050),
      datos: datosDe([a.gasto2022, a.gasto2050, a.saldo2022, a.saldo2050]),
    };
  });

  const mecanismos = MECANISMOS.map((m): Mecanismo => ({
    pais: m.pais,
    frases: m.ids.map((id) => cifra(id)),
  }));
  for (const id of PUBLICADOS) cifra(id);
  const primero = AGEING[0];
  if (primero === undefined) throw new Error('Faltan los datos del Ageing Report');
  const aniosAgeing = {
    inicio: cifra(primero.gasto2022).periodo,
    fin: cifra(primero.gasto2050).periodo,
  };
  for (const a of AGEING) {
    if (
      cifra(a.gasto2022).periodo !== aniosAgeing.inicio ||
      cifra(a.gasto2050).periodo !== aniosAgeing.fin
    ) {
      throw new Error(`Los años del Ageing Report de ${a.pais} no coinciden`);
    }
  }

  return {
    archivo,
    filas,
    variantes,
    ageing,
    aportacionEstadoEspana: cifra('ar-es-aportacion-estado-2022'),
    mecanismos,
    aniosAgeing,
    cifra,
    valor,
  };
}

export const datosBrechaComparada = memorizar(() => construir(cargarItems(brechaJson)));
