# Estado de la fase RA2 «Consulta actuarial consolidada» (9-dic-2026)

Fase en tres PR, todos fusionados (squash) en `main`:

| PR  | Contenido                                            | Commit en `main` |
| --- | ---------------------------------------------------- | ---------------- |
| 1/3 | Textos y datos de la web (Exequ/Pensiones#76)        | `476cd1a`        |
| 2/3 | M7 con datos 1986-1999 y A1-A10 (Exequ/Pensiones#77) | `785047c`        |
| 3/3 | Documentación (este PR)                              | ver `git log`    |

CI y despliegue de los dos primeros, en verde; la URL pública responde (HTTP 200). No se ha borrado ninguna rama. No se ha tocado `data-raw/` (solo se han añadido ficheros nuevos a `data-raw/boe/`) ni `modelos/` salvo `modelos/m7/`, ni `M7_descripcion.md` ni `M7_especificacion.md`. No se ha aplicado nada marcado SIN FUENTE, ni A13 ni A14 a la web.

## Aplicado

- **Cambios pedidos (CAMBIAR): 14 aplicados.** Web: B7, B8, B16, B17, B20, B24, B28 (c), B31, B40, B41. M7: A1, A4, A6, A9. Detalle por punto en `docs/DECISIONES_ACTUARIALES.md` («Consulta consolidada 9-dic-2026») y `docs/DECISIONES.md`.
- **No aplicados (3):** B36 y B37 (la web no usa «equivale» para esas categorías ni «déficit contributivo» sin definición: no hay texto que cambiar) y A14 (se registra para RB/RM; la STC 134/1987 se leyó y la frase de las «cotizaciones» es una alegación de los antecedentes, no la doctrina del Tribunal).
- **Afirmaciones de `docs/claims-web.json`:** 3 pasan de pendiente a verificada (`web-def-mutuas-cada-anio`, `web-r10b-ocde-pep-tabla-8-2`, `web-mitos-r11-pobreza-misma-fuente`), 3 nuevas verificadas, 1 retirada (`web-r14-factores-contrato-jornada`) y 1 nueva pendiente. Total: 229 verificadas, 18 pendientes, 1 retirada.
- **Citas normativas comprobadas en texto oficial:** RDL 5/2013 (B42: deroga los apartados 1 y 2 de la DA 1.ª del RDL 29/2012; no se aplica a la web), las órdenes de cotización 1986-1999 de A9 (con SHA-256 en `data-raw/boe/LEEME-ra2.txt`) y STC 134/1987. **No comprobadas en esta sesión:** RDL 3/2026 art. 2.1 (B41; la cita ya figuraba en `DECISIONES_ACTUARIALES.md` de fases anteriores y no se ha vuelto a leer), RDL 28/2012 y Ley de Presupuestos de 2013 (B39), pendientes de lectura.
- **B13:** 57 valores comunes con la tabla 8.2 de la OCDE, 0 diferencias (`scripts/etl/ocde_pep_tabla_8_2.py`, `docs/CONTRASTE_OCDE_PEP.md`).
- **B20:** denominador de 15 a 64 años, porque la tabla 59585 del INE solo publica grupos quinquenales; la población de 16 a 64 años por nacionalidad queda pendiente.
- **Textos para revisión:** `docs/consulta-actuarial/TEXTOS_PARA_REVISION.md` reúne con id, ruta y página los textos pedidos en B1, B3, B6, B9, B11, B28 (d) y B43. La respuesta cuenta 13 definiciones y 4 leyendas (B6), 8 (B9) y 12 (B11); el recuento de la fase anterior no consta en el repositorio y el fichero incluye todas las que muestra cada página.

## M7

- **Datos 1986-1999 (A9) conseguidos:** `data/parametros/{base-minima-rg,base-maxima-rg,tipo-cc-empresa,tipo-cc-trabajador}-1986-1999.json` (14 años, ETL `scripts/etl/cotizacion_1986_1999.py`). Los tipos de 1996 se arrastran de 1995 (prórroga; confianza media). Sin IPC anterior a 1992 (INE no accesible): valor real plano para 1986-1991.
- **k de pensionistas (A6)** recalibrados con la media de las tablas INE de periodo 2015-2019; ratios de jubilación (A1) desde liquidaciones 2010-2016, comparativa de 2017 y ejecución 2018-2025; principal sin complemento (A4); viudedad al 52 % con variante del 60 % (A5).
- **Causa de la diferencia con el tema 9 (A10):** descompuesta variante a variante en `docs/DISCREPANCIAS.md` y `modelos/m7/m7_contraste_tema9*.csv`; no se explica del todo y las cifras del temario no se han verificado en la diapositiva. **Confianza de M7: baja.**
- **Resumen (TIR a la jubilación, tipo imputable / total; sin complemento, mortalidad INE de cohorte, sin viudedad):** A hombres 3,41 / 1,94 %, mujeres 3,76 / 2,35 %; B hombres 3,35 / 1,89 %, mujeres 3,70 / 2,29 %; C hombres 2,88 / 1,44 %, mujeres 3,24 / 1,86 %. TIR a priori: A hombres 3,07 / 1,61 %, mujeres 3,61 / 2,20 %; B 3,00 / 1,56 % y 3,55 / 2,14 %; C 2,54 / 1,12 % y 3,09 / 1,71 %. Con viudedad, ver `modelos/m7/m7_resumen.csv`. Pensiones iniciales: A 863,94, B 2.001,67 y C 3.359,60 euros al mes.

## Batería

- PR 1: lint, tipos, 3.704 pruebas, build y Playwright (698 + 198; los 8 fallos locales conocidos de `e2e/sitio.spec.ts` no cuentan y pasan en CI).
- PR 2: lint, `tsc -b --force`, `npm test` y build en verde; `pytest modelos/m7`: 405 pasan y 3 fallan (`test_caso_de_oro[EX-PM70S]`, `[EX-PM70D]` y `test_a65_implicitos_mujeres_de_la_especificacion[alto-20.7315]`), los mismos que en `main` (`docs/ESTADO_FASE_M7.md`). La web no cambia en ese PR; Playwright lo corre el CI.

## Pendiente

Todo en `docs/PENDIENTE_DATOS.md`, sección «Consulta 9-dic» y tabla de M7:

- IPC de 1986 a 1991 (INE) y edad de los contrayentes (INE, A5): INE no accesible (HTTP 503) el 9-12-2026.
- Tablas de pensionistas VVRP15-20 (A6); liquidaciones del presupuesto de la Seguridad Social anteriores a 2010 (A1); diapositiva del tema 9 (A10).
- Devesa et al. (2025) (A7); Boado-Penas y Vidal-Meliá (A13); DOI de PaaG 2021 (B19), Public Money & Management (B32) y SSRN (HTTP 403 / 429); metadatos de Eurostat y OCDE sobre el umbral de pobreza (B31).
- IGAE: inventario de entes y correspondencia SEC-impuestos (B5, B36); AEAT (B38); RDL 28/2012 y Ley de Presupuestos 2013 (B39); manual ESSPROS 2026 (B47); población de 16 a 64 años por nacionalidad (B20).
- Nota: B45 localizado (informe metodológico de la Estadística de Pensiones, febrero de 2026) y no aplicado.
