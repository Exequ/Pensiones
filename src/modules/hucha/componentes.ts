import type { ColorSerie } from '../../components/coloresConcepto';
import type { ComponentePosicion } from '../../engine/transferencias';
import type { ComponenteGrafico } from './GraficoPosicion';

/** Rótulo y color (el de su concepto) de cada componente. */
export const COMPONENTE: Readonly<
  Record<ComponentePosicion, { etiqueta: string; color: ColorSerie }>
> = {
  fondo: { etiqueta: 'Fondo de Reserva', color: 'fondo-reserva' },
  deuda: { etiqueta: 'Deuda con el Estado', color: 'deuda' },
  transferencias: { etiqueta: 'Transferencias acumuladas', color: 'estado' },
};

/** Componente de gráfico de cada partida; las transferencias dependen del año de inicio elegido. */
export function componenteGrafico(
  clave: ComponentePosicion,
  anioInicio: number,
): ComponenteGrafico {
  const { etiqueta, color } = COMPONENTE[clave];
  return {
    clave,
    etiqueta,
    color,
    columnaTabla:
      clave === 'transferencias'
        ? `${etiqueta} desde ${anioInicio} (millones de euros)`
        : `${etiqueta} (millones de euros)`,
  };
}
