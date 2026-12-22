import { Collapsible } from '../../components/Collapsible';
import { DataTable, type Columna } from '../../components/DataTable';
import { SourceLine } from '../../components/SourceLine';
import { formatearNumero } from '../../engine/formato';
import { APARTADOS } from './apartados';
import type { DatosCobrado } from './datos-cobrado';
import { cociente, ETIQUETA_PERSONA, pct, pctDescuento } from './etiquetas';

type FilaDevesa = Record<string, string | number | null> & {
  medida: string;
  dosTipos: number;
  mismoTipo: number;
};

type FilaM7Devesa = Record<string, string | number | null> & {
  persona: string;
  sexo: string;
  dosTipos: number;
  mismoTipo: number;
};

/**
 * «Según Devesa et al. (2025)…»: su cociente (FdEA) de las altas de jubilación de 2023, con y sin
 * complementos, y las diferencias de método con M7 en un desplegable.
 */
export function Devesa({ d }: { readonly d: DatosCobrado }) {
  const v = d.devesa;
  const dos = `${pctDescuento(v.descuentoCotizaciones)} y ${pctDescuento(v.descuentoPensiones)}`;
  const uno = `${pctDescuento(v.descuentoCotizaciones)} en ambas`;
  const columnas: readonly Columna<FilaDevesa>[] = [
    { clave: 'medida', titulo: 'Pensión que se cuenta' },
    { clave: 'dosTipos', titulo: dos, tipo: 'numero', decimales: 2 },
    { clave: 'mismoTipo', titulo: uno, tipo: 'numero', decimales: 2 },
  ];
  const filas: FilaDevesa[] = [
    { medida: 'Con complementos', dosTipos: v.fdea, mismoTipo: v.fdeaMismoTipo },
    {
      medida: 'Sin complementos (contributiva)',
      dosTipos: v.fdeaContributivo,
      mismoTipo: v.fdeaContributivoMismoTipo,
    },
  ];
  const columnasM7: readonly Columna<FilaM7Devesa>[] = [
    { clave: 'persona', titulo: 'Persona tipo de M7' },
    { clave: 'sexo', titulo: 'Sexo' },
    { clave: 'dosTipos', titulo: dos, tipo: 'numero', decimales: 2 },
    { clave: 'mismoTipo', titulo: uno, tipo: 'numero', decimales: 2 },
  ];
  const filasM7: FilaM7Devesa[] = d.contrasteFdea.map((f) => ({
    persona: ETIQUETA_PERSONA[f.persona as keyof typeof ETIQUETA_PERSONA],
    sexo: f.sexo,
    dosTipos: f.dosTipos,
    mismoTipo: f.mismoTipo,
  }));

  return (
    <section className="seccion prosa" aria-labelledby={APARTADOS.devesa.destino}>
      <h2 id={APARTADOS.devesa.destino} tabIndex={-1}>
        {APARTADOS.devesa.titulo}
      </h2>
      <p>
        Según Devesa et al. (2025), con {formatearNumero(v.altas)} altas de jubilación de 2023 de la
        Muestra Continua de Vidas Laborales, por cada euro cotizado se esperan cobrar{' '}
        <strong>{cociente(v.fdea)} euros</strong> en valor actual (lo que llaman factor de equidad
        actuarial, FdEA), {cociente(v.fdeaContributivo)} sin complementos. Su TIR real es del{' '}
        {pct(v.tir)} ({pct(v.tirContributiva)} sin complementos).
      </p>
      <DataTable
        titulo="Factor de equidad actuarial de las altas de jubilación de 2023, según Devesa et al. (2025)"
        columnas={columnas}
        filas={filas}
        pie="Columnas: tipo de interés real con el que se descuentan las cotizaciones y las pensiones."
      />
      <SourceLine datos={v.datos} titulo="Factor de equidad actuarial según Devesa et al. (2025)" />
      <Collapsible titulo="En qué se diferencian los dos cálculos" tipo="metodo">
        <ul>
          <li>
            Personas: la publicación usa altas reales, con sus carreras, sus lagunas y sus
            complementos; M7 usa tres personas tipo nacidas en el mismo año, con carreras completas.
          </li>
          <li>
            Descuento: la publicación descuenta las cotizaciones al{' '}
            {pctDescuento(v.descuentoCotizaciones)} y las pensiones al{' '}
            {pctDescuento(v.descuentoPensiones)}; M7 usa un único tipo real para las dos.
          </li>
          <li>
            Mortalidad: la publicación usa las tablas del INE de su año; M7, la del INE de la
            generación de la persona.
          </li>
          <li>
            Complementos: la cifra principal de la publicación incluye los complementos a mínimos y
            el de brecha de género; M7 los deja fuera.
          </li>
          <li>
            El cociente de M7 «a la jubilación» es el que corresponde al FdEA. La medida vista desde
            el inicio de la vida laboral no lleva ese nombre.
          </li>
          <li>
            La publicación calcula además una TIR del sistema, que suma las cotizaciones de quienes
            no llegan a jubilarse; la de arriba es la del conjunto de altas.
          </li>
        </ul>
        <DataTable
          titulo="Cociente de M7 a la jubilación con los tipos de descuento de la publicación"
          columnas={columnasM7}
          filas={filasM7}
          pie="Tipo imputable a la jubilación, mortalidad del INE de la generación, sin viudedad ni complemento."
        />
        <SourceLine
          datos={d.datoContrasteFdea}
          titulo="Cociente de M7 con los tipos de la publicación"
        />
      </Collapsible>
    </section>
  );
}
