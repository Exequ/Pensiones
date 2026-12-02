# Estado de la fase R11 «Mitos y realidades»

Rama `fase/r11-mitos`, desde `main` en el commit de fusión de [Exequ/Pensiones#62](https://github.com/Exequ/Pensiones/pull/62) (`62c7783140906fd16791fb91b29ab8258922fef1`), cuyo Playwright del CI terminó en verde («Interfaz (Playwright)», «Lint, tipos, tests, datos y compilación», «Compilar para Pages» y «Desplegar» en verde). Inventario: `docs/INVENTARIO_R11_MITOS.md`. Decisiones: `docs/DECISIONES.md` y `docs/DECISIONES_ACTUARIALES.md` («Fase R11»).

## Qué se hizo

- **Paso 1, generador del catálogo (hecho).** `scripts/etl/mitos.py` reproduce el fichero versionado: se llevaron al generador los textos retocados a mano (comparación de contenido con un recorrido del JSON) y la cuarta tanda; la salida pasa por Prettier. Prueba: `scripts/generador-mitos.test.ts` (dos ejecuciones iguales y coincidentes con el fichero versionado, byte a byte).
- **Paso 2, etiqueta «pendiente de revisión» (hecho).** Se deriva del catálogo, que a su vez la calcula desde `docs/claims-web.json`; texto en un desplegable con su definición del módulo. Cuatro tarjetas la llevan (2, 5, 8 y 13); las otras nueve no.
- **Paso 3, duplicados de definiciones (hecho, parcial por dudas).** Doce definiciones del catálogo se sustituyen por las del módulo con `DefinitionById`; cinco se mantienen por diferencia de sentido o por la duda abierta de R7 sobre «con criterio de devengo» (que no se toca).
- **Paso 4, Fondo y transferencias (hecho).** Gráfico del Fondo en meses de transferencias y de la deuda de la Seguridad Social, con los cargadores de R8 y las definiciones del módulo.
- **Paso 5, pobreza (hecho).** Tres gráficos de dos fuentes sin mezclar: Eurostat (ilc_li02, España y UE-27, mayores y todas las edades) e INE (ECV, tabla 29281, con y sin alquiler imputado), con la definición de cada indicador tomada de la propia fuente, descargados con el ETL.
- **Paso 6, tarjeta «más cotizantes = sistema más sano» (publicada, con límites).** El artículo de 2023 no se pudo leer (el editor devuelve 403); el pasaje consta en el documento de trabajo de los mismos autores (ICAE n.º 2105, 2021), al que se atribuye, con confianza «media» y pendiente de revisión.
- **Paso 7, OCDE (hecho).** Dos líneas parafraseadas y atribuidas (tarjetas de impuestos y de saldo), con cita y página del PDF en «Fuentes».
- **Paso 8, documentación (hecho).** Este fichero, el inventario, `DECISIONES*.md`, `PENDIENTE_DATOS.md` y nueve afirmaciones nuevas en `docs/claims-web.json` (`web-mitos-r11-*`).

## Peso de la página «Mitos y realidades»

Medido con Playwright sobre `vite preview` (bytes sin comprimir y con gzip, peticiones; ruta `/#/mitos-y-realidades`, escritorio):

| Momento                                              | Sin comprimir | Gzip    | Peticiones |
| ---------------------------------------------------- | ------------- | ------- | ---------- |
| Antes (`main`), al cargar                            | 3.322.732     | 738.697 | 45         |
| Después, al cargar                                   | 3.521.424     | 787.719 | 51         |
| Después, tras recorrer la página (cuerpos diferidos) | 3.565.189     | 796.909 | 53         |

El aumento al cargar procede de reutilizar los cargadores de «La hucha», «Otros sistemas» y «Cotizantes y pensionistas» para las definiciones del módulo y las nuevas series; los gráficos de pobreza y de la tarjeta de solvencia (con sus ficheros de datos) se cargan al acercarse a ellos.

## Afirmaciones

Nueve nuevas (`web-mitos-r11-*`): tres verificadas sin revisión propia, cuatro verificadas con revisión actuarial pendiente y dos sin verificar. Pendientes en `docs/claims.json`: treinta y seis de cuatrocientas cincuenta y nueve (tope: setenta).

## Qué quedó pendiente

Ver `docs/PENDIENTE_DATOS.md` («Fase R11»): artículo publicado de Garvey et al. (403), trabajo de Boado-Penas et al. de 2008 (sin acceso), tasa de pobreza con alquiler imputado para todas las edades, metadatos de Eurostat sobre el umbral del agregado y el alquiler imputado, y la base de las transferencias del Tesoro que cita la OCDE.

## Batería local

`npm run lint` (incluye `validate:data`), `npx tsc -b --force`, `npm test` (3.547 pruebas; una de las sensibilidades de «Proyecciones» agotó su plazo de cinco segundos con la máquina cargada y pasa sola), `npm run build` y Playwright completo tras el último cambio de código: 778 correctas y 8 fallidas, las 8 conocidas de `e2e/sitio.spec.ts` (radios de los `INPUT` de `SegmentedPills`), que pasan en el CI. Todas las rutas y pruebas de `mitos.spec.ts` pasan. Capturas revisadas a 1360 y 390 px de las tarjetas 8 y 13.
