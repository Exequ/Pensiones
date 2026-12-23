# Estado de la fase UX9e: la «hucha» dibujada (23-12-2026)

Rama `fase/ux9e-hucha`, un PR. Propuesta H10. Decisiones en `docs/DECISIONES.md` («Fase UX9e»).

## Hecho

- `src/modules/hucha/DibujoHucha.tsx`: hucha con el nivel del año elegido respecto al máximo, cifra en euros
  corrientes al lado, deslizador de año, tabla plegada y fuente.
- Sin animación con movimiento reducido.

## Pruebas

`fondo-reserva.test.ts`, `dibujo-hucha.test.tsx` y `e2e/hucha.spec.ts` (teclado, altura de lo lleno, movimiento
reducido, sin desbordes a 360 px).
