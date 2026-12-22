import type { RespuestaCalculo } from './calcular';
import { TEXTOS } from './textos';
import { TEXTOS_FRASE } from './textos-frase';

interface ResultadoALaVistaProps {
  respuesta: RespuestaCalculo | undefined;
  /** El resultado es de los datos anteriores: los de ahora aún no se pueden calcular. */
  anterior: boolean;
  onVerCompleto: () => void;
}

/**
 * El resultado, siempre a la vista (fase UX6, propuestas G1 y J5): al lado de los datos en pantallas anchas y
 * pegado abajo en el móvil mientras se tocan los datos. Es un resumen: el detalle sigue debajo.
 */
export function ResultadoALaVista({ respuesta, anterior, onVerCompleto }: ResultadoALaVistaProps) {
  const hay = respuesta !== undefined && respuesta.tipo !== 'errores-formulario';
  if (!hay) {
    return (
      <aside className="tp-vista" aria-label={TEXTOS_FRASE.resumen}>
        <p className="tp-vista-titulo">{TEXTOS.resultadoTitulo}</p>
        <p>{TEXTOS_FRASE.resultadoPendiente}</p>
      </aside>
    );
  }
  const modelo = respuesta.tipo === 'resultado' ? respuesta.modelo : undefined;
  const cifra = modelo?.cumpleRequisitos ? modelo.cifras[0] : undefined;
  return (
    <aside className="tp-vista" data-con-resultado="" aria-label={TEXTOS_FRASE.resumen}>
      <p className="tp-vista-titulo">{TEXTOS.resultadoTitulo}</p>
      {cifra ? (
        <p className="tp-vista-cifra">
          <strong>{cifra.valor}</strong>
          <span>{cifra.etiqueta}</span>
        </p>
      ) : (
        <p className="tp-vista-estado">
          {modelo ? modelo.textoEstado : TEXTOS_FRASE.resultadoError}
        </p>
      )}
      {anterior ? <p className="tp-vista-anterior">{TEXTOS_FRASE.resultadoAnterior}</p> : null}
      <p className="tp-vista-nota">{TEXTOS_FRASE.estimacion}</p>
      <button type="button" className="tp-vista-boton" onClick={onVerCompleto}>
        {TEXTOS_FRASE.verCompleto}
      </button>
    </aside>
  );
}
