/**
 * Jubilación activa (art. 214 TRLGSS) y jubilación flexible (arts. 3 y 4 del RD 416/2026): pensión
 * compatible con el trabajo al inicio de la situación (Fase RS3).
 *
 * No cambia ninguna regla ni ningún resultado de las demás modalidades: llama a
 * `calcularJubilacionConParametros` para la pensión de partida (sin el complemento a mínimos, que la
 * norma excluye en las dos modalidades) y le aplica el porcentaje de cada modalidad. Todas las cifras
 * salen de data/parametros/jubilacion-compatibilidad-reglas.
 *
 * - Activa: la persona accede a la pensión al menos un año después de cumplir la edad ordinaria (el año se
 *   cuenta desde que reúne el periodo mínimo de cotización si es posterior) y la pensión compatible es un
 *   porcentaje de la pensión reconocida, según los años de demora, más cinco puntos por cada doce meses en
 *   la situación (art. 214.2); con trabajo por cuenta propia y un trabajador contratado, el 75 % entre uno y
 *   tres años de demora (art. 214.3).
 * - Flexible: la pensión causada se reduce en proporción inversa a la jornada del trabajo a tiempo parcial
 *   (jornada del 33 al 80 %); si la actividad por cuenta ajena empieza al menos seis meses después del
 *   hecho causante, se suma el 25 % (jornada desde el 55 %) o el 15 % de la pensión que se percibía; con
 *   actividad por cuenta propia, el 25 % de la pensión (arts. 3 y 4 del RD 416/2026).
 */
import { calcularJubilacionConParametros, fechaEdadOrdinaria } from './calculo.ts';
import { mesesCotizadosAntesDe, procesarCarrera } from './carrera.ts';
import { crearContexto } from './contexto.ts';
import { NoImplementada } from './errores.ts';
import { parametro, ref, valorEn, type ParametrosJubilacion } from './parametros.ts';
import {
  anioDeMes,
  mesAbsDe,
  mesDelAnio,
  mesesCumplidos,
  parsearFecha,
  sumarMeses,
  type Fecha,
} from './tiempo.ts';
import type { Carrera, OpcionesJubilacion, Paso, Requisito, ResultadoJubilacion } from './tipos.ts';

const F = 'jubilacion-compatibilidad-reglas';

/** `AAAAMMDD` de una fecha, para compararla con las fechas de vigencia de /data. */
const aNumero = (f: Fecha): number => f.anio * 10000 + f.mes * 100 + f.dia;

function requisito(
  id: string,
  descripcion: string,
  valor: number,
  exigido: number,
  unidad: string,
  parametros: readonly string[],
  articulo: string,
  cumple: boolean,
): Requisito {
  return { id, descripcion, cumple, valor, exigido, unidad, parametros, articulo };
}

/**
 * Primer mes (día 1) desde el que se cuenta el año de demora de la jubilación activa: el de la edad
 * ordinaria o, si el periodo mínimo de cotización se reúne después, el de ese momento (art. 214.1,
 * párrafo 2.º). `undefined` si no se alcanza la edad ordinaria o el periodo mínimo antes del hecho causante.
 */
function inicioDeLaDemora(
  params: ParametrosJubilacion,
  carrera: Carrera,
  nacimiento: string,
  hecho: Fecha,
  opciones: OpcionesJubilacion,
): Fecha | undefined {
  const fechaOrdinaria = fechaEdadOrdinaria(params, carrera, nacimiento, opciones);
  if (fechaOrdinaria === undefined) return undefined;
  const ordinaria = parsearFecha(fechaOrdinaria);
  const ctx = crearContexto(params, opciones);
  const { bases } = procesarCarrera(carrera, ctx, opciones.topeBases ?? true);
  const carencia = valorEn(params.carencia, hecho.anio).valor;
  for (let m = mesAbsDe(ordinaria); m <= mesAbsDe(hecho); m++) {
    if (mesesCotizadosAntesDe(bases, m) >= carencia) {
      return m === mesAbsDe(ordinaria)
        ? ordinaria
        : { anio: anioDeMes(m), mes: mesDelAnio(m), dia: 1 };
    }
  }
  return undefined;
}

