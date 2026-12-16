import { Link } from 'react-router-dom';
import { DataTable } from '../../components/DataTable';
import { Definition } from '../../components/Definition';
import { formatearNumero } from '../../engine/formato';
import { recuentos } from './recuentos';
import { Respaldo } from './Respaldo';
import { tituloApartado } from './apartados';
import { InternalLink } from '../../components/InternalLink';
import { TextoDividido } from '../../components/TextoDividido';

/** Apartado «Qué significa la confianza y la revisión actuarial». */
/** Nombre público de una ronda de revisión: sin «Consulta» ni «Tanda» (término interno). */
function etiquetaRonda(referencia: string): string {
  return referencia.replace(/^Consulta del/, 'Revisión del').replace(/^Tanda (\d)/, 'Ronda $1');
}

/** Texto de una afirmación pendiente sin nombres de fase, de ronda ni de «revisor» (términos internos). */
function textoPublico(texto: string): string {
  return texto
    .replace(/\(fases? [^;)]*;\s*/gi, '(')
    .replace(/\s*\(fases? [^)]*\)/gi, '')
    .replace(/\s*\(cuarta tanda\)/gi, '')
    .replace(/según el revisor/g, 'según la revisión')
    .replace(/\blectura provisional\b/gi, 'lectura de confianza baja o media');
}

