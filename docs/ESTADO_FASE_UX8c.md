# Estado de la fase UX8c: escalera de pasos en «Cómo se calcula» (23-12-2026)

Rama `fase/ux8c-calcula`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX8c»). Propuesta H3 de
`docs/propuestas-interfaz/LEEME.md`.

## Hecho

- El esquema «Cómo se calcula, paso a paso» de las cuatro prestaciones es una escalera: cada escalón entra
  más que el anterior, enseña la cifra del primer ejemplo de la prestación y abre su explicación.
- Las cifras salen del motor (`escalera.ts`); cada paso de `esquemas.ts` declara cuáles enseña (`cifras`) y
  su color (`concepto`).
- Pruebas: `escalera.test.ts` y un caso nuevo en `e2e/como-se-calcula.spec.ts` (teclado, 44 px, escalonado).

## Pendiente

- Nada de esta fase.
