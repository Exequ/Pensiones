/**
 * Texto de un `<select>` sin elegir («mes», «hombre o mujer»): se ve dentro del cuadro, no aparece en la
 * lista y no se puede volver a él. Solo se pinta mientras el valor está vacío; va como primera opción.
 */
export function OpcionMarcador({ texto }: { texto: string }) {
  return (
    <option value="" disabled hidden>
      {texto}
    </option>
  );
}