/** Id del escalón del art. 214.2 que corresponde a los años completos de demora (cinco o más: el último). */
function idEscalaActiva(anios: number): string {
  if (anios >= 5) return 'activa-pct-demora-5-anios-o-mas';
  return `activa-pct-demora-${Math.max(anios, 1)}-anio${anios <= 1 ? '' : 's'}`;
}

function calcularActiva(
  params: ParametrosJubilacion,
  carrera: Carrera,
  nacimiento: string,
  fechaJubilacion: string,
  opciones: OpcionesJubilacion,
): ResultadoJubilacion {
  const reglas = params.reglasCompatibilidad;
  const hecho = parsearFecha(fechaJubilacion);
  if (aNumero(hecho) < parametro(reglas, 'activa-vigencia-desde', F)) {
    throw new NoImplementada(
      `Jubilación activa con hecho causante en ${hecho.anio}`,
      'La redacción vigente del art. 214 TRLGSS rige desde el 1 de abril de 2025; la anterior no está en los datos de la web.',
    );
  }
  const ctx = crearContexto(params, opciones);
  const sinMinimos: OpcionesJubilacion = { ...opciones, aplicarMinimos: false };
  const ordinaria = calcularJubilacionConParametros(
    params,
    carrera,
    nacimiento,
    fechaJubilacion,
    'ordinaria',
    sinMinimos,
  );

  // Años de demora: desde la edad ordinaria (o desde que reúne el periodo mínimo) hasta el hecho causante.
  const inicio = inicioDeLaDemora(params, carrera, nacimiento, hecho, opciones);
  const mesesDemora = inicio === undefined ? 0 : Math.max(0, mesesCumplidos(inicio, hecho));
  const anios = Math.floor(mesesDemora / 12);
  const minimaMeses = parametro(reglas, 'activa-demora-minima-meses', F);
  const requisitos: Requisito[] = [
    ...ordinaria.requisitos,
    requisito(
      'demora-jubilacion-activa',
      `Al menos ${minimaMeses} meses entre la edad ordinaria y el hecho causante`,
      mesesDemora,
      minimaMeses,
      'meses',
      [ref(F, 'activa-demora-minima-meses')],
      'art. 214.1 TRLGSS',
      mesesDemora >= minimaMeses,
    ),
  ];
  const cumple = requisitos.every((r) => r.cumple);
  const pasos: Paso[] = [];
  if (!cumple && opciones.calcularAunqueNoCumpla !== true) {
    return {
      ...ordinaria,
      modalidad: 'activa',
      requisitos,
      cumpleRequisitos: false,
      estado: 'no-causa-derecho',
      pensionMensual: 0,
      pensionAnual: 0,
      pagoUnicoDemora: 0,
      cantidadAnualDemora: 0,
    };
  }

  // Pensión de partida: la reconocida, con el complemento por demora si la lectura lo incluye y se tiene derecho.
  let base = ordinaria;
  let conComplemento = false;
  if (ctx.lecturas.baseActiva === 'con-complemento-demora' && anios >= 1) {
    const demorada = calcularJubilacionConParametros(
      params,
      carrera,
      nacimiento,
      fechaJubilacion,
      'demorada',
      sinMinimos,
    );
    if (demorada.cumpleRequisitos) {
      base = demorada;
      conComplemento = true;
    }
  }
  pasos.push(...base.pasos);
  pasos.push({
    id: 'activa-demora-anios',
    titulo: 'Años completos de demora desde la edad ordinaria',
    valor: anios,
    unidad: 'años',
    parametros: [ref(F, 'activa-demora-minima-meses')],
    articulo: 'art. 214.1 y 214.2 TRLGSS',
    detalle:
      'Años completos, sin que se equiparen a ellos las fracciones. Se cuentan desde la edad ordinaria, o desde que se reúne el periodo mínimo de cotización si es posterior.',
  });
  pasos.push({
    id: 'activa-pension-base',
    titulo: 'Pensión reconocida de la que se parte (sin complemento a mínimos)',
    valor: base.pensionMensual,
    unidad: 'euros/mes',
    parametros: [],
    articulo: 'art. 214.2 TRLGSS',
    detalle: conComplemento
      ? 'Incluye el porcentaje adicional del complemento por demora (lectura jubilacion.baseActiva) y el complemento de la brecha de género si corresponde.'
      : 'Sin el porcentaje adicional del complemento por demora y con el complemento de la brecha de género si corresponde.',
  });

  // Porcentaje: escala por años de demora, o el del trabajo por cuenta propia con trabajador contratado.
  const autonomo = opciones.activa?.autonomoConTrabajador === true;
  const tramoAutonomo =
    autonomo &&
    anios >= parametro(reglas, 'activa-autonomo-demora-minima-anios', F) &&
    anios <= parametro(reglas, 'activa-autonomo-demora-maxima-anios', F);
  const idEscala = tramoAutonomo ? 'activa-autonomo-pct' : idEscalaActiva(anios);
  const escala = anios >= 1 ? parametro(reglas, idEscala, F) : 0;
  const periodo = parametro(reglas, 'activa-incremento-periodo-meses', F);
  const mesesEnActiva = Math.max(0, Math.floor(opciones.activa?.mesesEnActiva ?? 0));
  const incremento =
    Math.floor(mesesEnActiva / periodo) * parametro(reglas, 'activa-incremento-puntos', F);
  const porcentaje = Math.min(parametro(reglas, 'activa-maximo-pct', F), escala + incremento);
  pasos.push({
    id: 'activa-porcentaje',
    titulo: tramoAutonomo
      ? 'Porcentaje de la pensión compatible (trabajo por cuenta propia con trabajador contratado)'
      : 'Porcentaje de la pensión compatible con el trabajo',
    valor: porcentaje,
    unidad: '%',
    parametros: [ref(F, idEscala)],
    articulo: tramoAutonomo ? 'art. 214.3 TRLGSS' : 'art. 214.2 TRLGSS',
    detalle:
      incremento > 0
        ? `La escala es del ${escala} % más ${incremento} puntos por ${mesesEnActiva} meses ininterrumpidos en jubilación activa, con un máximo del ${parametro(reglas, 'activa-maximo-pct', F)} %.`
        : `Escala por años de demora${tramoAutonomo ? ' del trabajo por cuenta propia' : ''}.`,
  });
  const pension = (base.pensionMensual * porcentaje) / 100;
  pasos.push({
    id: 'pension-final',
    titulo: 'Pensión compatible con el trabajo por paga',
    valor: pension,
    unidad: 'euros/mes',
    parametros: [],
    articulo: 'art. 214.2 TRLGSS',
    detalle: `${base.pagas} pagas; sin complemento a mínimos (art. 214.6).`,
  });
  const avisos = [...ctx.avisos, ...base.avisos];
  if (base.cantidadAnualDemora > 0) {
    avisos.push(
      'La cantidad anual por el porcentaje adicional que no cabe bajo el límite de la pensión máxima no se incluye en la pensión compatible.',
    );
  }
  return {
    ...base,
    modalidad: 'activa',
    requisitos,
    pasos,
    cumpleRequisitos: cumple,
    estado: 'contributiva',
    pensionMensual: pension,
    pensionAnual: pension * base.pagas,
    cantidadAnualDemora: 0,
    avisos: [...new Set(avisos)],
  };
}

