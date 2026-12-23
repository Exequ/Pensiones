import { Link } from 'react-router-dom';
import { Collapsible } from '../../components/Collapsible';
import { DataTable } from '../../components/DataTable';
import { Definition } from '../../components/Definition';
import { formatearNumero } from '../../engine/formato';
import { nombreDeCarpeta } from './nombres';
import { organismosCortos } from './organismos';
import { recuentos } from './recuentos';
import { Respaldo } from './Respaldo';
import { tituloApartado } from './apartados';
import { TextoDividido } from '../../components/TextoDividido';

const ORGANISMOS_MOSTRADOS = 6;

/** Apartado «De dónde salen los datos». */
export function SeccionDatos() {
  const { fuentes, datos } = recuentos;
  const organismos = organismosCortos(fuentes.porOrganismo);
  const principales = organismos.slice(0, ORGANISMOS_MOSTRADOS);
  const resto = organismos.slice(ORGANISMOS_MOSTRADOS);
  const filasOrganismos = [
    ...principales.map((o) => ({ organismo: o.organismo, fuentes: o.fuentes })),
    ...(resto.length > 0
      ? [
          {
            organismo: `Resto (${formatearNumero(resto.length)} organismos)`,
            fuentes: resto.reduce((suma, o) => suma + o.fuentes, 0),
          },
        ]
      : []),
  ];
  const c = datos.elementosConConfianza;
  return (
    <section
      className="seccion prosa met-seccion"
      id="met-datos"
      aria-labelledby="met-datos-titulo"
    >
      <h2 id="met-datos-titulo" tabIndex={-1}>
        {tituloApartado('met-datos')}
      </h2>
      <TextoDividido titulo="Cómo se genera cada fichero" tipo="metodo">
        Las cifras de la web salen de ficheros de la carpeta de datos del repositorio, no de los
        textos de las páginas. En general, cada fichero se genera con un script de extracción a
        partir de documentos que se descargan de su fuente original (el Boletín Oficial del Estado
        (BOE), la Seguridad Social, el Instituto Nacional de Estadística (INE), Eurostat, la
        Organización para la Cooperación y el Desarrollo Económicos (OCDE), la Comisión Europea)
        durante el trabajo. Algunos ficheros, como los perfiles de ejemplo de «Calcula tu pensión»,
        son de elaboración propia y lo dicen en su fuente.
      </TextoDividido>
      <div className="met-definiciones">
        <Definition termino="Fuente">
          Documento del que sale un dato: su título, el organismo que lo publica y su dirección. Sin
          una fuente con dirección, el formato de los datos rechaza el dato.
        </Definition>
        <Definition termino="Fecha de descarga">
          Día en que se descargó el documento. Es la fecha de consulta, no la de publicación de la
          cifra. Se registra en los datos de cada fuente, pero la web no la muestra junto a ella.
        </Definition>
        <Definition termino="Confianza">
          Nivel «alta», «media» o «baja» que acompaña a cada dato y mide la fiabilidad de su fuente.
          Se registra en los datos, pero la web no lo muestra junto a cada fuente. El apartado «Qué
          significa la confianza y la revisión actuarial» lo explica.
        </Definition>
        <Definition termino="Huella">
          Código, obtenido con una función criptográfica de resumen, que identifica un fichero
          concreto: si el fichero cambia, la huella cambia. El registro de fuentes recoge la de cada
          fichero bruto que alimenta una tabla.
        </Definition>
        <Definition termino="Dato derivado">
          Dato que el proyecto calcula a partir de otros, como una media o un cociente. Se marca
          como derivado en su título, en su descripción o en sus notas.
        </Definition>
      </div>
      <TextoDividido titulo="Cuándo se usan euros constantes" tipo="explicacion">
        Si una fuente no se puede descargar, el hueco no se rellena con estimaciones: se anota en el
        registro de datos pendientes con la dirección exacta, la fecha y el motivo. Cuando una
        página convierte euros corrientes en euros constantes, lo dice y nombra el índice de precios
        que usa.
      </TextoDividido>
      <TextoDividido titulo="Dónde está la referencia completa" tipo="explicacion">
        En cada gráfico, tabla o bloque, el botón «Fuente» o «Fuentes» abre el organismo y el
        conjunto de datos de cada fuente, con el enlace a la publicación oficial y, en las normas,
        los artículos. El título completo, la ubicación exacta y la cita siguen en los ficheros de
        datos. Junto al botón se ve siempre la naturaleza del dato cuando el dato la declara, para
        que una proyección de modelo no se lea como un dato observado.
      </TextoDividido>
      <p>
        Puede haber datos más recientes que los mostrados; se intenta mantener la web actualizada.
      </p>
      <p>
        La página <Link to="/fuentes">«Fuentes»</Link> reúne todas las fuentes de los datos y del
        registro de afirmaciones, agrupadas por organismo y con las páginas que usan cada una; se
        genera a partir de los datos cada vez que se publica la web. El registro de fuentes del
        repositorio conserva además la relación por fichero.
      </p>

      <h3>Recuento actual</h3>
      <p>
        Se calcula al compilar la web, desde los ficheros del repositorio, y por eso cambia cuando
        cambian los datos:
      </p>
      <ul>
        <li>
          {formatearNumero(fuentes.distintas)} fuentes distintas en el registro de fuentes, de{' '}
          {formatearNumero(organismos.length)} organismos.
        </li>
        <li>
          {formatearNumero(datos.ficheros)} ficheros de datos: {formatearNumero(datos.json)} en
          formato JSON y {formatearNumero(datos.csv)} tablas en CSV.
        </li>
        <li>
          {formatearNumero(c.total)} elementos (series, datos, normas, tablas y otros) con nivel de
          confianza: {formatearNumero(c.alta)} de confianza alta, {formatearNumero(c.media)} de
          confianza media y {formatearNumero(c.baja)} de confianza baja.
        </li>
      </ul>
      <Collapsible titulo="Tablas de ficheros y de fuentes" tipo="lista">
        <DataTable
          titulo="Ficheros de datos por tema"
          columnas={[
            { clave: 'carpeta', titulo: 'Tema' },
            { clave: 'json', titulo: 'JSON', tipo: 'numero' },
            { clave: 'csv', titulo: 'CSV', tipo: 'numero' },
          ]}
          filas={datos.porCarpeta.map((f) => ({
            carpeta: nombreDeCarpeta(f.carpeta),
            json: f.json,
            csv: f.csv,
          }))}
        />
        <DataTable
          titulo="Fuentes por organismo"
          columnas={[
            { clave: 'organismo', titulo: 'Organismo' },
            { clave: 'fuentes', titulo: 'Fuentes', tipo: 'numero' },
          ]}
          filas={filasOrganismos}
        />
      </Collapsible>
      <Respaldo apartado="datos" />
    </section>
  );
}
