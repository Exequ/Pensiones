import { Link } from 'react-router-dom';
import glosarioJson from '../../../data/internacional/glosario-conceptos.json';
import repartoJson from '../../contenido/definiciones/reparto.json';
import { Collapsible } from '../../components/Collapsible';
import { Definition } from '../../components/Definition';
import { Kicker } from '../../components/Kicker';
import { InternalLink } from '../../components/InternalLink';
import { SourceLine } from '../../components/SourceLine';
import { ArchivoDatos, Dato } from '../../engine/esquema-datos';
import { formatearPorcentaje } from '../../engine/formato';
import { decimal2, entero, millonesEuros } from '../../modules/historico/formatos';
import { datosMensajeCentral, type Cita } from './datos-mensaje-central';
import './MensajeCentral.css';

/** Ancla del encabezado de la tarjeta del déficit en «Mitos y realidades». */
const ANCLA_DEFICIT = 'sistema-en-deficit-titulo';

/** Nombre completo con la sigla, para la primera mención de «PIB» en la página. */
const PIB = 'Producto Interior Bruto (PIB)';

/**
 * Definición «Reparto» del módulo de definiciones (la misma que en «Otros sistemas») con sus fuentes
 * del glosario, sin cargar el módulo entero de definiciones.
 */
function definicionReparto(): {
  termino: string;
  texto: readonly string[];
  datos: readonly Dato[];
} {
  const glosario = ArchivoDatos.parse(glosarioJson).data ?? [];
  const datos = repartoJson.datos.map((referencia) => {
    const id = referencia.split('#')[1];
    const d = glosario.find((x) => x.id === id);
    if (d === undefined) throw new Error(`Definición «reparto»: falta la fuente ${referencia}`);
    const { id: _id, ...dato } = d;
    return Dato.parse(dato);
  });
  return { termino: repartoJson.termino, texto: repartoJson.texto, datos };
}

function CitaCorta({ cita }: { readonly cita: Cita }) {
  return (
    <>
      «{cita.texto}» ({cita.lugar})
    </>
  );
}

/**
 * Bloque «Lo esencial» de la portada (fase RM, decisión del usuario del 14-12-2026): el sistema es de
 * reparto, ninguna norma garantiza una pensión con una relación determinada con lo cotizado y, con la
 * ley actual, las cotizaciones no alcanzan y la diferencia crece en la proyección de la web. Cuatro
 * cifras de /data, cada una con su enlace y su fuente, una conclusión con su criterio y el desplegable
 * «Por qué lo decimos». Texto sin cifras escritas a mano. Fase UX4: cada cifra es un bloque de color con
 * el número en grande; las frases son las mismas.
 */