export function SeccionConfianza() {
  const { afirmaciones, tandas, lecturas } = recuentos;
  const t3 = tandas.tanda3;
  const referenciaUnica = tandas.gruposRevisados.filter((g) => !g.referencia.startsWith('Tanda'));
  return (
    <section
      className="seccion prosa met-seccion"
      id="met-confianza"
      aria-labelledby="met-confianza-titulo"
    >
      <h2 id="met-confianza-titulo" tabIndex={-1}>
        {tituloApartado('met-confianza')}
      </h2>
      <TextoDividido>
        Hay tres conceptos distintos que no se mezclan: la confianza de cada dato, el estado de cada
        lectura de la norma y la confianza de las salidas de los modelos. Aparte está la revisión
        actuarial de las afirmaciones y de las reglas de cálculo. Cada uno se registra por separado.
        El criterio es profesional, sin una norma que lo fije, y ningún nivel de confianza expresa
        una probabilidad de acierto.
      </TextoDividido>

      <h3>Confianza del dato</h3>
      <Definition termino="Confianza del dato (alta, media o baja)">
        Nivel que acompaña a cada dato. Se registra en los datos; la web no lo muestra junto a cada
        fuente.
      </Definition>
      <ul>
        <li>
          Alta: cifra copiada sin transformar de una fuente oficial primaria (BOE, INE, Seguridad
          Social, IGAE, Eurostat, OCDE, Tribunal de Cuentas), o recalculada desde datos de confianza
          alta con una operación exacta que comprueba una prueba automática.
        </li>
        <li>
          Media: documento oficial que no es la fuente primaria; dato derivado con un supuesto
          (interpolación, enlace de series, reparto o conversión de periodo); fuente primaria con
          una discrepancia menor sin resolver; o texto leído por reconocimiento de caracteres.
        </li>
        <li>
          Baja: valor deducido sin una fuente que lo diga, estimación con supuestos fuertes,
          convención ilustrativa o fuente no oficial.
        </li>
      </ul>

      <h3>Estado de la lectura de la norma</h3>
      <p>
        Las lecturas del motor son dudas de interpretación de la norma y se marcan como decididas,
        provisionales o pendientes. Es otro concepto: una cifra del BOE tiene confianza alta aunque
        la lectura que la usa sea provisional. Se describen en el apartado{' '}
        <InternalLink destino="met-lecturas-titulo">{tituloApartado('met-lecturas')}</InternalLink>.
      </p>

      <h3>Confianza de las salidas de los modelos</h3>
      <TextoDividido>
        Ninguna proyección lleva confianza alta. Lleva «media» si sus entradas tienen confianza alta
        o media, si su contraste con una fuente externa está documentado con una tolerancia escrita
        y si tiene pruebas automáticas; «baja» si falta algo de eso o si el modelo es una versión
        preliminar. Toda salida es una proyección condicionada a sus supuestos y se lee junto a sus
        sensibilidades cuando las hay.
      </TextoDividido>

      <h3>Estado de cada afirmación</h3>
      <TextoDividido>
        Las afirmaciones de los textos de la web y de los datos se registran una a una, con su
        fuente. Una afirmación queda «verificada» si la confianza de su fuente es alta; si no, queda
        «pendiente». Es un estado de la fuente, distinto de la revisión actuarial.
      </TextoDividido>
      <DataTable
        titulo="Afirmaciones registradas por estado de la fuente"
        columnas={[
          { clave: 'estado', titulo: 'Estado' },
          { clave: 'afirmaciones', titulo: 'Afirmaciones', tipo: 'numero' },
        ]}
        filas={[
          { estado: 'Verificada', afirmaciones: afirmaciones.estado.verificada },
          { estado: 'Pendiente', afirmaciones: afirmaciones.estado.pendiente },
          { estado: 'Retirada', afirmaciones: afirmaciones.estado.retirada },
          { estado: 'Total registradas', afirmaciones: afirmaciones.total },
        ]}
      />

      <h3>Revisión actuarial</h3>
      <Definition termino="Revisión actuarial">
        Lectura de una afirmación o de una regla de cálculo con criterio actuarial. Se pide cuando
        la afirmación no es la transcripción literal de una norma o de una cifra publicada.
      </Definition>
      <TextoDividido>
        Cada afirmación tiene uno de estos estados de revisión: «no requiere revisión», «revisada»
        (con la referencia a la respuesta que la respalda), «rechazada» o «pendiente» (con la
        pregunta que falta por responder). La revisión es una opinión experta, no una fuente: una
        corrección solo se aplica si se comprueba en un documento descargado o recalculando desde
        /data.
      </TextoDividido>
      <DataTable
        titulo="Afirmaciones registradas por estado de revisión actuarial"
        columnas={[
          { clave: 'estado', titulo: 'Revisión actuarial' },
          { clave: 'afirmaciones', titulo: 'Afirmaciones', tipo: 'numero' },
        ]}
        filas={[
          { estado: 'No requiere revisión', afirmaciones: afirmaciones.revision.noRequiere },
          { estado: 'Revisada', afirmaciones: afirmaciones.revision.revisada },
          { estado: 'Rechazada', afirmaciones: afirmaciones.revision.rechazada },
          { estado: 'Pendiente', afirmaciones: afirmaciones.revision.pendiente },
        ]}
      />

      <h3>Calendario y estado de cada ronda de revisión</h3>
      <TextoDividido>
        Una ronda de revisión reúne preguntas de interpretación y las respuestas que se incorporan
        al registro. Constan{' '}
        {referenciaUnica.map((g) => `«${etiquetaRonda(g.referencia)}»`).join(' y ')} y la tercera
        ronda{t3.fecha !== null ? ` (respuestas del ${t3.fecha})` : ''}.
      </TextoDividido>
      <DataTable
        titulo="Afirmaciones revisadas, según la referencia de su respuesta"
        columnas={[
          { clave: 'referencia', titulo: 'Referencia de la respuesta' },
          { clave: 'afirmaciones', titulo: 'Afirmaciones revisadas', tipo: 'numero' },
        ]}
        filas={tandas.gruposRevisados.map((g) => ({
          referencia: etiquetaRonda(g.referencia),
          afirmaciones: g.afirmaciones,
        }))}
      />
      <DataTable
        titulo="Tercera ronda: preguntas por parte y estado final"
        columnas={[
          { clave: 'parte', titulo: 'Parte' },
          { clave: 'revisadas', titulo: 'Preguntas revisadas', tipo: 'numero' },
          { clave: 'pendientes', titulo: 'Preguntas con parte pendiente', tipo: 'numero' },
          { clave: 'afirmaciones', titulo: 'Afirmaciones revisadas', tipo: 'numero' },
        ]}
        filas={t3.partes.map((p) => ({
          parte: p.parte,
          revisadas: p.preguntasRevisadas,
          pendientes: p.preguntasPendientes,
          afirmaciones: p.afirmacionesRevisadas,
        }))}
        pie={
          <>
            La tercera ronda tiene {formatearNumero(t3.preguntas)} preguntas, con{' '}
            {formatearNumero(t3.filasRevisadas)} filas revisadas y{' '}
            {formatearNumero(t3.filasPendientes)} pendientes en su tabla de aplicación.
            {t3.preguntasSeparadas > 0
              ? ` ${formatearNumero(t3.preguntasSeparadas)} ${t3.preguntasSeparadas === 1 ? 'pregunta se separó' : 'preguntas se separaron'} en dos afirmaciones, una revisada y otra pendiente, y figura en las dos columnas.`
              : ''}{' '}
            Una pregunta puede afectar a más de una afirmación, por eso el total de afirmaciones es
            mayor.
          </>
        }
      />
      <p>
        El calendario de decisiones sobre las lecturas del motor ({formatearNumero(lecturas.total)}{' '}
        lecturas) se ve por la fecha de su último cambio de estado:
      </p>
      <DataTable
        titulo="Lecturas del motor por fecha de su último cambio de estado"
        columnas={[
          { clave: 'fecha', titulo: 'Fecha' },
          { clave: 'lecturas', titulo: 'Lecturas', tipo: 'numero' },
        ]}
        filas={lecturas.porFecha.map((f) => ({ fecha: f.fecha, lecturas: f.lecturas }))}
      />

      <h3>Afirmaciones con revisión pendiente</h3>
      <p>
        Hoy hay {formatearNumero(afirmaciones.revision.pendiente)} afirmaciones con la revisión
        pendiente:{' '}
        {formatearNumero(
          afirmaciones.revision.pendiente - afirmaciones.pendientesPosterioresATanda3,
        )}{' '}
        corresponden a preguntas de la tercera ronda sin cerrar y{' '}
        {formatearNumero(afirmaciones.pendientesPosterioresATanda3)} se añadieron con posterioridad.
        Se listan todas, una a una y con su pregunta; las pruebas automáticas fijan un tope de
        pendientes y no admiten agruparlas. Las lecturas pendientes del motor se ven en el apartado{' '}
        <InternalLink destino="met-lecturas-titulo">{tituloApartado('met-lecturas')}</InternalLink>.
      </p>
      <DataTable
        titulo="Afirmaciones con revisión actuarial pendiente"
        columnas={[
          { clave: 'id', titulo: 'Afirmación' },
          { clave: 'ubicacion', titulo: 'Dónde aparece' },
          { clave: 'origen', titulo: 'Origen' },
          { clave: 'pregunta', titulo: 'Pregunta pendiente' },
        ]}
        filas={afirmaciones.pendientes.map((p) => ({
          id: p.id,
          ubicacion: textoPublico(p.ubicacion),
          origen: p.posteriorATanda3 ? 'Posterior a la tercera ronda' : 'Tercera ronda',
          pregunta: textoPublico(p.pregunta),
        }))}
      />
      <p className="texto-interfaz">
        Las decisiones sobre las lecturas y su motivo constan en la documentación del proyecto.{' '}
        <Link to="/como-se-calcula">Cómo se calcula</Link> muestra las lecturas que influyen en cada
        prestación.
      </p>
      <Respaldo apartado="confianza" />
    </section>
  );
}
