/** `id` del mensaje de error de un grupo de opciones (solo cuando hay error). */
export function idErrorGrupo(campo: string, error: string | undefined): string | undefined {
  return error ? `tp-error-${campo}` : undefined;
}

/** `id` del mensaje de un campo en el resumen de errores: los controles de la frase lo toman como descripción. */
export const idErrorCampo = (campo: string): string => `tp-resumen-error-${campo}`;
