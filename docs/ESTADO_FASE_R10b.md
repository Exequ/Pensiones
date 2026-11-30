# Estado de la fase R10b «Otros sistemas» ampliado

Rama `fase/r10b-otros-sistemas`, desde `main` con el PR de datos [Exequ/Pensiones#60](https://github.com/Exequ/Pensiones/pull/60) fusionado. Inventario: `docs/INVENTARIO_R10b_OTROS.md`. Decisiones: `docs/DECISIONES.md` y `docs/DECISIONES_ACTUARIALES.md` («Fase R10b»). Pendientes de datos: `docs/PENDIENTE_DATOS.md`.

## Qué se hizo

- **Paso 0**: PR de datos fusionado (squash) tras la batería local y el CI; `docs/DESCARGAS_MANUALES.md` recoge los ficheros con sus huellas (comprobadas con `sha256sum`).
- **Paso 1 (hecho)**: glosario de reparto y capitalización con la definición del glosario de la agencia sueca de pensiones (confianza alta) y las cuentas nocionales con publicaciones del Banco Mundial y la OCDE (media); definiciones en el módulo, con la cita y la página en «Fuentes». La afirmación `web-def-glosario-conceptos-generales` pasa a verificada con la redacción a revisión actuarial.
- **Paso 2 (hecho)**: tabla de perímetro (ESSPROS, Ageing Report, OCDE) con «no se indica» donde el documento calla, y la Tabla 9 de la ficha de España extraída del PDF.
- **Paso 3 (parcial)**: fichas de Suecia, Italia, Estados Unidos y Canadá. Estados Unidos con el resumen del CRS (la SSA no era accesible); Italia con INPS (la ficha del Ageing Report devolvía 429).
- **Paso 4 (hecho)**: cinco preguntas para Suecia, Estados Unidos y España (España copiada de `data/parametros` y `data/normativa`); marco sin atribuir.
- **Paso 5 (hecho)**: ajuste automático de Suecia, Alemania, Finlandia, Japón y Canadá (mixto).
- **Paso 6 (hecho)**: fondos colchón de Suecia, Canadá y Estados Unidos, con la fecha de agotamiento y su escenario.
- **Carga diferida** de los cinco apartados nuevos y medida del peso (véase `docs/DECISIONES.md`).
- **Afirmaciones**: veintiuna nuevas en `docs/claims-web.json` (quince verificadas y seis pendientes) y cuatro actualizadas del glosario; `docs/claims.json` y `docs/FUENTES.md` regenerados con `scripts/etl/fuentes_claims.py`.

## Qué quedó fuera y por qué

Véase «Qué quedó pendiente» en `docs/INVENTARIO_R10b_OTROS.md` y `docs/PENDIENTE_DATOS.md`: Trustees Report de la SSA (acceso denegado), «Country Profiles» de «Pensions at a Glance 2025» y la edición de 2021 sobre ajuste automático (la OCDE devuelve 403), ficha de Italia del Ageing Report (429) y origen del marco de las cinco preguntas.

## Pendientes para Sergio

- **Actuariales**: las siete dudas de `docs/DECISIONES_ACTUARIALES.md` («Fase R10b»).
- **Descargas manuales**: Trustees Report de 2026, «Pensions at a Glance 2021» (ajuste automático), «Country Profiles» de 2025 y ficha de Italia del Ageing Report.

## Batería local, CI y despliegue

Constan en el informe final de la sesión y en el PR.
