import { useEffect, useId, useRef, useState } from 'react';
import { DataTable, type Columna } from '../../components/DataTable';
import { DefinitionById } from '../../components/DefinitionById';
import { Field } from '../../components/Field';
import { SourceLine } from '../../components/SourceLine';
import {
  diasDelAnio,
  equivalenteEnTiempo,
  type MotivoNoConvertible,
} from '../../engine/escala-gasto';
import { formatearEuros, formatearNumero } from '../../engine/formato';
import { valorEn } from '../../engine/series-historicas';
import { decimal1, millonesEuros } from '../historico/formatos';
import { APARTADOS } from './apartados';
import { CalendarioGasto, type DivisionEnCalendario } from './CalendarioGasto';
import { datosEscala, DIVISION_PROTECCION_SOCIAL } from './datos-escala';
import { TODAS_LAS_DIVISIONES } from './estado-url';
import { DEFINICIONES_ESCALA_TIEMPO, fuentesDefinicionEscalaTiempo } from './fuentes-escala';
import { NOTA_MAGNITUD, NotasDeLectura } from './Notas';
import { leerImporte, tiempoEnFrase } from './formato-tiempo';
import { BloqueDefiniciones } from '../historico/BloqueDefiniciones';
import { TextoDividido } from '../../components/TextoDividido';

/** Un millón de euros en euros: factor de unidades entre el importe propio y las series (en millones). */
const EUROS_POR_MILLON = 1_000_000;

const MOTIVO: Readonly<Record<MotivoNoConvertible, string>> = {
  'anio-no-valido': 'El año no es válido: no se convierte.',
  'anios-distintos':
    'El año del concepto y el del gasto en pensiones no coinciden: no se convierte.',
  'sin-dato-del-concepto': 'No hay dato del concepto en ese año: no se convierte.',
  'sin-dato-de-pensiones': 'No hay dato del gasto en pensiones en ese año: no se convierte.',
  'gasto-no-valido': 'El gasto no es un importe válido: no se convierte.',
  'pensiones-no-positivas': 'El gasto en pensiones de ese año no es positivo: no se convierte.',
};

const NOTA_PERIMETRO_PROTECCION_SOCIAL = 'Incluye las pensiones del denominador.';

interface FilaDivision extends Record<string, string | number | null> {
  codigo: string;
  division: string;
  /** Rótulo de la división tal como lo publica la fuente, en inglés. */
  original: string;
  gasto: number | null;
  dias: number | null;
  horas: number | null;
  minutos: number | null;
  nota: string | null;
}

const COLUMNAS: readonly Columna<FilaDivision>[] = [
  { clave: 'codigo', titulo: 'Código' },
  { clave: 'division', titulo: 'División' },
  { clave: 'original', titulo: 'Rótulo original (inglés)' },
  { clave: 'gasto', titulo: 'Gasto del año (millones de euros)', tipo: 'numero', decimales: 0 },
  { clave: 'dias', titulo: 'Días', tipo: 'numero', decimales: 0 },
  { clave: 'horas', titulo: 'Horas', tipo: 'numero', decimales: 0 },
  { clave: 'minutos', titulo: 'Minutos', tipo: 'numero', decimales: 0 },
  { clave: 'nota', titulo: 'Nota de perímetro' },
];

/** Posición del rótulo original entre las celdas de datos (la primera columna es cabecera de fila). */
const POSICION_ORIGINAL = COLUMNAS.findIndex((c) => c.clave === 'original');

interface CuerpoTiempoProps {
  /** Año elegido (de la dirección), o `null` para el último con datos. */
  readonly anio: number | null;
  readonly concepto: string;
  readonly onAnio: (anio: number) => void;
  readonly onConcepto: (concepto: string) => void;
}

