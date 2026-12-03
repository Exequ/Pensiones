# Rendimiento técnico (fase R17a)

Tiempo del CI, pruebas más lentas y peso de carga de cada página, antes y después de la fase. Ningún
texto, dato, enlace ni comportamiento visible cambia (comprobado con capturas; véase el final). Las
decisiones están en `docs/DECISIONES.md` («Fase R17a»).

## Cómo se ha medido

- **CI**: tiempos de cada trabajo y paso con `gh api repos/Exequ/Pensiones/actions/runs/<id>/jobs`
  (inicio y fin de cada paso), en las seis últimas ejecuciones correctas de `CI` en `main` (antes) y
  en las del PR de esta fase (después).
- **Pruebas**: informe JSON de Vitest (`--reporter=json`) y de Playwright (`--reporter=json`) en esta
  máquina (4 núcleos, 15 GB; Playwright con dos procesos, el valor por defecto). Antes: `main` en
  `2a74df5301e149e564f87aa7ce61372044dd4305`. Después: la rama tras su último cambio de código.
- **Peso**: `scripts/medir-peso.ts` (Playwright sobre `vite preview` de `dist/`, Chromium a 1360 × 900,
  contexto nuevo por ruta, sin caché): suma de las respuestas de la web sin comprimir, con gzip de
  nivel 6 (calculado en local, como lo serviría un servidor estático) y número de peticiones, al cargar
  (red en reposo) y tras recorrer la página hasta el final (carga diferida).
- **Fragmentos**: `scripts/analizar-chunks.ts` (compila con la configuración del proyecto en un
  directorio temporal y lista, por fragmento, los módulos y lo que aporta cada uno).

## CI

### Antes (`main`, seis últimas ejecuciones correctas)

| Ejecución   | Commit    | Total | «Lint, tipos, tests…» | de ello, tests unitarios | de ello, lint | «Interfaz (Playwright)» | de ello, pruebas |
| ----------- | --------- | ----: | --------------------: | -----------------------: | ------------: | ----------------------: | ---------------: |
| 46940610041 | `2a74df5` | 12:32 |                  6:17 |                     3:45 |          1:13 |                   12:27 |            11:21 |
| 46929291928 | `88550c2` | 13:49 |                  6:01 |                     3:25 |          1:14 |                   13:44 |            12:45 |
| 46910840549 | `7c379ab` | 16:11 |                  6:16 |                     3:42 |          1:15 |                   16:07 |            15:01 |
| 46876116076 | `21b2b0f` | 16:15 |                  4:41 |                     2:14 |          0:50 |                   16:13 |            14:54 |
| 46843311113 | `62c7783` | 13:02 |                  4:36 |                     2:14 |          0:49 |                   12:59 |            12:01 |
| 46453468137 | `dd5f261` | 15:18 |                  4:53 |                     2:37 |          0:55 |                   15:14 |            14:09 |

Mediana: total 14:34; Playwright 14:29. Los dos trabajos corrían en paralelo; el total lo marcaba
Playwright, en un único trabajo con dos procesos.

### Después (PR de esta fase)

| Ejecución (commit)                                 | Total | «Lint, tipos, tests…» (síntesis) | Fragmentos de unidad | «Lint, tipos, datos y compilación» | Fragmentos de Playwright | Síntesis de Playwright | Playwright completo |
| -------------------------------------------------- | ----: | -------------------------------: | -------------------: | ---------------------------------: | -----------------------: | ---------------------: | ------------------: |
| `8684352` (Playwright en cuatro fragmentos)        |  6:17 |                    (falló, nota) |          2:09 a 2:44 |                               1:49 |              3:31 a 5:16 |                   0:58 |                6:17 |
| `4737f48` (seis fragmentos)                        |  4:50 |                             2:52 |          1:23 a 2:45 |                               2:21 |              2:56 a 3:48 |                   0:59 |                4:50 |
| `8bab684` (seis fragmentos, síntesis sin `npm ci`) |  4:22 |                             2:51 |          1:29 a 2:46 |                               1:40 |              2:45 a 3:59 |                   0:20 |                4:22 |

