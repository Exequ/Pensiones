import { DataTypeTags } from '../../components/DataTypeTags';
import { DentroDePlegable } from '../../components/plegable';
import { SourceLine } from '../../components/SourceLine';
import { TextoDividido } from '../../components/TextoDividido';
import { formatearNumero } from '../../engine/formato';
import { datosDeUbicacion } from './datos-como';
import type { EjemploCalculado } from './ejemplos';
import { cifrasDeEscalon } from './escalera';
import type { Esquema } from './esquemas';
import { norma } from './normas';

/**
 * Esquema de cálculo en escalera: un escalón por paso, en orden, con la cifra que el motor obtiene en
 * el ejemplo de la prestación. Cada escalón es un `<details>` que abre la explicación del paso. Las
 * normas que sostienen cada paso no se ven en el cuerpo: están en el desplegable «Fuentes» de la
 * sección, con la descripción del paso como rótulo.
 */
export function EsquemaPasos({
  esquema,
  ejemplo,
}: {
  readonly esquema: Esquema;
  readonly ejemplo: EjemploCalculado | undefined;
}) {
  const datos = esquema.pasos.flatMap((p) =>
    datosDeUbicacion(p.titulo, p.normas.map((id) => norma(id).etiqueta).join('; ')),
  );
  return (
    <>
      {ejemplo === undefined ? null : (
        <div className="como-escalera-cabecera">
          <p>Cifras del ejemplo «{ejemplo.titulo}», con supuestos ilustrativos.</p>
          <DataTypeTags tipos={['calculo']} />
        </div>
      )}
      <ol className="como-pasos">
        {esquema.pasos.map((p, i) => {
          const cifras = ejemplo === undefined ? [] : cifrasDeEscalon(p, ejemplo);
          return (
            <li key={p.id} className={`como-paso como-paso--${p.concepto}`}>
              <details className="como-escalon" data-plegable="">
                <summary>
                  <h4>
                    {formatearNumero(i + 1)}. {p.titulo}
                  </h4>
                  {cifras.length === 0 ? null : (
                    <span className="como-escalon-cifras">
                      <span className="visualmente-oculto">. </span>
                      {cifras.map((c) => (
                        <span key={c.id} className="como-escalon-cifra">
                          <span className="como-escalon-rotulo">
                            {c.rotulo}
                            <span className="visualmente-oculto">: </span>
                          </span>
                          <span className="como-escalon-valor">{c.valor}</span>
                          <span className="visualmente-oculto">. </span>
                        </span>
                      ))}
                    </span>
                  )}
                </summary>
                <div className="como-escalon-texto">
                  <DentroDePlegable.Provider value>
                    <TextoDividido texto={p.texto} />
                  </DentroDePlegable.Provider>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
      <SourceLine datos={datos} titulo={`Normas de cada paso: ${esquema.titulo}`} />
    </>
  );
}
