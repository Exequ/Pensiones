# Estado de la fase UX6: calculadora (22-12-2026)

Rama `fase/ux6-calculadora`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX6»). Fase 4 del plan de
`docs/propuestas-interfaz/LEEME.md`: G1 a G6, G8 y J5, en «Calcula tu pensión».

## Hecho

1. **Frase (G2)** como vista inicial en jubilación e incapacidad, con «Ver como formulario» y vuelta.
   Viudedad y orfandad abren el formulario.
2. **Apartados plegados (G3)**: meses sin cotizar, tramos, trabajo, opciones y qué es cada dato.
3. **Ejemplos (G4)**: las carreras de tres casos de oro de `/data/ejemplos/como-se-calcula.json`,
   calculadas con las opciones del simulador.
4. **Resultado a la vista (G1, J5)**: al lado en ordenador, barra inferior en móvil, y cálculo automático.
5. **Requisitos en barras (G5)** y **línea de vida (G6)**.
6. **«Copiar enlace con mis datos» (G8)**, con aviso al copiar.

## Pruebas

- Mismas cifras: `enlaces-antiguos.test.ts` (25 enlaces con los valores de antes de la fase) y los casos
  de oro del motor, sin cambios en `src/engine` ni en `/data`.
- `Frase.test.tsx`, `frase-datos.test.ts` y `e2e/calculadora-ux6.spec.ts` (teclado, foco, nombres
  accesibles, axe, barra móvil y anchos de 360 a 1440 px).

## Pendiente

A 320 px de ancho la página desborda 9 px, igual que antes de la fase. Siguen las fases 5 y 6 del plan.