«Playwright completo» va del inicio de los fragmentos al final de la síntesis. Con la configuración
final, Playwright pasa de 14:29 (mediana) a 4:22, un 30 % (un 35 % de la ejecución de `2a74df5`), y el
total del CI de 14:34 a 4:22. Nota: en `8684352` falló una prueba de unidad porque el paso de lint
había cambiado de nombre y «Metodología» cita ese nombre; se restituyó.

Cada fragmento repite `checkout`, `npm ci` (unos 45 s) e instalación de Chromium (unos 8 s): con
seis fragmentos, el paso de las pruebas ocupa de 1:51 a 2:54 de cada trabajo (en `8bab684`). No se
observó límite de trabajos paralelos: los diez trabajos empezaron en un intervalo de cinco segundos. El informe conjunto reúne las mismas
pruebas que antes (810, con 0 intermitentes en las tres ejecuciones).

## Pruebas más lentas

|   # | Prueba de Vitest                                                                            | Fichero                                                       | Antes (ms) | Después (ms) |
| --: | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------: | -----------: |
|   1 | voz de la web en todas las rutas /como-se-calcula: sin expresiones de proyecto interno fue… | `src/app/voz-rutas.test.tsx`                                  |      5.240 |        3.960 |
|   2 | bloque «Sistema financiero (M4)» se carga bajo demanda dentro de la página «Proyecciones»   | `src/modules/proyecciones/financiero.test.tsx`                |      5.155 |        3.901 |
|   3 | gráficos ampliables y fuentes con nombre único en todas las rutas /como-se-calcula: cada g… | `src/app/graficos-rutas.test.tsx`                             |      3.308 |        2.813 |
|   4 | idempotencia y reproducibilidad de los ETL (necesita pdftotext) scripts/etl/boe_revaloriza… | `scripts/extraccion-pdf-5a4.test.ts`                          |      3.118 |        2.767 |
|   5 | gráficos ampliables y fuentes con nombre único en todas las rutas /proyecciones: cada gráf… | `src/app/graficos-rutas.test.tsx`                             |      3.100 |        2.808 |
|   6 | gráficos ampliables y fuentes con nombre único en todas las rutas /mitos-y-realidades: cad… | `src/app/graficos-rutas.test.tsx`                             |      2.811 |        2.177 |
|   7 | cajas «Interpretación» en todas las rutas /como-se-calcula: orden, ejemplos y nombre acces… | `src/app/interpretaciones-rutas.test.tsx`                     |      2.721 |        2.307 |
|   8 | textos de las sensibilidades ningún año produce palabras de valoración, valores vacíos ni … | `src/modules/proyecciones/financiero-sensibilidades.test.tsx` |      2.612 |          490 |
|   9 | efecto de las lecturas se mide con el motor después de pintar la sección y se muestra en c… | `src/modules/como-se-calcula/pagina.test.tsx`                 |      2.401 |        1.852 |
|  10 | selector de lecturas restablecer devuelve todas las lecturas al valor por defecto y quita … | `src/modules/tu-pension/Lecturas.test.tsx`                    |      2.145 |        2.489 |
|  11 | página con carrera por tramos construir tramos, ver el resumen vivo, el resultado y el grá… | `src/modules/tu-pension/TablaTramos.test.tsx`                 |      1.926 |        2.111 |
|  12 | voz de la web en todas las rutas /mitos-y-realidades: sin expresiones de proyecto interno … | `src/app/voz-rutas.test.tsx`                                  |      1.917 |        1.896 |
|  13 | lecturas abiertas medidas con el motor cada ejemplo da un efecto para cada lectura de su p… | `src/modules/como-se-calcula/ejemplos.test.ts`                |      1.764 |        1.539 |
|  14 | idempotencia y reproducibilidad de los ETL (necesita pdftotext) dos ejecuciones dan la mis… | `scripts/extraccion-pdf-5a3.test.ts`                          |      1.731 |        1.615 |
|  15 | índice «En esta página» en cada ruta /como-se-calcula: cada entrada lleva a un encabezado … | `src/app/indices.test.tsx`                                    |      1.476 |        1.271 |
|  16 | selector de lecturas sin resultado, elegir guarda la elección; el bloque de comparación ap… | `src/modules/tu-pension/Lecturas.test.tsx`                    |      1.474 |        1.440 |
|  17 | revalorización de 2011 (RDL 8/2010 y RD 1794/2010) cada cita figura en el texto de su PDF … | `scripts/extraccion-pdf-5a4.test.ts`                          |      1.439 |        1.328 |
|  18 | página «Tu pensión» flujo completo: rellenar, ver el resultado y la explicación paso a pas… | `src/modules/tu-pension/Pagina.test.tsx`                      |      1.438 |        1.571 |
|  19 | página «Mitos y realidades» renderiza el título y sustituye el marcador en construcción     | `src/modules/mitos-y-realidades/mitos.test.tsx`               |      1.389 |        1.104 |
|  20 | gráficos ampliables y fuentes con nombre único en todas las rutas /cotizantes-y-pensionist… | `src/app/graficos-rutas.test.tsx`                             |      1.370 |        1.113 |

