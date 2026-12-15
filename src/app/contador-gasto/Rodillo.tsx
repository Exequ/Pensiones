import { memo, useLayoutEffect, useRef } from 'react';

/** Duración (ms) del giro de un dígito y curva suave al final. */
export const DURACION_RODILLO_MS = 800;
const CURVA = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** Cada tira lleva dos veces 0-9 para poder girar siempre hacia arriba, también de 9 a 0. */
const TIRA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function desplazamiento(posicion: number): string {
  return `translateY(${String(-posicion)}lh)`;
}

/**
 * Un dígito: tira vertical 0-9 en una ventana que oculta lo que sobra. La posición final la fija la
 * clase `rodillo-d0` … `rodillo-d9`; al cambiar, la API de animaciones web (sin transiciones ni
 * fotogramas en CSS) lleva la tira desde el dígito anterior hasta el nuevo, siempre hacia arriba.
 * Si `animar` es falso (movimiento reducido, pestaña recién vuelta, primer pintado) cambia directo.
 */
const Digito = memo(function Digito({
  valor,
  animar,
}: {
  readonly valor: number;
  readonly animar: boolean;
}) {
  const ventana = useRef<HTMLSpanElement>(null);
  const tira = useRef<HTMLSpanElement>(null);
  const anterior = useRef(valor);

  useLayoutEffect(() => {
    const antes = anterior.current;
    anterior.current = valor;
    const elemento = tira.current;
    if (elemento === null || typeof elemento.animate !== 'function') return;
    // Un salto sin animar (pestaña recién vuelta, movimiento reducido) corta cualquier giro en curso.
    if (!animar) {
      for (const a of elemento.getAnimations()) a.cancel();
      return;
    }
    if (antes === valor) return;
    const hasta = valor > antes ? valor : valor + 10;
    elemento.animate([{ transform: desplazamiento(antes) }, { transform: desplazamiento(hasta) }], {
      duration: DURACION_RODILLO_MS,
      easing: CURVA,
    });
  }, [valor, animar]);

  // Un dígito que aparece después del primer pintado (el número gana una cifra; solo se monta así con `animar`) entra abriendo su
  // anchura desde cero, para que el resto se desplace poco a poco y no de golpe.
  const entra = useRef(animar);
  useLayoutEffect(() => {
    const v = ventana.current;
    if (!entra.current || v === null || typeof v.animate !== 'function') return;
    const ancho = v.getBoundingClientRect().width;
    v.animate(
      [
        { width: '0px', opacity: 0 },
        { width: `${String(ancho)}px`, opacity: 1 },
      ],
      { duration: DURACION_RODILLO_MS, easing: CURVA },
    );
  }, []);

  return (
    <span ref={ventana} className="rodillo-ventana">
      <span ref={tira} className={`rodillo-tira rodillo-d${String(valor)}`}>
        {TIRA.map((d, i) => (
          <span key={i} className="rodillo-cifra">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
});

/**
 * Cifra tipo cuentakilómetros. Los dígitos que cambian ruedan; los que no, se quedan quietos; los
 * separadores de miles y el símbolo € son texto fijo. Los dígitos se identifican contando desde la
 * derecha, así que al ganar una cifra a la izquierda las demás no se vuelven a crear.
 * La cifra completa va en `data-valor`; el contenedor lo marca `aria-hidden` quien lo usa.
 */
export function Rodillo({
  texto,
  animar,
  ...resto
}: {
  readonly texto: string;
  readonly animar: boolean;
  readonly className?: string;
  readonly 'data-contador'?: string;
  readonly 'aria-hidden'?: boolean | 'true' | 'false';
}) {
  const caracteres = texto.split('');
  const ultimo = caracteres.length - 1;
  return (
    <p {...resto} data-valor={texto}>
      {caracteres.map((c, i) => {
        const desdeLaDerecha = ultimo - i;
        if (!/\d/.test(c)) {
          return (
            <span key={`s${String(desdeLaDerecha)}`} className="rodillo-fijo">
              {c}
            </span>
          );
        }
        return <Digito key={`d${String(desdeLaDerecha)}`} valor={Number(c)} animar={animar} />;
      })}
    </p>
  );
}
