/** `id` del mensaje de error de un grupo de opciones (solo cuando hay error). */
export function idErrorGrupo(campo: string, error: string | undefined): string | undefined {
  return error ? `tp-error-${campo}` : undefined;
}