Las 20 más lentas después:

|   # | Prueba de Vitest                                                                            | Fichero                                                   |    ms |
| --: | ------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----: |
|   1 | voz de la web en todas las rutas /como-se-calcula: sin expresiones de proyecto interno fue… | `src/app/voz-rutas.test.tsx`                              | 3.960 |
|   2 | bloque «Sistema financiero (M4)» se carga bajo demanda dentro de la página «Proyecciones»   | `src/modules/proyecciones/financiero.test.tsx`            | 3.901 |
|   3 | gráficos ampliables y fuentes con nombre único en todas las rutas /como-se-calcula: cada g… | `src/app/graficos-rutas.test.tsx`                         | 2.813 |
|   4 | gráficos ampliables y fuentes con nombre único en todas las rutas /proyecciones: cada gráf… | `src/app/graficos-rutas.test.tsx`                         | 2.808 |
|   5 | idempotencia y reproducibilidad de los ETL (necesita pdftotext) scripts/etl/boe_revaloriza… | `scripts/extraccion-pdf-5a4.test.ts`                      | 2.767 |
|   6 | selector de lecturas restablecer devuelve todas las lecturas al valor por defecto y quita … | `src/modules/tu-pension/Lecturas.test.tsx`                | 2.489 |
|   7 | cajas «Interpretación» en todas las rutas /como-se-calcula: orden, ejemplos y nombre acces… | `src/app/interpretaciones-rutas.test.tsx`                 | 2.307 |
|   8 | gráficos ampliables y fuentes con nombre único en todas las rutas /mitos-y-realidades: cad… | `src/app/graficos-rutas.test.tsx`                         | 2.177 |
|   9 | página con carrera por tramos construir tramos, ver el resumen vivo, el resultado y el grá… | `src/modules/tu-pension/TablaTramos.test.tsx`             | 2.111 |
|  10 | voz de la web en todas las rutas /tu-pension: sin expresiones de proyecto interno fuera de… | `src/app/voz-rutas.test.tsx`                              | 1.978 |
|  11 | voz de la web en todas las rutas /mitos-y-realidades: sin expresiones de proyecto interno … | `src/app/voz-rutas.test.tsx`                              | 1.896 |
|  12 | efecto de las lecturas se mide con el motor después de pintar la sección y se muestra en c… | `src/modules/como-se-calcula/pagina.test.tsx`             | 1.852 |
|  13 | gráficos ampliables y fuentes con nombre único en todas las rutas /tu-pension: cada gráfic… | `src/app/graficos-rutas.test.tsx`                         | 1.847 |
|  14 | selector de lecturas cambiar una lectura con resultado muestra la comparación, anuncia el … | `src/modules/tu-pension/Lecturas.test.tsx`                | 1.644 |
|  15 | idempotencia y reproducibilidad de los ETL (necesita pdftotext) dos ejecuciones dan la mis… | `scripts/extraccion-pdf-5a3.test.ts`                      | 1.615 |
|  16 | página «Tu pensión» flujo completo: rellenar, ver el resultado y la explicación paso a pas… | `src/modules/tu-pension/Pagina.test.tsx`                  | 1.571 |
|  17 | lecturas abiertas medidas con el motor cada ejemplo da un efecto para cada lectura de su p… | `src/modules/como-se-calcula/ejemplos.test.ts`            | 1.539 |
|  18 | selector de lecturas sin resultado, elegir guarda la elección; el bloque de comparación ap… | `src/modules/tu-pension/Lecturas.test.tsx`                | 1.440 |
|  19 | textos del bloque con los escenarios ningún escenario produce palabras de valoración, valo… | `src/modules/proyecciones/financiero-escenarios.test.tsx` | 1.352 |
|  20 | revalorización de 2011 (RDL 8/2010 y RD 1794/2010) cada cita figura en el texto de su PDF … | `scripts/extraccion-pdf-5a4.test.ts`                      | 1.328 |

