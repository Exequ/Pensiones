import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTituloPagina } from '../../app/useTituloPagina';
import { Kicker } from '../../components/Kicker';
import { Lead } from '../../components/Lead';
import { OnThisPage } from '../../components/OnThisPage';
import { useAnclaPendiente } from '../../components/useAnclaPendiente';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion } from '../navegacion';
import { buscarSeccion } from '../secciones';
import { INDICE } from './apartados';
import { Calculo } from './Calculo';
import './CobradoCotizado.css';
import { datosCobrado } from './datos-cobrado';
import { Devesa } from './Devesa';
import { Ejemplos } from './Ejemplos';
import { escribirEstado, leerEstado, type EstadoCobrado } from './estado-url';
import { Joven } from './Joven';
import { Lectura } from './Lectura';
import { NoCotizado } from './NoCotizado';

const SLUG = 'cobrado-frente-a-cotizado';
const seccion = buscarSeccion(SLUG);

/**
 * Módulo «cobrado-frente-a-cotizado» (fase R13): lo cotizado y la pensión que se espera cobrar de
 * tres personas tipo, con las salidas del modelo M7. Primero dos ejemplos; después, los selectores
 * (estado en la dirección), el dinero no cotizado frente a la pensión no contributiva (fase RN), la generación que empieza a cotizar hoy (fase M7b) y el cálculo publicado de
 * Devesa et al. (2025).
 */
export default function CobradoFrenteACotizado() {
  useTituloPagina(seccion.titulo);
  useAnclaPendiente();
  const d = datosCobrado();
  const [parametros, setParametros] = useSearchParams();
  const estado = useMemo(() => leerEstado(parametros), [parametros]);
  const cambiar = useCallback(
    (cambio: Partial<EstadoCobrado>) => {
      setParametros(escribirEstado({ ...estado, ...cambio }), { replace: true });
    },
    [estado, setParametros],
  );

  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>{antetituloSeccion(SLUG)}</Kicker>
          <h1>{seccion.titulo}</h1>
          <Lead>{seccion.resumen}</Lead>
        </header>
        <OnThisPage entradas={INDICE} />
        <Ejemplos d={d} />
        <Calculo d={d} estado={estado} cambiar={cambiar} />
        <NoCotizado d={d} />
        <Joven d={d} />
        <Devesa d={d} />
        <Lectura d={d} />
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
