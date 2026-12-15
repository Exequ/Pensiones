# Estado de la fase RM3: cuarta cifra del bloque de portada (15-dic-2026)

## Hecho

- **Cuarta cifra de «Lo esencial»** (`src/app/mensaje-central/`): muestra solo el aumento de la diferencia
  entre cotizaciones y pensiones de la Seguridad Social, en puntos del PIB, entre el año observado y el último
  año de la proyección de M4 (escenario base). Se calcula en `aumentoDeLaDiferencia`
  (`src/engine/mensaje-central.ts`, con pruebas) desde `data/proyecciones/m4-escenarios.json`. Valor: 5,20
  puntos del PIB (de −0,338 % a −5,534 %). Texto: «puntos del PIB más en 2050 que en 2025: lo que la
  proyección de la web, con la ley actual, añade a la diferencia entre cotizaciones y pensiones de la
  Seguridad Social (cálculo de la web, modelo M4).»
- **Conclusión**: «Según la proyección de la web, la diferencia entre cotizaciones y pensiones de la
  Seguridad Social aumenta 5,20 puntos del PIB hasta 2050.» (con «la diferencia entre…» en lugar de «esa
  diferencia»: ver `docs/DECISIONES.md`).
- **Aviso de perímetro**: movido a «Hipótesis de la proyección», en «Por qué lo decimos», con la explicación
  de por qué se muestra el aumento y no el nivel.
- **Consulta para el chat de modelos** en `docs/PENDIENTE_DATOS.md`: M4 compara en 2025 las cotizaciones
  sociales totales (176.794 M€, con el MEI y las que financian IT y otras prestaciones) con el gasto solo en
  pensiones (182.514 M€, sin Clases Pasivas).
- **Pruebas**: unidad (`src/engine/mensaje-central.test.ts`, `src/app/mensaje-central/mensaje-central.test.tsx`)
  y Playwright `e2e/portada-rm.spec.ts` (axe y desborde a 1360, 768, 390 y 360 px, ya existente).
- **Afirmaciones**: `web-portada-rm-proyeccion` y `web-portada-rm-conclusion` en
  `docs/afirmaciones-web/35-portada-rm.json`; `docs/claims-web.json`, `docs/claims.json` y `docs/FUENTES.md`
  regenerados.

## Pendiente

- Respuesta del chat de modelos sobre el perímetro de «cotizaciones menos pensiones» de M4
  (`docs/PENDIENTE_DATOS.md`).