Vitest: 3.660 pruebas, todas correctas (antes, 3.653; las siete nuevas son las de `scripts/json-compacto.test.ts` y `scripts/csv-filtrado.test.ts`).

|   # | Prueba de Playwright                                                                      | Proyecto   | Fichero                               | Antes (s) | Después (s) |
| --: | ----------------------------------------------------------------------------------------- | ---------- | ------------------------------------- | --------: | ----------: |
|   1 | enfermedad profesional absoluta y accidente de trabajo parcial                            | movil      | `incapacidad.spec.ts`                 |      11,5 |        11,6 |
|   2 | axe sin violaciones: formulario, resultado, lecturas y bloque de lecturas que intervienen | movil      | `incapacidad.spec.ts`                 |      11,0 |         9,5 |
|   3 | /proyecciones: sin errores de consola ni peticiones externas y sin infracciones de axe    | movil      | `ajustes-actuariales-3.spec.ts`       |       9,7 |         7,5 |
|   4 | cumple WCAG 2.1 AA (axe) con el selector en uso y los plegables abiertos                  | escritorio | `proyecciones-escenarios.spec.ts`     |       9,4 |         9,6 |
|   5 | un enlace de carrera por tramos se abre con sus tramos y el mismo resultado               | movil      | `lecturas-enlace.spec.ts`             |       9,1 |         9,3 |
|   6 | flujo completo con enlace: se calcula con la base introducida y el enlace la conserva     | movil      | `incapacidad.spec.ts`                 |       9,0 |         9,2 |
|   7 | cumple WCAG 2.1 AA (axe) con los plegables abiertos y los selectores en uso               | escritorio | `proyecciones-financiero.spec.ts`     |       8,8 |         9,0 |
|   8 | cumple WCAG 2.1 AA (axe) con los plegables abiertos y los selectores en uso               | movil      | `proyecciones-financiero.spec.ts`     |       8,6 |         9,3 |
|   9 | cumple WCAG 2.1 AA (axe) con los plegables y las tablas abiertos y los selectores en uso  | escritorio | `proyecciones.spec.ts`                |       8,6 |         8,0 |
|  10 | copiar el enlace de orfandad y abrirlo da el mismo resultado                              | movil      | `supervivencia.spec.ts`               |       8,5 |         6,6 |
|  11 | cumple WCAG 2.1 AA (axe) con el selector en uso y los plegables abiertos                  | escritorio | `proyecciones-sensibilidades.spec.ts` |       8,5 |         8,2 |
|  12 | cumple WCAG 2.1 AA (axe) con los plegables y las tablas abiertos y los selectores en uso  | movil      | `proyecciones.spec.ts`                |       8,5 |         9,9 |
|  13 | /proyecciones: sin errores de consola ni peticiones externas y sin infracciones de axe    | escritorio | `ajustes-actuariales-3.spec.ts`       |       8,4 |         8,2 |
|  14 | cumple WCAG 2.1 AA (axe) con el selector en uso y los plegables abiertos                  | movil      | `proyecciones-sensibilidades.spec.ts` |       8,4 |         9,2 |
|  15 | cumple WCAG 2.1 AA (axe) con el selector en uso y los plegables abiertos                  | movil      | `proyecciones-escenarios.spec.ts`     |       8,4 |        10,0 |
|  16 | sin desbordes con el reparto de la orfandad (tabla de varias columnas) en cualquier ancho | movil      | `supervivencia.spec.ts`               |       8,0 |         8,0 |
|  17 | axe sin violaciones, con la página, con «Fuentes» abierto y con las modalidades           | movil      | `como-r6.spec.ts`                     |       7,9 |         7,6 |
|  18 | con otro huérfano y un cónyuge superviviente se muestra el reparto entre beneficiarios    | movil      | `supervivencia.spec.ts`               |       7,9 |         6,1 |
|  19 | axe sin violaciones: resultado de orfandad con reparto, lecturas y comparación            | movil      | `supervivencia.spec.ts`               |       7,8 |         7,9 |
|  20 | axe sin violaciones: resultado de orfandad con reparto, lecturas y comparación            | escritorio | `supervivencia.spec.ts`               |       7,5 |         7,3 |

