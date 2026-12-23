# Estado de la fase UX9d: «Metodología» en dos niveles (23-12-2026)

Rama `fase/ux9d-metodologia`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX9d»).

## Hecho

1. Pestañas «Lo básico» y «Para especialistas», cada una con su índice.
2. Enlaces a ficheros, carpetas de datos y versiones de modelos con nombre legible.
3. Las afirmaciones con revisión pendiente, en fichas con título.

## Pruebas

`src/modules/metodologia/pagina.test.tsx` y `e2e/metodologia.spec.ts` cubren las dos pestañas, las fichas y
los nombres.

## Para quien venga detrás

Una afirmación pendiente nueva necesita su título y su lugar en `src/modules/metodologia/nombres.ts`; un
fichero nuevo en «Dónde consta», su nombre.
