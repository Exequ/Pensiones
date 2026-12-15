# Estado de la fase RM: mensaje central en la portada (15-dic-2026)

## Hecho

- **Bloque «Lo esencial» en la portada** (`src/app/mensaje-central/`), tras la entradilla y antes del
  índice, visible sin desplegar: titular «Tu pensión futura no está garantizada por lo que cotizas», dos
  frases (reparto; qué garantiza la norma), cuatro cifras desde `data/` con enlace y línea de fuente
  (cobertura de la brecha contributiva de 2025; normas con rango de ley que han cambiado la fórmula o la
  revalorización desde 2011; rango de M7 de lo cobrado por euro cotizado; saldo de cotizaciones menos
  pensiones de M4 en % del PIB, hoy y en el último año), conclusión de la web con su criterio y
  desplegable «Por qué lo decimos» (arts. 41, 50 y 53.3 CE, STC 134/1987 FJ 4 y 6, definición de
  reparto, hipótesis de M4).
- **Citas**: Constitución comprobada en el BOE (`data-raw/rm/`); STC 134/1987 leída entera en el
  buscador del Tribunal Constitucional y en el BOE (`data-raw/tc/`). Datos literales en
  `data/normativa/constitucion-pensiones.json`.
- **Recuento de reformas** en `src/engine/mensaje-central.ts` (con pruebas) y marca
  `aplicaReglaVigente` en la cronología (RDL 3/2026), comprobada por el ETL contra el BOE.
- **Tarjeta 5 de «Mitos»**: línea visible y tabla con la cobertura del resto de la brecha de la Seguridad
  Social tras las transferencias (préstamo del Estado, resto de ingresos neto, tesorería, gastos de
  gestión, Fondo de Reserva), cuadrada con la ejecución de 2025 (`coberturaRestoBrecha`).
- **Pruebas**: unidad (`mensaje-central.test.ts`, `mensaje-central.test.tsx`, `financiacion-calculos`,
  `rm2.test.tsx`), voz por rutas sin excepciones nuevas, y Playwright `e2e/portada-rm.spec.ts` (portada y
  tarjeta 5, axe y desborde a 1360, 768, 390 y 360 px).
- **Afirmaciones**: `docs/afirmaciones-web/33-portada-rm.json` (siete nuevas); `docs/claims-web.json`,
  `docs/claims.json` y `docs/FUENTES.md` regenerados.

## Pendiente

- Remanente de tesorería de la Seguridad Social de 2025 publicado (Cuenta General), para contrastar la
  parte que la tarjeta 5 atribuye a la tesorería (`docs/PENDIENTE_DATOS.md`).
