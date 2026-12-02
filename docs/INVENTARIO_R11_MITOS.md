# Inventario de la fase R11 «Mitos y realidades»

Rama `fase/r11-mitos`, desde `main` (commit de fusión de [Exequ/Pensiones#62](https://github.com/Exequ/Pensiones/pull/62), con el Playwright del CI en verde). Página `src/modules/mitos-y-realidades`. Decisiones: `docs/DECISIONES.md` y `docs/DECISIONES_ACTUARIALES.md` («Fase R11»).

## Qué se hizo

| Paso del encargo                       | Estado                              | Dónde                                                                                                                                                                          | Datos                                                                              |
| -------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| 0. Playwright de #62                   | Hecho                               | Comprobación con las ejecuciones del commit de fusión: terminó en verde                                                                                                        | —                                                                                  |
| 1. Generador del catálogo              | Hecho                               | `scripts/etl/mitos.py` (salida con Prettier, argumento opcional de salida), `scripts/generador-mitos.test.ts`                                                                  | `data/mitos/afirmaciones-circulantes.json`                                         |
| 2. Etiqueta «pendiente de revisión»    | Hecho                               | `Afirmacion.tsx`, `revision.ts`, definición `pendiente-de-revision` (grupo `estado-de-la-web`); campo `afirmacionesPorRevisar` del catálogo, calculado desde `claims-web.json` | `docs/claims-web.json`                                                             |
| 3. Duplicados de definiciones          | Hecho                               | Campo `definicionId` del catálogo; `DefinicionMitos.tsx` con los resolvers de R7, R8, R10 y R14                                                                                | Doce sustituidas, cinco mantenidas por duda                                        |
| 4. Fondo y transferencias              | Hecho                               | `TarjetasFondo.tsx` (meses de transferencias y deuda; definiciones de meses de gasto y de transferencias)                                                                      | Los de «La hucha» (R8), sin duplicar series                                        |
| 5. Pobreza, uno por fuente             | Hecho                               | `CuerpoPobreza.tsx` (carga diferida), `datos-pobreza.ts`, definiciones `tasa-de-riesgo-de-pobreza-eurostat` y `-ine`                                                           | `internacional/eurostat-pobreza-edad.json`, `demografia/ine-ecv-pobreza-edad.json` |
| 6. «Más cotizantes = sistema más sano» | Hecho (con el documento de trabajo) | `TarjetaSolvencia.tsx`, `CuerpoSolvencia.tsx` (carga diferida), `datos-garvey.ts`                                                                                              | `sistema/garvey-balance-actuarial.json`; serie de R14 reutilizada                  |
| 7. Contraste con la OCDE               | Hecho                               | `LineaOcde.tsx` en las tarjetas de impuestos y de saldo                                                                                                                        | `internacional/ocde-estudio-espana-2025-pensiones.json`                            |
| 8. Documentación y claims              | Hecho                               | `docs/ESTADO_FASE_R11.md`, este inventario, `DECISIONES*.md`, `PENDIENTE_DATOS.md`, `claims-web.json`                                                                          | —                                                                                  |

## Fuentes nuevas descargadas en la sesión (caché `R11_CACHE`, no en `data-raw/`)

- Eurostat: dataset `ilc_li02` (API de difusión), glosario de Statistics Explained («At-risk-of-poverty rate» y «Equivalised disposable income») y metadatos de referencia de EU-SILC (`ilc_sieusilc`).
- INE: tabla 29281 de la Encuesta de Condiciones de Vida (API Tempus) y metodología de la ECV (PDF).
- ICAE (Universidad Complutense): documento de trabajo n.º 2105, de Garvey, Pérez-Salamero González, Ventura-Marco y Vidal-Meliá.
- OCDE: estudio económico de España 2025, leído del fichero aportado a mano (`data-raw/oecd/`, solo lectura).

Cada nota de los datos lleva la URL exacta, la fecha y el SHA-256 del fichero leído. Scripts: `scripts/etl/r11_pobreza.py`, `r11_garvey.py` y `r11_ocde.py`.

## Etiqueta «pendiente de revisión» por tarjeta

| Tarjeta                                 | Etiqueta | Por qué                                                                                                      |
| --------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| 2. Las pensiones se pagan con impuestos | Sí       | `web-mitos-r11-ocde-transferencias` (lectura de la OCDE con revisión pendiente)                              |
| 5. El sistema está en déficit           | Sí       | `web-mitos-r11-ocde-brecha`                                                                                  |
| 8. Pobreza de los mayores               | Sí       | `web-mitos-pobreza` (ya pendiente) y tres afirmaciones nuevas de pobreza                                     |
| 13. Más cotizantes, sistema más sano    | Sí       | `web-mitos-r11-solvencia-contrasintuitivo` (sin verificar en el artículo publicado) y la propia del catálogo |
| Las otras nueve                         | No       | Todas sus afirmaciones están verificadas y revisadas o no requieren revisión                                 |

## Afirmaciones nuevas

Nueve en `docs/claims-web.json` (prefijo `web-mitos-r11-`): tres verificadas sin revisión propia (meses de transferencias, deuda y serie de afiliados por pensión), cuatro verificadas con la revisión actuarial pendiente (dos de la OCDE, pobreza de Eurostat y pobreza del INE) y dos sin verificar (pobreza: misma fuente y umbral comparable; solvencia: lectura atribuida a los autores sin haber leído el artículo publicado). Las pendientes totales de `claims.json` están en `docs/ESTADO_FASE_R11.md`.
