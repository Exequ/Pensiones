# Estado de la fase RCG2: animación del contador de gasto

Rama `fase/rcg2-animacion-contador`. Un PR.

- Intervalo de 5 s (10 s con movimiento reducido): `src/app/contador-gasto/useAhora.ts`.
- Animación tipo cuentakilómetros, propia (`Rodillo.tsx`, `Element.animate`); decisión en `docs/DECISIONES.md`. Sin dependencias nuevas.
- Movimiento reducido: sin animaciones, cambio directo cada 10 s. Pestaña oculta: parada; al volver, salto directo al valor del reloj.
- Desplegable «Definiciones y límites»: filas solapadas de I+D con importes de `data/`.
- Pruebas: unidad en `contador-gasto.test.tsx`; Playwright en `e2e/contador-rcg.spec.ts` (reloj falso, axe y desbordes a 1360, 768, 390 y 360 px, sin animaciones con movimiento reducido).