Las 20 más lentas después:

|   # | Prueba de Playwright                                                                      | Proyecto   | Fichero                               |    s |
| --: | ----------------------------------------------------------------------------------------- | ---------- | ------------------------------------- | ---: |
|   1 | enfermedad profesional absoluta y accidente de trabajo parcial                            | movil      | `incapacidad.spec.ts`                 | 11,6 |
|   2 | cumple WCAG 2.1 AA (axe) con el selector en uso y los plegables abiertos                  | movil      | `proyecciones-escenarios.spec.ts`     | 10,0 |
|   3 | cumple WCAG 2.1 AA (axe) con los plegables y las tablas abiertos y los selectores en uso  | movil      | `proyecciones.spec.ts`                |  9,9 |
|   4 | cumple WCAG 2.1 AA (axe) con el selector en uso y los plegables abiertos                  | escritorio | `proyecciones-escenarios.spec.ts`     |  9,6 |
|   5 | axe sin violaciones: formulario, resultado, lecturas y bloque de lecturas que intervienen | movil      | `incapacidad.spec.ts`                 |  9,5 |
|   6 | un enlace de carrera por tramos se abre con sus tramos y el mismo resultado               | movil      | `lecturas-enlace.spec.ts`             |  9,3 |
|   7 | cumple WCAG 2.1 AA (axe) con los plegables abiertos y los selectores en uso               | movil      | `proyecciones-financiero.spec.ts`     |  9,3 |
|   8 | flujo completo con enlace: se calcula con la base introducida y el enlace la conserva     | movil      | `incapacidad.spec.ts`                 |  9,2 |
|   9 | cumple WCAG 2.1 AA (axe) con el selector en uso y los plegables abiertos                  | movil      | `proyecciones-sensibilidades.spec.ts` |  9,2 |
|  10 | cumple WCAG 2.1 AA (axe) con los plegables abiertos y los selectores en uso               | escritorio | `proyecciones-financiero.spec.ts`     |  9,0 |
|  11 | /proyecciones: sin errores de consola ni peticiones externas y sin infracciones de axe    | escritorio | `ajustes-actuariales-3.spec.ts`       |  8,2 |
|  12 | cumple WCAG 2.1 AA (axe) con el selector en uso y los plegables abiertos                  | escritorio | `proyecciones-sensibilidades.spec.ts` |  8,2 |
|  13 | cumple WCAG 2.1 AA (axe) con los plegables y las tablas abiertos y los selectores en uso  | escritorio | `proyecciones.spec.ts`                |  8,0 |
|  14 | /como-se-calcula cumple WCAG 2.1 AA (axe)                                                 | movil      | `sitio.spec.ts`                       |  8,0 |
|  15 | sin desbordes con el reparto de la orfandad (tabla de varias columnas) en cualquier ancho | movil      | `supervivencia.spec.ts`               |  8,0 |
|  16 | axe sin violaciones: resultado de orfandad con reparto, lecturas y comparación            | movil      | `supervivencia.spec.ts`               |  7,9 |
|  17 | copiar el enlace de incapacidad y abrirlo en una pestaña nueva da el mismo resultado      | movil      | `incapacidad.spec.ts`                 |  7,7 |
|  18 | /fuentes cumple WCAG 2.1 AA (axe)                                                         | movil      | `sitio.spec.ts`                       |  7,6 |
|  19 | axe sin violaciones, con la página, con «Fuentes» abierto y con las modalidades           | movil      | `como-r6.spec.ts`                     |  7,6 |
|  20 | axe sin violaciones con la carrera por tramos, la persona cargada y el gráfico            | movil      | `tu-pension.spec.ts`                  |  7,6 |

