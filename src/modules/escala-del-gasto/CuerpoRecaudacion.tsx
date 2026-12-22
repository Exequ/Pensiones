import { DataTable, type Columna } from '../../components/DataTable';
import { DefinitionById } from '../../components/DefinitionById';
import { Field } from '../../components/Field';
import { SourceLine } from '../../components/SourceLine';
import { saldoSobreIngresos, type MotivoSaldoNoConvertible } from '../../engine/escala-gasto';
import { formatearPorcentaje } from '../../engine/formato';
import { valorEn } from '../../engine/series-historicas';
import { APARTADOS } from './apartados';
import { datosRecaudacion } from './datos-recaudacion';
import {
  DEFINICIONES_DE_SALDO,
  DEFINICIONES_ESCALA_RECAUDACION,
  fuentesDefinicionEscalaRecaudacion,
} from './fuentes-recaudacion';
import { BloqueDefiniciones } from '../historico/BloqueDefiniciones';
import { TextoDividido } from '../../components/TextoDividido';

const MOTIVO: Readonly<Record<MotivoSaldoNoConvertible, string>> = {
  'anios-distintos': 'Los años no coinciden',
  'criterios-distintos':
    'No convertible: el saldo y los ingresos tienen criterios de registro distintos',
  'sin-dato-del-saldo': 'Sin dato del saldo en ese año',
  'sin-dato-de-ingresos': 'Sin dato de ingresos en ese año',
  'ingresos-no-positivos': 'Los ingresos de ese año no son positivos',
  'saldo-no-valido': 'El saldo no es un importe válido',
};

type Fila = Record<string, string | number | null> & {
  definicion: string;
  criterio: string;
  saldo: number | null;
};

interface CuerpoRecaudacionProps {
  readonly anio: number | null;
  readonly onAnio: (anio: number) => void;
}

/**
 * Pestaña «Saldo sobre los ingresos por un impuesto»: todas las definiciones de saldo a la vez, con su
 * criterio de registro, frente a los ingresos por cada categoría de impuestos del mismo año. Solo se
 * convierten las cifras del mismo año y del mismo criterio; el resto, «no convertible».
 */