function calcularFlexible(
  params: ParametrosJubilacion,
  carrera: Carrera,
  nacimiento: string,
  fechaJubilacion: string,
  opciones: OpcionesJubilacion,
): ResultadoJubilacion {
  const reglas = params.reglasCompatibilidad;
  const hecho = parsearFecha(fechaJubilacion);
  const flex = opciones.flexible;
  if (flex === undefined) throw new RangeError('La jubilación flexible exige opciones.flexible');
  const mesesHastaInicio = Math.max(0, Math.floor(flex.mesesHastaInicio ?? 0));
  const inicioActividad = sumarMeses(hecho, mesesHastaInicio);
  if (aNumero(inicioActividad) < parametro(reglas, 'flexible-vigencia-desde', F)) {
    throw new NoImplementada(
      `Jubilación flexible con inicio de la actividad en ${inicioActividad.anio}`,
      'El Real Decreto 416/2026 rige desde el 28 de agosto de 2026 y las pensiones de jubilación flexible iniciadas antes se rigen por la normativa anterior (RD 1132/2002, derogado), que no está en los datos de la web.',
    );
  }
  const ctx = crearContexto(params, opciones);
  const ordinaria = calcularJubilacionConParametros(
    params,
    carrera,
    nacimiento,
    fechaJubilacion,
    'ordinaria',
    { ...opciones, aplicarMinimos: false },
  );

  const requisitos: Requisito[] = [...ordinaria.requisitos];
  const jornada = flex.jornadaPct ?? 0;
  if (flex.cuentaPropia) {
    const meses = parametro(reglas, 'flexible-autonomo-sin-alta-meses', F);
    requisitos.push(
      requisito(
        'sin-alta-cuenta-propia',
        `Sin alta como persona trabajadora por cuenta propia en los ${meses} meses anteriores al hecho causante`,
        flex.altaCuentaPropiaTresAnios === true ? 0 : 1,
        1,
        'indicador',
        [ref(F, 'flexible-autonomo-sin-alta-meses')],
        'art. 3.2 RD 416/2026',
        flex.altaCuentaPropiaTresAnios !== true,
      ),
    );
  } else {
    const min = parametro(reglas, 'flexible-jornada-minima-pct', F);
    const max = parametro(reglas, 'flexible-jornada-maxima-pct', F);
    requisitos.push(
      requisito(
        'jornada-flexible',
        `Jornada entre ${min} y ${max} % de la de una persona a tiempo completo comparable`,
        jornada,
        min,
        '%',
        [ref(F, 'flexible-jornada-minima-pct'), ref(F, 'flexible-jornada-maxima-pct')],
        'art. 3.1 RD 416/2026',
        jornada >= min && jornada <= max,
      ),
    );
  }
  const demora = opciones.demora?.opcion;
  if (demora === 'tanto-alzado' || demora === 'mixta') {
    requisitos.push(
      requisito(
        'demora-sin-pago-unico',
        'No haber optado por el complemento por demora a tanto alzado o combinado',
        0,
        1,
        'indicador',
        [],
        'art. 6.2.b) RD 416/2026',
        false,
      ),
    );
  }
  const cumple = requisitos.every((r) => r.cumple);
  if (!cumple && opciones.calcularAunqueNoCumpla !== true) {
    return {
      ...ordinaria,
      modalidad: 'flexible',
      requisitos,
      cumpleRequisitos: false,
      estado: 'no-causa-derecho',
      pensionMensual: 0,
      pensionAnual: 0,
      pagoUnicoDemora: 0,
      cantidadAnualDemora: 0,
    };
  }

  const pasos: Paso[] = [...ordinaria.pasos];
  pasos.push({
    id: 'flexible-pension-base',
    titulo: 'Pensión que se percibía antes de la jubilación flexible (sin complemento a mínimos)',
    valor: ordinaria.pensionMensual,
    unidad: 'euros/mes',
    parametros: [],
    articulo: 'art. 4 RD 416/2026',
    detalle:
      'Incluye el complemento de la brecha de género si corresponde. El complemento por demora, si lo hubiera, queda suspendido durante la jubilación flexible (art. 6.2.a).',
  });
  let fraccion: number;
  if (flex.cuentaPropia) {
    fraccion = parametro(reglas, 'flexible-autonomo-pct', F) / 100;
    pasos.push({
      id: 'flexible-porcentaje',
      titulo: 'Porcentaje de la pensión con actividad por cuenta propia',
      valor: fraccion * 100,
      unidad: '%',
      parametros: [ref(F, 'flexible-autonomo-pct')],
      articulo: 'art. 4.3 RD 416/2026',
    });
  } else {
    const queda = 100 - jornada;
    pasos.push({
      id: 'flexible-reduccion',
      titulo: 'Pensión que queda al reducirla en proporción inversa a la jornada',
      valor: queda,
      unidad: '%',
      parametros: [],
      articulo: 'art. 4.1 RD 416/2026',
      detalle: 'La pensión se reduce en el porcentaje de jornada que se trabaja.',
    });
    fraccion = queda / 100;
    if (mesesHastaInicio >= parametro(reglas, 'flexible-incremento-desde-meses', F)) {
      const alto = jornada >= parametro(reglas, 'flexible-incremento-alto-jornada-minima-pct', F);
      const idIncremento = alto ? 'flexible-incremento-alto-pct' : 'flexible-incremento-bajo-pct';
      const incremento = parametro(reglas, idIncremento, F);
      fraccion += incremento / 100;
      pasos.push({
        id: 'flexible-incremento',
        titulo: 'Incremento adicional sobre la pensión que se percibía antes',
        valor: incremento,
        unidad: '%',
        parametros: [ref(F, idIncremento), ref(F, 'flexible-incremento-desde-meses')],
        articulo: alto ? 'art. 4.2.a) RD 416/2026' : 'art. 4.2.b) RD 416/2026',
        detalle:
          'La actividad por cuenta ajena empieza, por primera vez, al menos seis meses después del hecho causante: el incremento se calcula sobre la pensión que se percibía antes de acceder a la jubilación flexible.',
      });
    }
  }
  const pension = ordinaria.pensionMensual * fraccion;
  pasos.push({
    id: 'pension-final',
    titulo: 'Pensión compatible con el trabajo por paga',
    valor: pension,
    unidad: 'euros/mes',
    parametros: [],
    articulo: 'art. 4 RD 416/2026',
    detalle: `${ordinaria.pagas} pagas; sin complemento a mínimos (art. 6.4).`,
  });
  return {
    ...ordinaria,
    modalidad: 'flexible',
    requisitos,
    pasos,
    cumpleRequisitos: cumple,
    estado: 'contributiva',
    pensionMensual: pension,
    pensionAnual: pension * ordinaria.pagas,
    pagoUnicoDemora: 0,
    cantidadAnualDemora: 0,
    avisos: [...new Set([...ctx.avisos, ...ordinaria.avisos])],
  };
}

/** Pensión de la jubilación activa o flexible con la carrera, la fecha de nacimiento y la del hecho causante. */
export function calcularJubilacionCompatible(
  params: ParametrosJubilacion,
  carrera: Carrera,
  nacimiento: string,
  fechaJubilacion: string,
  modalidad: 'activa' | 'flexible',
  opciones: OpcionesJubilacion = {},
): ResultadoJubilacion {
  if (opciones.regimen === 'autonomos') {
    throw new NoImplementada(
      `Jubilación ${modalidad} de autónomos`,
      'La web calcula para los autónomos la jubilación ordinaria, la anticipada y la demorada.',
    );
  }
  return modalidad === 'activa'
    ? calcularActiva(params, carrera, nacimiento, fechaJubilacion, opciones)
    : calcularFlexible(params, carrera, nacimiento, fechaJubilacion, opciones);
}