Playwright en local: 802 correctas y 8 fallidas, las 8 conocidas de `e2e/sitio.spec.ts` (radios de los `INPUT` de `SegmentedPills`, que pasan en el CI), igual que antes; 0 intermitentes.
Suma de las duraciones de todas las pruebas: Playwright, 1.549 s antes y 1.562 s después; Vitest, 251,1 s antes y 231,8 s después. En local, sin fragmentos, Playwright tarda lo mismo (13:10 antes, 13:15 después, con dos procesos): la ganancia está en el reparto del CI. Vitest local: 2:27 antes, 2:15 después.

## Peso de cada página

Bytes de la web al cargar cada ruta (escritorio). «Antes»: `main` en `2a74df5`. «Después»: la rama.

| Página                                | Ruta                         | Sin comprimir antes |   Después |  Cambio | gzip antes | Después |  Cambio | Peticiones antes → después |
| ------------------------------------- | ---------------------------- | ------------------: | --------: | ------: | ---------: | ------: | ------: | -------------------------: |
| Portada                               | `/`                          |             467.904 |   467.904 |     0 % |    255.894 | 255.889 |  −0,0 % |                      6 → 6 |
| Tu pensión (simulador)                | `/tu-pension`                |           3.931.812 | 2.293.571 | −41,7 % |    656.132 | 631.484 |  −3,8 % |                    36 → 36 |
| Tipos de pensión                      | `/tipos-de-pension`          |           1.905.076 | 1.400.370 | −26,5 % |    441.215 | 438.386 |  −0,6 % |                    35 → 35 |
| Cómo se calcula                       | `/como-se-calcula`           |           3.930.516 | 2.293.928 | −41,6 % |    657.101 | 632.816 |  −3,7 % |                    45 → 45 |
| Reformas                              | `/reformas`                  |           1.184.343 | 1.085.116 |  −8,4 % |    433.432 | 433.103 |  −0,1 % |                    33 → 33 |
| Financiación y déficit                | `/financiacion-y-deficit`    |           1.436.344 | 1.400.476 |  −2,5 % |    491.484 | 491.275 |  −0,0 % |                    39 → 39 |
| La «hucha»                            | `/hucha`                     |           1.887.914 | 1.770.886 |  −6,2 % |    566.605 | 565.527 |  −0,2 % |                    52 → 52 |
| Cotizantes y pensionistas (histórico) | `/cotizantes-y-pensionistas` |           1.311.924 | 1.129.399 | −13,9 % |    444.176 | 442.808 |  −0,3 % |                    43 → 43 |
| Proyecciones                          | `/proyecciones`              |           2.977.051 | 2.306.439 | −22,5 % |    853.512 | 740.489 | −13,2 % |                    45 → 45 |
| Otros sistemas                        | `/otros-sistemas`            |           2.011.424 | 1.950.509 |  −3,0 % |    572.640 | 572.398 |  −0,0 % |                    41 → 41 |
| Mitos y realidades                    | `/mitos-y-realidades`        |           3.540.904 | 3.001.753 | −15,2 % |    792.914 | 789.281 |  −0,5 % |                    58 → 58 |
| Escala del gasto                      | `/escala-del-gasto`          |           1.553.172 | 1.431.812 |  −7,8 % |    452.736 | 451.684 |  −0,2 % |                    37 → 37 |
| Metodología                           | `/metodologia`               |           3.386.986 | 1.763.315 | −47,9 % |    495.745 | 471.340 |  −4,9 % |                    30 → 30 |
| Fuentes                               | `/fuentes`                   |             571.920 |   571.920 |     0 % |    274.304 | 274.300 |  −0,0 % |                    11 → 11 |
| Registro de cambios                   | `/cambios`                   |             581.295 |   581.295 |     0 % |    289.478 | 289.475 |  −0,0 % |                    12 → 12 |

