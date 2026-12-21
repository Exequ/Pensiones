import { DataTable } from '../../components/DataTable';
import { GraficoEdad } from './GraficoEdad';
import type { ModeloModalidad } from './modalidad-presentador';
import { TEXTOS_MODALIDAD as T } from './textos-modalidad';

interface ResultadoModalidadProps {
  modelo: ModeloModalidad;
}

/**
 * Bloque de la jubilación anticipada o demorada junto al resultado (Fase RS): título, una frase, lo
 * que no se cumple (siempre visible), qué cambia en la pensión, la tabla frente a la ordinaria, el
 * límite de la pensión máxima, la salvaguarda de la DT 34.ª con sus dos lecturas y el gráfico de la
 * pensión según la edad. Todo son cifras del motor ya formateadas (`modalidad-presentador.ts`).
 */
export function ResultadoModalidad({ modelo }: ResultadoModalidadProps) {
  return (
    <section className="tp-modalidad" aria-labelledby="tp-modalidad-titulo">
      <h3 id="tp-modalidad-titulo">{modelo.titulo}</h3>
      <p>{modelo.frase}</p>
      {modelo.incumplidos.length > 0 ? (
        <aside className="tp-aviso tp-incumplidos" aria-labelledby="tp-incumplidos-titulo">
          <p id="tp-incumplidos-titulo">
            <strong>{T.noCumpleTitulo}:</strong>
          </p>
          <ul>
            {modelo.incumplidos.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </aside>
      ) : null}
      {modelo.aplicado.length > 0 ? (
        <dl className="tp-cifras tp-cifras-modalidad" aria-label={T.aplicadoTitulo}>
          {modelo.aplicado.map((c) => (
            <div key={c.etiqueta} className="tp-cifra">
              <dt>{c.etiqueta}</dt>
              <dd>
                {c.valor}
                {c.detalle ? <span className="tp-cifra-detalle"> · {c.detalle}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {modelo.efecto ? (
        <section className="tp-subseccion" aria-labelledby="tp-efecto-titulo">
          <h4 id="tp-efecto-titulo">{T.efectoTitulo}</h4>
          <DataTable
            titulo={T.efectoTabla}
            ocultarTitulo
            columnas={[
              { clave: 'concepto', titulo: 'Jubilación' },
              { clave: 'fecha', titulo: 'Fecha' },
              { clave: 'edad', titulo: 'Edad' },
              {
                clave: 'pension',
                titulo: 'Pensión mensual (por paga)',
                tipo: 'euros',
                decimales: 2,
              },
              {
                clave: 'cambioEuros',
                titulo: 'Cambio (euros al mes)',
                tipo: 'euros',
                decimales: 2,
                conSigno: true,
              },
              {
                clave: 'cambioRelativo',
                titulo: 'Cambio (%)',
                tipo: 'porcentaje',
                decimales: 2,
                conSigno: true,
              },
            ]}
            filas={modelo.efecto.filas.map((f) => ({ ...f }))}
          />
        </section>
      ) : null}
      {modelo.opcionesDemora ? (
        <section className="tp-subseccion" aria-labelledby="tp-demora-titulo">
          <h4 id="tp-demora-titulo">{T.demoraOpcionesTitulo}</h4>
          <DataTable
            titulo={T.demoraOpcionesTabla}
            ocultarTitulo
            columnas={[
              { clave: 'forma', titulo: 'Forma de cobrar el complemento', tipo: 'texto' },
              { clave: 'pension', titulo: 'Pensión inicial (por paga)', tipo: 'texto' },
              { clave: 'porcentaje', titulo: 'Porcentaje de la base reguladora', tipo: 'texto' },
              { clave: 'pagoUnico', titulo: 'Pago único (tanto alzado)', tipo: 'texto' },
              { clave: 'cantidadAnual', titulo: 'Cantidad anual por el exceso', tipo: 'texto' },
            ]}
            filas={modelo.opcionesDemora.filas.map((f) => ({ ...f }))}
          />
          <p>{T.demoraOpcionesFrase}</p>
          {modelo.opcionesDemora.lectura ? <p>{modelo.opcionesDemora.lectura}</p> : null}
        </section>
      ) : null}
      {modelo.tope ? <p className="tp-tope">{modelo.tope}</p> : null}
      {modelo.dt34 ? (
        <section className="tp-subseccion tp-dt34" aria-labelledby="tp-dt34-titulo">
          <h4 id="tp-dt34-titulo">{T.dt34Titulo}</h4>
          <DataTable
            titulo={T.dt34Tabla}
            ocultarTitulo
            columnas={[
              { clave: 'lectura', titulo: 'Interpretación' },
              { clave: 'pension', titulo: 'Pensión mensual (por paga)', tipo: 'texto' },
            ]}
            filas={modelo.dt34.filas.map((f) => ({ ...f }))}
          />
          <p>{modelo.dt34.frase}</p>
        </section>
      ) : null}
      {modelo.curva ? (
        <section className="tp-subseccion" aria-labelledby="tp-curva-titulo">
          <h4 id="tp-curva-titulo">{T.graficoSeccion}</h4>
          <GraficoEdad puntos={modelo.curva.puntos} filas={modelo.curva.filas} />
        </section>
      ) : null}
      {modelo.sinComparacion ? (
        <p className="tp-sin-comparacion">
          <strong>{T.sinComparacion}.</strong> {modelo.sinComparacion}
        </p>
      ) : null}
      <p className="tp-aviso-euros">{modelo.avisoEuros}</p>
    </section>
  );
}
