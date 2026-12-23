import { useCallback } from 'react';
import { InternalLink } from '../../components/InternalLink';
import { TabPanel } from '../../components/Tabs';
import type { ReformaVista } from './datos-reformas';
import { FichaReforma, ID_FICHA } from './FichaReforma';
import { buscaEnLoOculto, PREFIJO_NORMA } from './seleccion';

interface PanelNormaProps {
  readonly reforma: ReformaVista;
  readonly anterior: ReformaVista | undefined;
  readonly siguiente: ReformaVista | undefined;
  readonly activo: boolean;
  /** El lector elige otra norma (solo hace falta donde no hay paneles ocultos). */
  readonly elegir: (id: string) => void;
  /** La ficha se muestra porque contiene el destino de un enlace o de una búsqueda. */
  readonly mostrar: (id: string) => void;
}

function EnlaceVecina({
  reforma,
  rotulo,
  elegir,
}: {
  readonly reforma: ReformaVista;
  readonly rotulo: string;
  readonly elegir: (id: string) => void;
}) {
  return (
    <InternalLink
      destino={`${ID_FICHA(reforma.id)}-titulo`}
      // Con los paneles ocultos, el propio desplazamiento al encabezado elige la norma.
      {...(buscaEnLoOculto()
        ? {}
        : {
            onIr: () => {
              elegir(reforma.id);
            },
          })}
    >
      {rotulo}: {reforma.nombre}
    </InternalLink>
  );
}

/** Ficha de una norma, con el paso a la anterior y a la siguiente. */
export function PanelNorma({
  reforma,
  anterior,
  siguiente,
  activo,
  elegir,
  mostrar,
}: PanelNormaProps) {
  const alMostrar = useCallback(() => {
    mostrar(reforma.id);
  }, [mostrar, reforma.id]);
  return (
    <TabPanel prefijo={PREFIJO_NORMA} valor={reforma.id} activo={activo} onMostrar={alMostrar}>
      <FichaReforma reforma={reforma} />
      <div className="ref-vecinas">
        {anterior === undefined ? null : (
          <EnlaceVecina reforma={anterior} rotulo="Norma anterior" elegir={elegir} />
        )}
        {siguiente === undefined ? null : (
          <span className="ref-vecina-siguiente">
            <EnlaceVecina reforma={siguiente} rotulo="Norma siguiente" elegir={elegir} />
          </span>
        )}
      </div>
    </TabPanel>
  );
}