Tras recorrer la página hasta el final (carga diferida), solo donde difiere de «al cargar»:

| Página                                |   Sin comprimir antes → después |       gzip antes → después | Peticiones |
| ------------------------------------- | ------------------------------: | -------------------------: | ---------: |
| Cotizantes y pensionistas (histórico) | 1.495.226 → 1.307.132 (−12,6 %) | 487.734 → 486.404 (−0,3 %) |    49 → 49 |
| Otros sistemas                        |  2.044.651 → 1.972.829 (−3,5 %) | 579.940 → 579.647 (−0,1 %) |    43 → 43 |

Ninguna página pesa más que antes. Con gzip, la que más baja es «Proyecciones» (−13,2 %, la más pesada
antes); sin comprimir, «Metodología», «Tu pensión» y «Cómo se calcula» bajan más del 40 %.

## Fragmentos mayores de `dist/`

|   # | Antes: fragmento                        |     Bytes | Módulo que más aporta                                            | Después: fragmento                      |   Bytes | Módulo que más aporta                                          |
| --: | --------------------------------------- | --------: | ---------------------------------------------------------------- | --------------------------------------- | ------: | -------------------------------------------------------------- |
|   1 | `supuestos-BVVroHkc.js`                 | 1.333.315 | `data/parametros/jubilacion-coeficientes-voluntaria-limite.json` | `Pagina-CD-QGtqz.js`                    | 533.479 | `data/proyecciones/m3-pensiones.js`                            |
|   2 | `Pagina-BfJnlaqW.js`                    | 1.067.242 | `data/demografia/poblacion-edad-sexo.csv?raw`                    | `fuentes-sistemas-DSnUt94h.js`          | 512.781 | `data/internacional/eurostat-indicadores.csv?raw`              |
|   3 | `supervivencia-reglas-FSh2300A.js`      |   632.213 | `data/parametros/pension-minima-incapacidad.json`                | `supuestos-B6ZoZ_PE.js`                 | 505.458 | `data/parametros/jubilacion-coeficientes-voluntaria-limite.js` |
|   4 | `fuentes-sistemas-9oDVCgeg.js`          |   527.404 | `data/internacional/eurostat-indicadores.csv?raw`                | `datos-financiacion-CWFNIcMj.js`        | 386.587 | `data/sistema/presupuesto-ss-ejecucion.csv?raw`                |
|   5 | `datos-financiacion-B65UIDGj.js`        |   422.025 | `data/sistema/presupuesto-ss-ejecucion.csv?raw`                  | `supervivencia-reglas-DsZFTFX6.js`      | 282.564 | `data/parametros/pension-minima-incapacidad.js`                |
|   6 | `index-Dhm3CZVP.js`                     |   278.638 | `node_modules/react-dom/cjs/react-dom-client.production.js`      | `index-DV0UB2-K.js`                     | 278.638 | `node_modules/react-dom/cjs/react-dom-client.production.js`    |
|   7 | `Chart-DENPU8GJ.js`                     |   275.680 | `node_modules/@observablehq/plot/src/plot.js`                    | `Chart-DENPU8GJ.js`                     | 275.680 | `node_modules/@observablehq/plot/src/plot.js`                  |
|   8 | `Pagina-j02xT6OW.js`                    |   258.366 | `data/sistema/complementos-genero-territorio.json`               | `Pagina-CrWT7JR6.js`                    | 253.125 | `data/sistema/complementos-genero-territorio.js`               |
|   9 | `Pagina-BTu4Lh07.js`                    |   243.176 | `data/demografia/proyecciones-hipotesis.json`                    | `Financiero-NbpkGiyY.js`                | 234.047 | `data/proyecciones/m4-sensibilidades.js`                       |
|  10 | `Financiero-tjBOddXn.js`                |   234.196 | `data/proyecciones/m4-sensibilidades.json`                       | `Pagina-Cuix3h6V.js`                    | 224.921 | `data/demografia/proyecciones-hipotesis.js`                    |
|  11 | `ipc-indice-mensual-DaW8kSPY.js`        |   231.639 | `data/parametros/ipc-indice-mensual.json`                        | `fuentes-hucha-BRPuKKj0.js`             | 195.639 | `data/sistema/liquidacion-ss-2025-contraste.csv?raw`           |
|  12 | `fuentes-hucha-CzEPCDCy.js`             |   227.726 | `data/sistema/liquidacion-ss-2025-contraste.csv?raw`             | `Pagina-DMwVuy1j.js`                    | 187.876 | `src/modules/tu-pension/FormularioSupervivencia.tsx`           |
|  13 | `ageing-report-2024-espana-CzNsTly-.js` |   227.016 | `data/demografia/ageing-report-2024-espana.json`                 | `ageing-report-2024-espana-CZVT0WX5.js` | 178.960 | `data/demografia/ageing-report-2024-espana.js`                 |
|  14 | `Pagina-CpyJCMLu.js`                    |   192.228 | `data/macro/salario-medio-definiciones.json`                     | `ids-datos-CPD7G4TE.js`                 | 112.335 | `data/normativa/prestaciones.js`                               |
|  15 | `pnc-importe-anual-DlfGZ061.js`         |   162.936 | `data/parametros/pension-minima-jubilacion.json`                 | `limitaciones-C5BL6b1E.js`              | 103.822 | `src/engine/supervivencia/calculo.ts`                          |