export default function MensajeCentral() {
  const d = datosMensajeCentral();
  const reparto = definicionReparto();
  const { brecha: br, reformas: rf, cobrado: cc, proyeccion: pr, citas } = d;
  const pct2 = (v: number) => formatearPorcentaje(v, { decimales: 2 });
  const faltan = br.importe > 0;
  const crece = pr.aumento > 0;
  const aumento = decimal2(Math.abs(pr.aumento));
  const descuento = formatearPorcentaje(cc.descuento, { maxDecimales: 2 });

  return (
    <section className="esencial" aria-labelledby="esencial-titulo">
      <div className="esencial-cabeza">
        <Kicker>Lo esencial</Kicker>
        <h2 id="esencial-titulo" className="esencial-titulo">
          Tu pensión futura no está garantizada por lo que cotizas
        </h2>
      </div>
      <div className="esencial-entradas">
        <p className="esencial-entrada">
          El sistema es de reparto: las cotizaciones de cada año pagan las pensiones de ese año, y
          lo que cotizas no se guarda en una cuenta a tu nombre.
        </p>
        <p className="esencial-entrada">
          Ninguna norma garantiza que tu pensión guarde una relación determinada con lo que
          cotizaste: la Constitución encarga pensiones suficientes y actualizadas, y la fórmula la
          fija la ley, que ha cambiado varias veces.
        </p>
      </div>

      <ul className="esencial-cifras">
        <li className="esencial-cifra">
          <h3 className="esencial-titular">
            <span className="esencial-numero">
              {formatearPorcentaje(br.cobertura, { decimales: 1 })}
            </span>{' '}
            del gasto en prestaciones contributivas de {br.anio}
          </h3>
          <p className="esencial-texto">
            lo pagan las cotizaciones.{' '}
            {faltan
              ? `Faltan ${millonesEuros(br.importe)}, el ${pct2(br.pib)} del ${PIB}.`
              : `Sobran ${millonesEuros(-br.importe)}, el ${pct2(-br.pib)} del ${PIB}.`}
          </p>
          <p className="esencial-enlace">
            <InternalLink pagina="/mitos-y-realidades" destino={ANCLA_DEFICIT}>
              Cómo se calcula, en «Mitos y realidades»
            </InternalLink>
          </p>
          <SourceLine datos={br.datos} titulo="Brecha contributiva" />
        </li>

        <li className="esencial-cifra">
          <h3 className="esencial-titular">
            <span className="esencial-numero">{entero(rf.numero)}</span> leyes y decretos-leyes
          </h3>
          <p className="esencial-texto">
            han cambiado la fórmula de la pensión de jubilación o la revalorización de las pensiones
            desde la reforma de {rf.desde} ({rf.nombreInicio}).
          </p>
          <p className="esencial-enlace">
            <Link to="/reformas">Las normas, en «Reformas»</Link>
          </p>
          <SourceLine datos={rf.datos} titulo="Normas que cambian la fórmula o la revalorización" />
        </li>

        <li className="esencial-cifra">
          <h3 className="esencial-titular">
            <span className="esencial-numero">
              {decimal2(cc.rango.minimo)} a {decimal2(cc.rango.maximo)}
            </span>{' '}
            euros cobrados por cada euro cotizado
          </h3>
          <p className="esencial-texto">
            contando solo la parte de la cotización que corresponde a la jubilación, para quien se
            jubila en {cc.anio} con carrera completa, según su base y su sexo (cálculo de la web,
            modelo {cc.modelo}, valor actual al {descuento} real). La diferencia la pagan las
            cotizaciones y las aportaciones del Estado de cada año.
          </p>
          <p className="esencial-enlace">
            <Link to="/cobrado-frente-a-cotizado">El cálculo, en «Cobrado frente a cotizado»</Link>
          </p>
          <SourceLine datos={cc.datos} titulo="Cobrado frente a cotizado" />
        </li>

        <li className="esencial-cifra">
          <h3 className="esencial-titular">
            <span className="esencial-numero">{aumento}</span> puntos del PIB{' '}
            {crece ? 'más' : 'menos'} en {pr.anioFinal} que en {pr.anioObservado}
          </h3>
          <p className="esencial-texto">
            es lo que la proyección de la web, con la ley actual, {crece ? 'añade a' : 'quita de'}{' '}
            la diferencia entre las prestaciones contributivas de la Seguridad Social y las
            cotizaciones que las pagan, sin Clases Pasivas (cálculo de la web, modelo {pr.modelo}).
          </p>
          <p className="esencial-enlace">
            <Link to="/proyecciones">La proyección, en «Proyecciones»</Link>
          </p>
          <SourceLine datos={pr.datos} titulo="Proyección del modelo financiero" />
        </li>
      </ul>

      <div className="esencial-conclusion">
        <p>
          <strong>Conclusión de la web:</strong>{' '}
          {faltan
            ? `con la ley actual, el sistema no se paga con sus cotizaciones: en ${String(br.anio)} cubren el ${formatearPorcentaje(br.cobertura, { decimales: 1 })} del gasto contributivo.`
            : `en ${String(br.anio)}, las cotizaciones cubren el gasto contributivo.`}{' '}
          {`Según la proyección de la web, la diferencia entre las prestaciones contributivas de la Seguridad Social y las cotizaciones que las pagan, sin Clases Pasivas, ${crece ? 'aumenta' : 'disminuye'} ${aumento} puntos del PIB hasta ${String(pr.anioFinal)}.`}{' '}
          Cubrirla exige más cotizaciones u otros ingresos, menos gasto en prestaciones o más dinero
          del Estado.
        </p>
        <p className="esencial-criterio">
          Criterio: el sistema se paga con sus cotizaciones si las cotizaciones sin el Mecanismo de
          Equidad Intergeneracional (MEI) ni el cese de actividad alcanzan para el gasto en
          prestaciones contributivas del mismo año.
        </p>
      </div>

      <Collapsible titulo="Por qué lo decimos" className="esencial-desplegable">
        <h3>Qué garantiza la Constitución</h3>
        <p>
          Un régimen público de Seguridad Social: <CitaCorta cita={citas.art41} />. Y pensiones
          suficientes y actualizadas: <CitaCorta cita={citas.art50} />.
        </p>
        <p>
          Los dos artículos están entre los principios rectores («{citas.capitulo.texto}»), que
          guían las leyes y a los poderes públicos, pero ante los tribunales{' '}
          <CitaCorta cita={citas.art53} />.
        </p>
        <h3>Qué no garantiza</h3>
        <p>
          Una cuantía ligada a lo cotizado. Según el Tribunal Constitucional (
          {citas.stcCuantia.dato.source.title}), <CitaCorta cita={citas.stcCuantia} />, y{' '}
          <CitaCorta cita={citas.stcCotizacion} />. La fórmula de cada pensión y su revalorización
          las fija la ley: desde {rf.desde} las han cambiado {entero(rf.numero)} normas con rango de
          ley, que tocan la base reguladora, el porcentaje por años cotizados, el factor de
          sostenibilidad o la revalorización (los decretos que solo aplican cada año la regla
          vigente no cuentan).
        </p>
        <ul>
          {rf.titulos.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <Definition termino={reparto.termino}>
          {reparto.texto.map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </Definition>
        <SourceLine datos={reparto.datos} titulo="Definición de reparto" />
        <h3>Hipótesis de la proyección</h3>
        <p>
          Modelo {pr.modelo} de la web, escenario base: ley actual congelada, salarios reales que
          crecen un {formatearPorcentaje(pr.g, { maxDecimales: 2 })} al año y precios un{' '}
          {formatearPorcentaje(pr.ipc, { maxDecimales: 2 })}; es una proyección, no una previsión.
        </p>
        <p>
          La diferencia es la de la primera cifra sin Clases Pasivas, que {pr.modelo} no proyecta:
          las cotizaciones sin MEI ni cese de actividad menos las pensiones, la incapacidad temporal
          y las demás prestaciones contributivas de la Seguridad Social. También quedan fuera las
          prestaciones no contributivas y los complementos a mínimos. Pasa del{' '}
          {pct2(-pr.saldoObservado)} del PIB en {pr.anioObservado} al {pct2(-pr.saldoFinal)} en{' '}
          {pr.anioFinal}. El aumento no se suma al {pct2(br.pib)} de la primera cifra, que incluye
          Clases Pasivas. En {pr.anioFinal} el PIB es el aproximado del modelo, no el del Instituto
          Nacional de Estadística (INE).
        </p>
        <p>
          Dos supuestos mueven el resultado. La incapacidad temporal y las demás prestaciones se
          mantienen en el mismo porcentaje del PIB: si crecen más, el aumento es mayor. La cuota de
          solidaridad de los salarios por encima de la base máxima no se proyecta: con ella, el
          aumento es menor.
        </p>
        <SourceLine
          datos={[
            citas.art41.dato,
            citas.art50.dato,
            citas.capitulo.dato,
            citas.art53.dato,
            citas.stcCuantia.dato,
            citas.stcCotizacion.dato,
          ]}
          titulo="Constitución y Tribunal Constitucional"
        />
      </Collapsible>
    </section>
  );
}
