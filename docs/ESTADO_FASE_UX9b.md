# Estado de la fase UX9b: calendario en «Escala del gasto» (23-12-2026)

Rama `fase/ux9b-escala`, un PR. Propuesta H6. Decisiones en `docs/DECISIONES.md` («Fase UX9b»).

## Hecho

- `src/modules/escala-del-gasto/calendario.ts`: reparto del tiempo en cuadros, un cuadro por día.
- `CalendarioGasto.tsx`: un calendario por división, con leyenda y sin depender del color.
- La tabla conserva el rótulo original en inglés (`lang="en"`).

## Pruebas

`calendario.test.ts`, `escala.test.tsx` y `e2e/escala-rc.spec.ts` (un cuadro por día, relleno distinto del
vacío, sin desbordes a 360 px).