En la columna «después», `data/…/x.js` es el módulo compacto que se genera al compilar desde
`data/…/x.json`.

## Cambios

1. **CI paralelo** (`.github/workflows/ci.yml`): lint, tipos, validación y compilación en un trabajo;
   Vitest en tres fragmentos; Playwright en seis, con informe `blob`; dos trabajos de síntesis con los
   nombres de siempre. `main` no tiene protección de rama ni conjuntos de reglas.
2. **Pruebas**: plazo de 15 s en Vitest; la prueba de las sensibilidades de «Proyecciones» pinta solo
   el apartado que cambia con el año (de 2,6 s a 0,5 s en la batería local); la de los plegables de
   «Proyecciones» deja de depender de si el bloque financiero diferido ya estaba cargado. Ninguna
   prueba retirada.
3. **JSON compactos al compilar** (`scripts/lib/json-compacto.ts`): objetos y cadenas repetidos se
   declaran una vez. Mismo valor (prueba sobre los 178 ficheros de `data/`).
4. **CSV filtrados por filas** (`scripts/lib/csv-filtrado.ts`): «Proyecciones» importa solo las filas
   de «ambos» sexos (población) y de «ambos» y «total» (base media de cotización), las únicas que su
   código usaba.

## Comprobación de que no cambia nada visible

Capturas de página completa, tras recorrer cada página para cargar lo diferido, de las 15 rutas a
1360 y 390 px con la compilación de `main` y con la de la rama: idénticas píxel a píxel salvo
«Tu pensión», donde solo cambia el puerto del servidor local dentro del enlace para compartir, y
«Metodología», donde cambia el recuento de ficheros de pruebas que se calcula al compilar (dos
ficheros nuevos). Las alturas de todas las páginas coinciden. Playwright (axe y móvil incluidos) da
el mismo resultado que antes.

## Qué queda para R17b

- Diferir el bloque financiero de «Proyecciones» y los cuerpos de las tarjetas de «Mitos y
  realidades» (las dos páginas más pesadas con gzip): exige reservar altura, cargar el bloque cuando
  un enlace o el índice apunta dentro de él y revisar el móvil.
- Los datos que comparten varias páginas (`datos-financiacion`, con la ejecución del presupuesto en
  CSV; `fuentes-sistemas`, con los CSV de Eurostat y de la OCDE) se cargan enteros aunque algunas
  páginas lean pocas filas.
- Zod (unos 93 kB sin comprimir) se descarga en todas las páginas salvo la portada y «Fuentes».
- La prueba de neutralidad de «Otros sistemas» no recorre los apartados diferidos (véase
  `docs/DECISIONES.md`, «Fase R17a»).
- Accesibilidad y revisión móvil final.
