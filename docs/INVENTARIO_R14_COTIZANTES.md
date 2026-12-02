# Inventario de la fase R14 «Cotizantes»

Rama `fase/r14-cotizantes`, desde `main` (commit de fusión de [Exequ/Pensiones#61](https://github.com/Exequ/Pensiones/pull/61), con CI y despliegue en verde). Página `src/modules/cotizantes-y-pensionistas` (apartados nuevos en `r14/`). Decisiones: `docs/DECISIONES.md` y `docs/DECISIONES_ACTUARIALES.md` («Fase R14»). Pendientes: `docs/PENDIENTE_DATOS.md`.

## Qué se hizo

| Paso del encargo             | Estado            | Dónde                                                                                                                                              | Datos                                                                                     |
| ---------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 0. Comprobación de #61       | Hecho             | CI y despliegue del commit de fusión en verde                                                                                                      | —                                                                                         |
| 1. Ratio histórico largo (B) | Hecho             | Apartado «Afiliados por pensión: serie larga del Ministerio de Trabajo» (`CuerpoSerieLarga.tsx`), definición `afiliados-por-pension-serie-larga`   | `sistema/mites-series-afiliados-pensiones.json` (2 series, 7 notas citadas)               |
| 2. Efecto sustitución (C)    | Hecho (2016-2025) | Apartado «Efecto sustitución…» (`CuerpoSustitucion.tsx`), definición `efecto-sustitucion-pensiones`                                                | `sistema/mites-bel-pensiones` (ya existente, PEN-10 y PEN-11)                             |
| 3. Descomposición (A)        | Hecho             | Apartado «Afiliados por nacionalidad» (`CuerpoNacionalidad.tsx`), definiciones `aportacion-por-nacionalidad` y `descomposicion-poblacion-por-tasa` | `sistema/afiliados-nacionalidad-pxweb.json`, `demografia/poblacion-nacionalidad-ine.json` |
| 4. Contrato y jornada        | Pendiente         | Sin fuente que lo afirme; solo se cita que la estadística de bases cuenta cotizantes como personas y clasifica por contrato y jornada              | `nota-cotizantes-personas`, `nota-bases-contrato-jornada`                                 |
| 5. Documentación             | Hecho             | `docs/ESTADO_FASE_R14.md`, este inventario, `DECISIONES*.md`, `PENDIENTE_DATOS.md`, `DISCREPANCIAS.md`, `claims-web.json`                          | —                                                                                         |

Cálculos en `src/engine/cotizantes-r14.ts` (con pruebas); pruebas de la página en `r14/r14.test.tsx` y `e2e/cotizantes-r14.spec.ts`.

## Fuentes nuevas descargadas en la sesión (caché `R14_CACHE`, no en `data-raw/`)

- Principales Series del Ministerio de Trabajo: pensiones contributivas (PEN, total de clases y regímenes, mensual desde 1981) y afiliados (AFI, total de regímenes, mensual desde 1982), con sus «Fuentes y notas explicativas».
- Seguridad Social: notas explicativas de los PX-Web de afiliados (3-2-2026), página de la tabla 2m y nota metodológica de bases de cotización.
- INE: tabla 59585 de la Estadística Continua de Población.

## Qué quedó pendiente y por qué

- **Series de altas y bajas anteriores a 2016**: en los anuarios del Ministerio de Trabajo; `www.mites.gob.es` falla en la verificación TLS desde el entorno.
- **Párrafo de contrato y jornada**: sin publicación oficial que lo afirme.
- **Texto de la respuesta actuarial de la tanda B**: no está en el repositorio; se aplicó el encargo.

## Afirmaciones

Catorce nuevas en `docs/claims-web.json` (`web-r14-*`): doce verificadas (siete con revisión actuarial pendiente) y dos pendientes (`web-r14-factores-contrato-jornada`, `web-r14-sustitucion-serie-larga`).
