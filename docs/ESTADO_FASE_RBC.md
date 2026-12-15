# Estado de la fase RBC: brecha contributiva comparada con otros países (15-dic-2026)

## Hecho

- **Apartado nuevo en «Otros sistemas»** («¿Cuánto del gasto en pensiones contributivas pagan las
  cotizaciones en otros países?», ancla `#cotizaciones-y-gasto`, carga diferida): conclusión de España
  primero, gráfico de barras de la parte del gasto contributivo pagada con cotizaciones, tabla por país
  (cotizaciones, gasto, parte pagada, diferencia en % del PIB), una línea por país con su mecanismo de
  ajuste, gasto en pensiones de 2022 y 2050 del Ageing Report 2024 y, en «Más detalle», qué entra en cada
  país, otras delimitaciones, lo que publica cada fuente («Según…») y el saldo del Ageing Report.
- **Resultado** (cálculo de la web): España 75,0 % y 3,40 % del PIB (2025); Italia 94,0 % y 0,75 %
  (2024); Portugal 94,5 % y 0,65 %; Alemania 76,4 % y 2,19 %; Suecia 95,6 % y 0,26 % (2025).
- **Datos**: `data/internacional/brecha-contributiva-paises.json` (73 datos con cita, página y SHA-256),
  script `scripts/etl/rbc_brecha_comparada.py`; descargas en `data-raw/rbc/` (LEEME con URL, fecha y
  SHA-256; el PDF de Itinerari, 16 MB, no se versiona y el script lo descarga).
- **Cálculos**: `src/engine/brecha-comparada.ts`, con pruebas; `rbc.test.tsx` comprueba que España coincide
  con la brecha de «Mitos y realidades», que cada cifra está en su cita y la aritmética de las partidas.
- **Playwright**: `e2e/otros-sistemas-rbc.spec.ts` (contenido, «Fuentes» con la cita, axe) a 1360 y 390 px.
  Capturas revisadas a 1360 y 390 px.
- **Afirmaciones**: `docs/afirmaciones-web/33-otros-sistemas-rbc.json` (cuatro). Organismos nuevos en la
  página «Fuentes».

## Pendiente

- Italia de 2025 cuando Itinerari publique el XIV Rapporto; importe de la pensión de garantía sueca;
  separación de la aportación del Estado empleador en las cuotas de la CGA (`docs/PENDIENTE_DATOS.md`).
