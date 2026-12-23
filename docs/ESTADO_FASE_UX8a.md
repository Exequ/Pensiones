# Estado de la fase UX8a: «Mitos y realidades» (23-12-2026)

Rama `fase/ux8a-mitos`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX8a»). Es la propuesta H1 de
`docs/propuestas-interfaz/LEEME.md`, con la guía de `docs/ESTADO_FASE_UX7.md`.

## Hecho

1. **Las catorce afirmaciones a la vista**, cada una con su respuesta corta. Al pulsar en la fila se abre la
   explicación completa: el resto de la conclusión, gráficos, tablas, «Definiciones y límites» y enlaces.
2. **Respuesta corta**: las primeras frases de la conclusión, sin cambios.
3. **Enlaces**: los del índice, la portada y las demás afirmaciones abren la suya.
4. **«Más detalle»** pasa a decir qué hay debajo.

## Dónde tocar

- `Afirmacion.tsx`: `respuesta` (a la vista), `resumen` (lo que sigue), `detalle` con su `tituloDetalle`, y
  `Clave` para las palabras que contestan.
- `Mitos.css`: la lista, la fila y el panel. Oculta la línea del índice solo en esta página.

## Pruebas

`mitos.test.tsx`, `rm2.test.tsx` y `e2e/mitos.spec.ts` (teclado, fila pulsable, enlaces, «Abrir todos», ancho
de los gráficos y axe de cada tarjeta abierta).

## Pendiente

Nada de esta página. H2, H3 y H9 van en sus hilos.
