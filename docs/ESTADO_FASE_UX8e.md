# Estado de la fase UX8e: «Otros sistemas» en pestañas (23-12-2026)

Rama `fase/ux8e-otros`, un PR. Propuesta B2 de `docs/propuestas-interfaz/LEEME.md`, con la guía de
`docs/ESTADO_FASE_UX7.md`. Decisiones en `docs/DECISIONES.md` («Fase UX8e»).

## Hecho

- Cuatro pestañas por tema: `apartados.ts` (`PESTANAS`, `INDICE_DE`, `OTRAS_DE`) y `Pagina.tsx`.
- El selector de países es común y va antes de las pestañas.
- Mismos `id`: el enlace antiguo `#/otros-sistemas` abre la primera pestaña y el índice abre la que toque.
- Pruebas: `e2e/otros-sistemas-ux8e.spec.ts` (nueva) y las de la página, adaptadas.

## Pendiente

Nada de este encargo. H5 (mantener un país en todos los gráficos) no entraba.
