# Estado de la fase UX9a: «Tipos de pensión», fichas que se comparan (23-12-2026)

Rama `fase/ux9a-tipos`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX9a»). Propuesta H4 de
`docs/propuestas-interfaz/LEEME.md`.

## Hecho

- `src/modules/tipos-de-pension/ResumenPrestaciones.tsx`: una ficha por prestación, con un cuadrado de área
  proporcional al número de pensiones (`escala.ts`), el número, la pensión media y enlace a la ficha detallada.
- La tabla de antes queda plegada en «La comparación en una tabla», con las mismas columnas.
- Pruebas: `escala.test.ts`, dos casos en `tipos.test.tsx` y uno en `e2e/sistemas-tipos.spec.ts`.
- Par de color añadido a `scripts/lib/paleta.ts`.

## Pendiente

Nada.
