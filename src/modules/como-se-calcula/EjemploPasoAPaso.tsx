import { quitarCitas } from '../../engine/citas-normativas';
import { DataTable } from '../../components/DataTable';
import { SourceLine } from '../../components/SourceLine';
import { formatearEuros, formatearNumero } from '../../engine/formato';
import { datosDeUbicacion, ejemplosCalculo, textoReferencia } from './datos-como';
import { ETIQUETA_ESTADO_PENSION, type EjemploCalculado } from './ejemplos';
import type { Esquema } from './esquemas';
import { sinIdentificadores } from './formato-pasos';

const euros2 = (v: number): string => formatearEuros(v, { decimales: 2 });

/** Números (1-based) de los pasos del esquema que cubren un paso del motor. */
function pasosDelEsquema(esquema: Esquema, idMotor: string): string {
  const numeros = esquema.pasos.flatMap((p, i) => (p.pasosMotor.includes(idMotor) ? [i + 1] : []));
  return numeros.length === 0 ? '—' : numeros.map((n) => formatearNumero(n)).join(', ');
}

/**
 * Un ejemplo calculado por el motor, paso a paso: qué entra, qué requisitos se comprueban, cada paso
 * con su resultado, su norma y los parámetros de /data que usa, y la pensión inicial.
 */
export function EjemploPasoAPaso({
  ejemplo,
  esquema,
}: {
  readonly ejemplo: EjemploCalculado;
  readonly esquema: Esquema;
}) {
  const idBase = `ejemplo-${ejemplo.id}`;
  const referencias = ejemplo.pasos.flatMap((p) => p.parametros.map((r) => ({ paso: p, ref: r })));
  const parametros = ejemplo.pasos.flatMap((p) => {
    const textos = [...new Set(p.parametros.flatMap((r) => textoReferencia(r) ?? []))];
    return textos.length === 0 ? [] : [{ paso: p, textos }];
  });
  const datosFuente = referencias.flatMap(({ paso, ref }) =>
    ref.dato === undefined ? [] : [{ ...ref.dato, rotulo: quitarCitas(paso.titulo) }],
  );
  // Las normas de cada requisito y de cada paso no se ven en las tablas: van a su «Fuentes».
  const normasRequisitos = ejemplo.requisitos.flatMap((r) =>
    datosDeUbicacion(quitarCitas(r.descripcion), r.articulo),
  );
  const normasPasos = ejemplo.pasos.flatMap((p) =>
    datosDeUbicacion(quitarCitas(p.titulo), p.articulo),
  );
  return (
    <details className="como-ejemplo" id={idBase}>
      <summary>
        <span className="como-ejemplo-titulo">{ejemplo.titulo}</span>
        <span className="como-ejemplo-resumen">
          {' '}
          · pensión inicial {euros2(ejemplo.pensionMensual)} por paga
        </span>
      </summary>
      <div className="como-ejemplo-cuerpo">
        <p>{ejemplo.descripcion}</p>
        <p className="como-ilustrativo">{ejemplosCalculo().nota}</p>

        <h4 className="como-subtitulo">Qué entra</h4>
        <DataTable
          titulo={`Datos de entrada: ${ejemplo.titulo}`}
          ocultarTitulo
          columnas={[
            { clave: 'etiqueta', titulo: 'Dato' },
            { clave: 'valor', titulo: 'Valor' },
          ]}
          filas={[...ejemplo.entradas, ...ejemplo.supuestos].map((f) => ({
            etiqueta: f.etiqueta,
            valor: f.valor,
          }))}
        />

        <h4 className="como-subtitulo">Requisitos que se comprueban</h4>
        <DataTable
          titulo={`Requisitos: ${ejemplo.titulo}`}
          ocultarTitulo
          columnas={[
            { clave: 'descripcion', titulo: 'Requisito' },
            { clave: 'valor', titulo: 'Acredita' },
            { clave: 'exigido', titulo: 'Se exige' },
            { clave: 'cumple', titulo: '¿Cumple?' },
          ]}
          filas={ejemplo.requisitos.map((r) => ({
            descripcion: quitarCitas(r.descripcion),
            valor: quitarCitas(r.valor),
            exigido: quitarCitas(r.exigido),
            cumple: r.cumple ? 'Sí' : 'No',
          }))}
        />
        <SourceLine
          datos={normasRequisitos}
          titulo={`Normas de los requisitos: ${ejemplo.titulo}`}
        />

        <h4 className="como-subtitulo">Cálculo paso a paso</h4>
        <DataTable
          titulo={`Pasos del cálculo: ${ejemplo.titulo}`}
          ocultarTitulo
          columnas={[
            { clave: 'esquema', titulo: 'Paso del esquema' },
            { clave: 'paso', titulo: 'Paso del cálculo' },
            { clave: 'resultado', titulo: 'Resultado' },
          ]}
          filas={ejemplo.pasos.map((p) => ({
            esquema: pasosDelEsquema(esquema, p.id),
            paso: quitarCitas(
              sinIdentificadores(p.detalle === undefined ? p.titulo : `${p.titulo}. ${p.detalle}`),
            ),
            resultado: quitarCitas(p.valor),
          }))}
        />
        <SourceLine
          datos={normasPasos}
          titulo={`Normas de los pasos del cálculo: ${ejemplo.titulo}`}
        />

        <details className="como-parametros-paso">
          <summary>Parámetros que sostienen cada paso</summary>
          <ul className="como-lista-parametros">
            {parametros.map(({ paso, textos }) => (
              <li key={paso.id}>
                <span className="como-etiqueta">{quitarCitas(paso.titulo)}:</span>{' '}
                {textos.join('; ')}.
              </li>
            ))}
          </ul>
          <SourceLine
            datos={datosFuente}
            titulo={`Parámetros que sostienen cada paso: ${ejemplo.titulo}`}
          />
        </details>

        <p className="como-resultado">
          <strong>Resultado.</strong> {ETIQUETA_ESTADO_PENSION[ejemplo.estado] ?? ejemplo.estado}:{' '}
          <span className="como-importe">{euros2(ejemplo.pensionMensual)}</span> por paga, es decir,{' '}
          {euros2(ejemplo.pensionAnual)} al año en {formatearNumero(ejemplo.pagas)} pagas.
        </p>
        {ejemplo.avisos.length > 0 ? (
          <>
            <h4 className="como-subtitulo">Avisos del cálculo</h4>
            <ul className="como-avisos">
              {ejemplo.avisos.map((a) => (
                <li key={a}>{quitarCitas(a)}</li>
              ))}
            </ul>
          </>
        ) : null}
        <p className="como-pie-ejemplo">
          El resultado se ha comprobado con las mismas cuentas hechas a mano.
        </p>
      </div>
    </details>
  );
}
