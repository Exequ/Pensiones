import { Link } from 'react-router-dom';
import { Collapsible } from '../../components/Collapsible';
import { SourceLine } from '../../components/SourceLine';
import { normaCorta } from '../../engine/fuente-corta';
import type { ReformaVista, TablaVista } from './datos-reformas';
import { ETIQUETA_DESTINO, RUTA_DESTINO } from './ids-datos';
import { TablaReforma } from './TablaReforma';

const BASE_VIGOR = {
  'metadatos-boe': 'según los metadatos del BOE',
  'disposicion-final': 'según la disposición final de la norma',
  cronologia: 'según la cronología de esta página, que recoge el texto de la norma',
  'regla-sobre-publicacion': 'calculada con la regla sobre la publicación que recoge la cronología',
  'sin-texto': 'no consta en las fuentes consultadas',
} as const;

export const ID_FICHA = (id: string): string => `ref-${id}`;

/**
 * Una ficha por norma, con la misma estructura en todas (la comprueba `pagina.test.tsx`): primero qué
 * cambia y después los datos de la norma (fase UX8b).
 */
export function FichaReforma({ reforma }: { readonly reforma: ReformaVista }) {
  const id = ID_FICHA(reforma.id);
  const { norma } = reforma;
  const vigor = norma.entradaEnVigor;
  const tablasPorParametro = (p: string): readonly TablaVista[] =>
    reforma.tablas.filter((t) => t.parametro === p);
  return (
    <article className="ref-ficha" id={id} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} tabIndex={-1}>
        {reforma.nombre}
      </h2>
      <p className="ref-titulo-oficial">{normaCorta(norma.titulo) ?? norma.titulo}</p>

      <h3 id={`${id}-cambia`}>Qué cambia</h3>
      <p className="ref-resumen">{norma.resumen}</p>
      <Collapsible titulo="Artículos y valores antes y después" tipo="normas">
        <ul className="ref-cambios">
          {reforma.cambios.map((c) => (
            <li key={c.parametro} className="ref-cambio">
              <h4>{c.rotulo}</h4>
              <p className="ref-cita-articulo">
                <span className="ref-etiqueta">Artículo o disposición:</span> {c.articulos}
              </p>
              <p>
                <span className="ref-etiqueta">Antes:</span>{' '}
                {c.antes ?? 'No consta en el texto de la cronología.'}
              </p>
              <p>
                <span className="ref-etiqueta">Después:</span> {c.despues}
              </p>
              <blockquote className="ref-cita">
                <p>{c.evidencia}</p>
              </blockquote>
            </li>
          ))}
        </ul>

        <h3 id={`${id}-parametros`}>Parámetros afectados: valor antes y valor después</h3>
        <p className="ref-aviso">
          El cambio de un parámetro no equivale a un efecto sobre la pensión de una persona: el
          importe depende de la carrera de cotización y de las demás reglas aplicables.
        </p>
        <ul className="ref-parametros">
          {reforma.cambios.map((c) => {
            const tablas = tablasPorParametro(c.parametro);
            return (
              <li key={c.parametro}>
                <h4>{c.rotulo}</h4>
                {tablas.length === 0 ? (
                  <p>No hay valores de este parámetro para esta norma.</p>
                ) : (
                  tablas.map((t) => (
                    <div key={t.clave}>
                      {t.tipo === 'calendario' ? (
                        <ul className="ref-antes-despues">
                          <li>
                            <span className="ref-etiqueta">Antes:</span>{' '}
                            {t.antes === '' ? 'no consta para el año anterior.' : t.antes}
                          </li>
                          <li>
                            <span className="ref-etiqueta">Después:</span> {t.despues}
                          </li>
                        </ul>
                      ) : (
                        <>
                          <ul className="ref-antes-despues">
                            <li>
                              <span className="ref-etiqueta">Antes:</span> el valor anterior no
                              consta.
                            </li>
                            <li>
                              <span className="ref-etiqueta">Después:</span> {t.despues}
                            </li>
                          </ul>
                          <TablaReforma tabla={t} norma={reforma.nombre} />
                        </>
                      )}
                    </div>
                  ))
                )}
              </li>
            );
          })}
        </ul>

        <h3 id={`${id}-calendario`}>Calendario de aplicación</h3>
        <ul className="ref-transiciones">
          {reforma.cambios.map((c) => (
            <li key={c.parametro}>
              <span className="ref-etiqueta">{c.rotulo}:</span> {c.transicion}
            </li>
          ))}
        </ul>
        {reforma.tablas.filter((t) => t.tipo === 'calendario').length === 0 ? (
          <p>No hay un calendario de esta norma con valores.</p>
        ) : (
          reforma.tablas
            .filter((t) => t.tipo === 'calendario')
            .map((t) => <TablaReforma key={t.clave} tabla={t} norma={reforma.nombre} />)
        )}

        <h3 id={`${id}-enlaces`}>Dónde se explica en esta web</h3>
        {reforma.enlaces.length === 0 ? (
          <p>Ninguna de las páginas de esta web explica todavía los parámetros de esta norma.</p>
        ) : (
          <ul className="ref-enlaces">
            {reforma.enlaces.map((d) => (
              <li key={d}>
                <Link to={RUTA_DESTINO[d]}>{ETIQUETA_DESTINO[d]}</Link>
              </li>
            ))}
          </ul>
        )}
      </Collapsible>

      <h3 id={`${id}-norma`}>La norma</h3>
      <dl className="ref-datos">
        <div>
          <dt>Rango</dt>
          <dd>{norma.rango}</dd>
        </div>
        <div>
          <dt>Aprobación</dt>
          <dd>
            <time dateTime={norma.fecha}>{reforma.aprobacion}</time>
          </dd>
        </div>
        <div>
          <dt>Publicación en el BOE</dt>
          <dd>
            <time dateTime={norma.fechaPublicacion}>{reforma.publicacion}</time>
          </dd>
        </div>
        <div>
          <dt>Entrada en vigor</dt>
          <dd>
            {reforma.entradaEnVigor === null ? (
              <>No consta en las fuentes consultadas</>
            ) : (
              <time dateTime={vigor.fecha ?? undefined}>{reforma.entradaEnVigor}</time>
            )}
            {reforma.entradaEnVigor === null && vigor.base === 'sin-texto' ? null : (
              <>
                {' '}
                <span className="ref-base">({BASE_VIGOR[vigor.base]})</span>
              </>
            )}
            <Collapsible titulo="De dónde sale la fecha" tipo="normas">
              <span className="ref-base">
                {vigor.cita === null ? null : (
                  <>
                    Cita: <span className="ref-literal">«{vigor.cita}»</span>.{' '}
                  </>
                )}
                {vigor.ubicacion}
              </span>
            </Collapsible>
          </dd>
        </div>
        <div>
          <dt>Texto completo de la norma consultado</dt>
          <dd>
            {norma.textoDescargado === undefined
              ? 'No; solo figuran las citas de los artículos'
              : 'Sí'}
          </dd>
        </div>
      </dl>

      <SourceLine datos={reforma.fuente} titulo={reforma.nombre} />
    </article>
  );
}
