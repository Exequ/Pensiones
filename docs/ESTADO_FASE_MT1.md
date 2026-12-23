# Estado de la fase MT1: tarjetas 8 y 11 de «Mitos y realidades» (23-12-2026)

Rama `fase/mt1-mitos`, un PR. Decisiones en `docs/DECISIONES.md` («Fase MT1»).

## Hecho

- Tarjeta 8: nueva afirmación, tres gráficos (`TarjetaMayores.tsx`, `datos-mayores.ts`) y, debajo, lo que ya decía (`CuerpoPobreza.tsx`).
- Tarjeta 11: serie desde 2011, acumulado y desviación de 2021 (`TarjetaIpc.tsx`).
- Datos: `scripts/etl/mt1_mitos.py` genera los cinco ficheros a partir de `data-raw/mt1/` y de las descargas de RT8. `scripts/mt1-mitos.test.ts` comprueba que se reproducen.
- Las tarjetas 8 y 13 siguen pendientes de revisión.

## Para actualizar

- Cada año: descargar de nuevo los ficheros de `data-raw/mt1/LEEME.txt`. Los microdatos de la ECV se resumen con el modo `extraer` del ETL.

## Pendiente

- Revisar si el motor debe contar la desviación de 2021 al encadenar revalorizaciones pasadas (`docs/PENDIENTE_DATOS.md`, «Fase MT1»).
