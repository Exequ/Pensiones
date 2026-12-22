/** Utilidades de los tests de la página «Calcula tu pensión» (no se incluyen en la compilación de la web). */
import { fireEvent, render, screen } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import TuPension from './Pagina';
import { TEXTOS } from './textos';
import { TEXTOS_FRASE } from './textos-frase';

/** Abre la página en la vista de formulario, con todos los campos (la vista inicial es la frase). */
export function abrirFormulario(): void {
  render(<TuPension />);
  // La viudedad y la orfandad se abren ya en el formulario.
  const boton = screen.queryByRole('button', { name: TEXTOS_FRASE.verFormulario });
  if (boton) fireEvent.click(boton);
}

/** Pulsa el botón de compartir y devuelve el enlace que ha copiado (`usuario` simula el portapapeles). */
export async function copiarEnlace(usuario: ReturnType<typeof userEvent.setup>): Promise<string> {
  await usuario.click(screen.getByRole('button', { name: TEXTOS.enlaceCopiar }));
  await screen.findByText(TEXTOS.enlaceCopiado);
  return navigator.clipboard.readText();
}
