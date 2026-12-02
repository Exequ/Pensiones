import { lazy, Suspense, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTituloPagina } from '../../app/useTituloPagina';
import { Kicker } from '../../components/Kicker';
import { Lead } from '../../components/Lead';
import { MarginNote } from '../../components/MarginNote';
import { ContenidoPagina } from '../historico/ContenidoPagina';
import '../historico/Historico.css';
import { antetituloSeccion, buscarSeccion } from '../secciones';
import './EscalaGasto.css';
import { Pestanas } from './Pestanas';
import {
  escribirEstado,
  leerEstado,
  PESTANAS,
  type EstadoEscala,
  type Pestana,
} from './estado-url';

const seccion = buscarSeccion('escala-del-gasto');

/** Los cuerpos de las pestañas (con sus datos) se descargan al elegirlas. */
const CuerpoTiempo = lazy(() => import('./CuerpoTiempo'));
const CuerpoRecaudacion = lazy(() => import('./CuerpoRecaudacion'));

const ETIQUETA_PESTANA: Readonly<Record<Pestana, string>> = {
  tiempo: 'Gasto anual en tiempo de pensiones',
  recaudacion: 'Saldo sobre los ingresos por un impuesto',
};

/** Módulo «escala-del-gasto»: conversor de gasto anual en tiempo de gasto en pensiones y saldo sobre ingresos por impuestos. */
export default function EscalaDelGasto() {
  useTituloPagina(seccion.titulo);
  const [parametros, setParametros] = useSearchParams();

  const estado: EstadoEscala = useMemo(() => leerEstado(parametros), [parametros]);

  const cambiar = useCallback(
    (cambio: Partial<EstadoEscala>) => {
      setParametros(escribirEstado({ ...estado, ...cambio }), { replace: true });
    },
    [estado, setParametros],
  );

  return (
    <article className="contenedor pagina">
      <div className="articulo">
        <header className="pagina-cabecera">
          <Kicker>{antetituloSeccion('escala-del-gasto')}</Kicker>
          <h1>{seccion.titulo}</h1>
          <Lead>{seccion.resumen}</Lead>
        </header>
        <MarginNote>
          <p>
            Cada resultado lleva su fuente y sus definiciones. La dirección de la página recuerda la
            pestaña, el año y la división, para poder compartir lo que se está viendo.
          </p>
        </MarginNote>
        <p className="hist-aviso">
          Esta página convierte cifras publicadas a otra escala. No compara la finalidad de los
          gastos ni valora las cifras.
        </p>

        <Pestanas<Pestana>
          etiqueta="Qué se quiere ver"
          prefijo="escala"
          opciones={PESTANAS.map((valor) => ({ valor, etiqueta: ETIQUETA_PESTANA[valor] }))}
          valor={estado.pestana}
          onCambio={(pestana) => {
            cambiar({ pestana });
          }}
        />
        <div
          role="tabpanel"
          id={`escala-panel-${estado.pestana}`}
          aria-labelledby={`escala-pestana-${estado.pestana}`}
          className="escala-panel"
        >
          <Suspense fallback={<p className="escala-cargando">Cargando los datos…</p>}>
            {estado.pestana === 'tiempo' ? (
              <CuerpoTiempo
                anio={estado.anio}
                concepto={estado.concepto}
                onAnio={(anio) => {
                  cambiar({ anio });
                }}
                onConcepto={(concepto) => {
                  cambiar({ concepto });
                }}
              />
            ) : (
              <CuerpoRecaudacion
                anio={estado.anio}
                onAnio={(anio) => {
                  cambiar({ anio });
                }}
              />
            )}
          </Suspense>
        </div>
        <ContenidoPagina contenidos={seccion.previsto} />
      </div>
    </article>
  );
}