/** Pestaña «Gasto anual en tiempo de pensiones»: tabla por división, una sola división e importe propio. */
export default function CuerpoTiempo({ anio, concepto, onAnio, onConcepto }: CuerpoTiempoProps) {
  const d = datosEscala();
  const anioElegido =
    anio !== null && d.aniosConvertibles.includes(anio) ? anio : d.aniosConvertibles.at(-1);
  const pensionesAnio =
    anioElegido === undefined ? undefined : valorEn(d.gastoPensiones, anioElegido);

  const enCalendario: DivisionEnCalendario[] = [];
  const filas: FilaDivision[] = d.divisiones
    .filter((x) => concepto === TODAS_LAS_DIVISIONES || x.codigo === concepto)
    .map((x) => {
      const gasto = anioElegido === undefined ? undefined : valorEn(x.puntos, anioElegido);
      const r =
        anioElegido === undefined
          ? undefined
          : equivalenteEnTiempo({
              gasto,
              anioGasto: anioElegido,
              gastoPensiones: pensionesAnio,
              anioPensiones: anioElegido,
            });
      const nota =
        r !== undefined && !r.convertible
          ? MOTIVO[r.motivo]
          : x.codigo === DIVISION_PROTECCION_SOCIAL
            ? NOTA_PERIMETRO_PROTECCION_SOCIAL
            : null;
      if (r?.convertible) {
        enCalendario.push({
          codigo: x.codigo,
          nombre: x.nombre,
          minutos: r.minutosTotales,
          nota,
        });
      }
      return {
        codigo: x.codigo,
        division: x.nombre,
        original: x.rotulo,
        gasto: gasto ?? null,
        dias: r?.convertible ? r.tiempo.dias : null,
        horas: r?.convertible ? r.tiempo.horas : null,
        minutos: r?.convertible ? r.tiempo.minutos : null,
        nota,
      };
    });

  const unaDivision =
    concepto === TODAS_LAS_DIVISIONES ? undefined : d.divisiones.find((x) => x.codigo === concepto);
  const fraseUna = (() => {
    const fila = filas[0];
    if (
      unaDivision === undefined ||
      fila === undefined ||
      fila.dias === null ||
      anioElegido === undefined
    )
      return null;
    return `En ${anioElegido}, el gasto de la división «${unaDivision.nombre}» (${unaDivision.codigo}) equivale a ${tiempoEnFrase({ dias: fila.dias, horas: fila.horas ?? 0, minutos: fila.minutos ?? 0 })} de gasto en pensiones contributivas con complemento a mínimos.`;
  })();

  // El rótulo original está en inglés: el lector de pantalla necesita saberlo para pronunciarlo. La
  // tabla común no admite el idioma por columna, así que se marca aquí.
  const tabla = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const celda of tabla.current?.querySelectorAll(
      `tbody td:nth-of-type(${String(POSICION_ORIGINAL)})`,
    ) ?? [])
      celda.setAttribute('lang', 'en');
  });

  return (
    <div className="escala-cuerpo">
      <h2 id={APARTADOS.tiempo.destino} tabIndex={-1}>
        {APARTADOS.tiempo.titulo}
      </h2>
      <TextoDividido titulo="Qué se puede elegir" tipo="explicacion">
        Cada división de la clasificación funcional del gasto público se expresa aquí como el tiempo
        de gasto en pensiones contributivas del mismo año que tiene la misma cuantía: el gasto de la
        división dividido entre lo que se gasta en pensiones en un día medio de ese año. Se elige el
        año y, si se quiere, una sola división; también se puede introducir un importe propio.
      </TextoDividido>
      <div className="escala-controles">
        <Field
          etiqueta="Año"
          ayuda="Solo años con el gasto de las diez divisiones y el gasto en pensiones."
        >
          {(atributos) => (
            <select
              {...atributos}
              value={String(anioElegido ?? '')}
              onChange={(e) => {
                onAnio(Number(e.target.value));
              }}
            >
              {d.aniosConvertibles.map((a) => (
                <option key={a} value={String(a)}>
                  {a}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field etiqueta="División" ayuda="Todas las divisiones, o una sola.">
          {(atributos) => (
            <select
              {...atributos}
              value={concepto}
              onChange={(e) => {
                onConcepto(e.target.value);
              }}
            >
              <option value={TODAS_LAS_DIVISIONES}>Todas las divisiones</option>
              {d.divisiones.map((x) => (
                <option key={x.codigo} value={x.codigo}>
                  {x.codigo} · {x.nombre}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      {anioElegido === undefined || pensionesAnio === undefined ? (
        <p role="status">
          No hay ningún año con el gasto de las diez divisiones y el gasto en pensiones.
        </p>
      ) : (
        <>
          <p role="status" className="escala-resultado">
            {fraseUna ??
              `En ${anioElegido}, el gasto en pensiones contributivas con complemento a mínimos fue de ${millonesEuros(pensionesAnio)}; en un día medio de ese año, ${decimal1(pensionesAnio / diasDelAnio(anioElegido))} millones de euros.`}
          </p>
          {fraseUna === null ? null : (
            <p className="escala-secundario">
              Gasto en pensiones del año: {millonesEuros(pensionesAnio)}.
            </p>
          )}
          <CalendarioGasto anio={anioElegido} divisiones={enCalendario} />
          <div ref={tabla} className="escala-tabla">
            <DataTable<FilaDivision>
              titulo={`Gasto de las Administraciones Públicas por división y su equivalente en tiempo de gasto en pensiones, ${anioElegido}`}
              columnas={COLUMNAS}
              filas={filas}
              pie={<>Las divisiones van por el orden de su código, no por el tamaño del gasto.</>}
            />
          </div>
        </>
      )}
      <SourceLine
        titulo="Gasto por división y gasto en pensiones"
        datos={[...d.divisiones.map((x) => x.dato), ...d.datosPensiones]}
      />

      <NotasDeLectura />

      <ImportePropio />

      <h3>Definiciones</h3>
      <BloqueDefiniciones>
        {DEFINICIONES_ESCALA_TIEMPO.map((id) => (
          <DefinitionById key={id} id={id} fuentes={fuentesDefinicionEscalaTiempo} />
        ))}
        <DefinitionById
          id="gasto-pensiones-contributivas-con-complemento"
          fuentes={fuentesDefinicionEscalaTiempo}
        />
      </BloqueDefiniciones>
    </div>
  );
}

/** Importe anual propio: mismo cálculo, con el gasto en pensiones del año de referencia. No se guarda nada. */
function ImportePropio() {
  const d = datosEscala();
  const id = useId();
  const [texto, setTexto] = useState('');
  const [anio, setAnio] = useState<number | undefined>(d.aniosImporte.at(-1));
  const importe = leerImporte(texto);
  const pensiones = anio === undefined ? undefined : valorEn(d.gastoPensiones, anio);
  const error =
    texto.trim() !== '' && importe === null
      ? 'El importe no es válido: usa solo cifras, punto de miles y coma decimal.'
      : undefined;
  const r =
    importe === null || anio === undefined
      ? undefined
      : equivalenteEnTiempo({
          gasto: importe / EUROS_POR_MILLON,
          anioGasto: anio,
          gastoPensiones: pensiones,
          anioPensiones: anio,
        });
  return (
    <section className="escala-importe" aria-labelledby={`${id}-titulo`}>
      <h3 id={`${id}-titulo`}>Importe propio</h3>
      <TextoDividido titulo="Qué pasa con lo que se escribe" tipo="explicacion">
        Escribe un gasto anual en euros y el año al que se refiere: se convierte con el gasto en
        pensiones de ese año. Lo que se escribe no se guarda ni se envía.
      </TextoDividido>
      <div className="escala-controles">
        <Field
          etiqueta="Importe anual (euros)"
          ayuda="Gasto de un año completo, con punto de miles y coma decimal."
          error={error}
        >
          {(atributos) => (
            <input
              {...atributos}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
              }}
            />
          )}
        </Field>
        <Field etiqueta="Año de referencia" ayuda="Años con gasto en pensiones.">
          {(atributos) => (
            <select
              {...atributos}
              value={String(anio ?? '')}
              onChange={(e) => {
                setAnio(Number(e.target.value));
              }}
            >
              {d.aniosImporte.map((a) => (
                <option key={a} value={String(a)}>
                  {a}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <p role="status" className="escala-resultado">
        {r === undefined
          ? 'Escribe un importe para ver su equivalente.'
          : r.convertible
            ? `Un gasto anual de ${formatearEuros(importe ?? 0)} equivale, con el gasto en pensiones de ${r.anio}, a ${tiempoEnFrase(r.tiempo)}.`
            : MOTIVO[r.motivo]}
      </p>
      <p className="escala-nota">{NOTA_MAGNITUD}</p>
      <p className="escala-secundario">
        Gasto en pensiones de {anio ?? '—'}:{' '}
        {pensiones === undefined
          ? 'sin dato'
          : `${formatearNumero(pensiones, { decimales: 0 })} millones de euros`}
        .
      </p>
      <SourceLine titulo="Gasto en pensiones del año de referencia" datos={d.datosPensiones} />
    </section>
  );
}
