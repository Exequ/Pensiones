import { Link } from 'react-router-dom';
import { Collapsible } from '../../components/Collapsible';
import { ANCLA_FINANCIERO, RUTA_PROYECCIONES } from './ids-financiero';
import { APARTADOS, apartadoEnlaceFinanciero } from './apartados';
import { TextoDividido } from '../../components/TextoDividido';

type Origen = 'hucha' | 'financiacion';

/**
 * Enlace neutral desde «Hucha» y «Financiación y déficit» a la pestaña «Gasto y saldos» de la página
 * «Proyecciones» (Fase 5-B2). Explica que un mismo concepto se muestra con distintas definiciones; la
 * ancla viaja en el estado de la navegación porque el enrutador usa el fragmento de la dirección.
 */
export function EnlaceFinanciero({ origen }: { origen: Origen }) {
  const apartado = apartadoEnlaceFinanciero(origen);
  return (
    <section className="seccion prosa" aria-labelledby={apartado.destino}>
      <h2 id={apartado.destino} tabIndex={-1}>
        {apartado.titulo}
      </h2>
      {origen === 'hucha' ? (
        <>
          <p>
            La página{' '}
            <Link to={RUTA_PROYECCIONES} state={{ ancla: ANCLA_FINANCIERO }}>
              «Proyecciones»
            </Link>{' '}
            muestra, en la pestaña «{APARTADOS.financiero.titulo}», el Fondo de Reserva tal como lo
            calcula un modelo propio con la legislación actual congelada.
          </p>
          <Collapsible titulo="Qué compara el modelo con esta página" tipo="metodo">
            <TextoDividido>
              El modelo muestra el valor a fin de año, las dotaciones, las disposiciones, el límite
              legal de disposición y la financiación adicional. El histórico de esta página es el
              registrado por la fuente, con el Fondo a precio de adquisición; el modelo parte de ese
              valor y lo hace crecer con una rentabilidad nominal constante, por lo que las dos
              partes no usan exactamente la misma valoración.
            </TextoDividido>
          </Collapsible>
        </>
      ) : (
        <>
          <p>
            La página{' '}
            <Link to={RUTA_PROYECCIONES} state={{ ancla: ANCLA_FINANCIERO }}>
              «Proyecciones»
            </Link>
            , en su pestaña «{APARTADOS.financiero.titulo}», muestra el saldo contributivo y otras
            medidas de un modelo propio y el gasto en pensiones sobre el PIB: no son idénticas a las
            de esta página.
          </p>
          <Collapsible titulo="Qué saldos usa el modelo" tipo="metodo">
            <TextoDividido>
              Los saldos de esta página se calculan con las definiciones de sus fuentes (saldo
              presupuestario no financiero y necesidad de financiación en términos del sistema
              europeo de cuentas). Las del modelo son saldo contributivo, saldo sin transferencias,
              saldo no financiero y cotizaciones menos pensiones, y usan un PIB aproximado, distinto
              del del INE, en la parte proyectada.
            </TextoDividido>
          </Collapsible>
        </>
      )}
    </section>
  );
}