export default function CuerpoRecaudacion({ anio, onAnio }: CuerpoRecaudacionProps) {
  const d = datosRecaudacion();
  const anioElegido = anio !== null && d.anios.includes(anio) ? anio : d.anios.at(-1);

  const columnas: readonly Columna<Fila>[] = [
    { clave: 'definicion', titulo: 'Definición de saldo' },
    { clave: 'criterio', titulo: 'Criterio de registro' },
    { clave: 'saldo', titulo: 'Saldo (millones de euros)', tipo: 'numero', decimales: 0 },
    ...d.impuestos.map((i) => ({
      clave: `imp-${i.codigo}`,
      titulo: `Sobre ${i.codigo}`,
    })),
  ];

  const filas: Fila[] = d.saldos.map((s) => {
    const saldo = anioElegido === undefined ? undefined : valorEn(s.puntos, anioElegido);
    const fila: Fila = {
      definicion: s.etiqueta,
      criterio: s.textoCriterio,
      saldo: saldo ?? null,
    };
    for (const i of d.impuestos) {
      const ingresos = anioElegido === undefined ? undefined : valorEn(i.puntos, anioElegido);
      const r =
        anioElegido === undefined
          ? undefined
          : saldoSobreIngresos({
              saldo,
              anioSaldo: anioElegido,
              criterioSaldo: s.criterio,
              ingresos,
              anioIngresos: anioElegido,
              criterioIngresos: 'sec',
            });
      fila[`imp-${i.codigo}`] =
        r === undefined
          ? null
          : r.convertible
            ? formatearPorcentaje(r.fraccion, { decimales: 1 })
            : r.motivo === 'criterios-distintos'
              ? 'No convertible'
              : MOTIVO[r.motivo];
    }
    return fila;
  });
  const hayNoConvertibles = d.saldos.some((s) => s.criterio !== 'sec');

  const columnasImpuestos: readonly Columna<{
    codigo: string;
    nombre: string;
    ingresos: number | null;
  }>[] = [
    { clave: 'codigo', titulo: 'Código' },
    { clave: 'nombre', titulo: 'Categoría' },
    {
      clave: 'ingresos',
      titulo: 'Ingresos del año (millones de euros)',
      tipo: 'numero',
      decimales: 0,
    },
  ];

  return (
    <div className="escala-cuerpo">
      <h2 id={APARTADOS.recaudacion.destino} tabIndex={-1}>
        {APARTADOS.recaudacion.titulo}
      </h2>
      <TextoDividido titulo="Cuándo se puede dividir" tipo="metodo">
        Esta pestaña expresa cada definición de saldo de la Seguridad Social como porcentaje de los
        ingresos por una categoría de impuestos. Se muestran a la vez todas las definiciones que la
        web ya explica. Solo se divide cuando el saldo y los ingresos son del mismo año y tienen el
        mismo criterio de registro; si no, la celda dice «No convertible».
      </TextoDividido>
      <div className="escala-controles">
        <Field etiqueta="Año" ayuda="Años con saldo SEC e ingresos por las cuatro categorías.">
          {(atributos) => (
            <select
              {...atributos}
              value={String(anioElegido ?? '')}
              onChange={(e) => {
                onAnio(Number(e.target.value));
              }}
            >
              {d.anios.map((a) => (
                <option key={a} value={String(a)}>
                  {a}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      {anioElegido === undefined ? (
        <p role="status">No hay ningún año con saldo SEC e ingresos por impuestos.</p>
      ) : (
        <>
          <DataTable<Fila>
            titulo={`Saldo de la Seguridad Social como porcentaje de los ingresos por impuestos, ${anioElegido}`}
            columnas={columnas}
            filas={filas}
            pie={
              <>
                Los códigos de las columnas son los de las categorías de impuestos de la tabla
                siguiente. Todas las definiciones de saldo aparecen en el mismo orden que en
                «Financiación y déficit».
              </>
            }
          />
          <div className="escala-categorias">
            <DataTable
              titulo={`Ingresos de las Administraciones Públicas por categoría de impuestos, ${anioElegido}`}
              columnas={columnasImpuestos}
              filas={d.impuestos.map((i) => ({
                codigo: i.codigo,
                nombre: i.nombre,
                ingresos: valorEn(i.puntos, anioElegido) ?? null,
              }))}
              pie={<>Las cifras están en millones de euros corrientes.</>}
            />
          </div>
        </>
      )}
      <SourceLine
        titulo="Saldos e ingresos por impuestos"
        datos={[...d.saldos.map((s) => s.dato), ...d.impuestos.map((i) => i.dato)]}
      />
      <div className="escala-notas" role="note" aria-label="Qué hay que tener en cuenta">
        <h3>Qué hay que tener en cuenta</h3>
        <ul>
          <li>
            El resultado es una escala de magnitud: los saldos de la Seguridad Social y los ingresos
            por impuestos de todas las Administraciones Públicas tienen perímetros y finalidades
            distintos.
          </li>
          <li>
            Los ingresos por impuestos están en categorías del sistema europeo de cuentas (SEC). La
            fuente no las pone en correspondencia con los impuestos concretos del sistema tributario
            español, y esta web tampoco.
          </li>
          {hayNoConvertibles ? (
            <li>
              Los saldos de la ejecución del presupuesto usan el criterio presupuestario (derechos y
              obligaciones reconocidos). Los datos de esta web no incluyen ingresos por impuestos
              con ese criterio ni con el de caja, así que esas definiciones no se convierten.
            </li>
          ) : null}
          <li>
            Un valor negativo indica necesidad de financiación; uno positivo, capacidad. Los nombres
            de las categorías son los del SEC en español; la fuente de las cifras los publica en
            inglés.
          </li>
        </ul>
      </div>

      <h3>Definiciones</h3>
      <BloqueDefiniciones>
        {DEFINICIONES_ESCALA_RECAUDACION.map((id) => (
          <DefinitionById key={id} id={id} fuentes={fuentesDefinicionEscalaRecaudacion} />
        ))}
        {DEFINICIONES_DE_SALDO.map((id) => (
          <DefinitionById key={id} id={id} fuentes={fuentesDefinicionEscalaRecaudacion} />
        ))}
      </BloqueDefiniciones>
    </div>
  );
}
