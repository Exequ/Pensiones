# Estado de la fase RM2b: perímetro del déficit y de la ratio necesaria en «Mitos» (11-dic-2026)

## Hecho

- **Tarjeta 5 (déficit)**: cifra principal = brecha contributiva de 2025 (cálculo de la web, perímetro de
  EsadeEcPol, con Clases Pasivas), en millones de euros al año y en % del PIB, con la cifra de EsadeEcPol
  al lado y atribuida; línea visible de las transferencias del Estado frente al gasto no contributivo y a
  la brecha de la Seguridad Social; tablas de la brecha y del reparto. En «Definiciones y límites»: qué
  entra y qué no, la diferencia con EsadeEcPol, los tres saldos oficiales y la variante de perímetro
  estrecho (la cifra de RM2) con su tabla por año.
- **Tarjeta 3 (cotizantes)**: ratio necesaria con cotizaciones sin MEI ni cese de actividad y pensiones
  sin complemento a mínimos; las de RM2 como variantes en «Cómo se calcula». Sigue pendiente de revisión
  actuarial.
- **Tarjeta 1 (hucha)**: la pregunta del usuario, literal, en un recuadro que abre la palabra «cotización»
  (negrita y subrayada). Ninguna prueba la marca; no hay excepción.
- **Datos**: IGAE (Clases Pasivas, diciembre de 2025, provisional) y EsadeEcPol (nota metodológica).
- **Cálculos**: `brechaContributiva` y `transferenciasFrenteABrecha` en `src/engine/financiacion-calculos.ts`,
  con pruebas; contraste con los ficheros de datos en `rm2.test.tsx`; Playwright de «Mitos» (recuadro,
  déficit, cotizantes, axe a 1360 y 390 px).
- **Afirmaciones**: `docs/afirmaciones-web/32-mitos-rm2b.json` (tres nuevas) y dos reescritas en
  `31-mitos-rm2.json`.

## Pendiente

- Serie de la brecha antes de 2025 (ficheros de la IGAE de 2017 a 2024) y cifra definitiva de Clases
  Pasivas de 2025 (`docs/PENDIENTE_DATOS.md`).
- Revisión actuarial de `web-mitos-rm2-cotizantes-necesaria`.
