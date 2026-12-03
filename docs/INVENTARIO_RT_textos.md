# Inventario de textos de la fase RT

Medidas con `scripts/medir-textos.ts` (Playwright, Chromium, ventana de 900 px de alto, página recorrida hasta el final para cargar lo diferido, sin pulsar nada). «Palabras»: palabras visibles de `<main>` (`innerText`, que no cuenta lo plegado). «Alto»: alto total del documento en píxeles. «Bloques»: párrafos, elementos de lista, encabezados y términos visibles fuera de tablas. «Antes»: compilación de `main` en el commit de fusión de R17a; «después»: rama de la fase RT.

## Resumen por página

| Página                    | Palabras 1360   | Alto 1360 (px)  | Palabras 390    | Alto 390 (px)   | Bloques 1360 | Estado          |
| ------------------------- | --------------- | --------------- | --------------- | --------------- | ------------ | --------------- |
| Portada                   | 608 → 608       | 2.570 → 2.570   | 608 → 608       | 3.926 → 3.926   | 34 → 34      | sin cambios     |
| Tu pensión                | 3.065 → 3.065   | 9.370 → 9.370   | 3.065 → 3.065   | 14.063 → 14.063 | 89 → 89      | sin cambios     |
| Tipos de pensión          | 5.383 → 4.964   | 23.978 → 23.250 | 5.363 → 4.944   | 33.736 → 32.399 | 155 → 158    | cambios comunes |
| Cómo se calcula           | 16.825 → 16.170 | 55.564 → 53.724 | 16.691 → 16.036 | 81.967 → 79.315 | 652 → 605    | cambios comunes |
| Reformas                  | 16.130 → 15.647 | 59.180 → 58.143 | 16.106 → 15.623 | 81.477 → 79.751 | 1133 → 1106  | cambios comunes |
| Financiación y déficit    | 4.033 → 1.037   | 16.539 → 7.858  | 3.993 → 997     | 22.431 → 9.235  | 177 → 26     | editada         |
| La «hucha»                | 9.540 → 4.246   | 33.296 → 22.412 | 9.398 → 4.104   | 48.873 → 30.298 | 244 → 59     | editada         |
| Cotizantes y pensionistas | 5.775 → 2.782   | 26.104 → 19.589 | 5.651 → 2.658   | 32.690 → 22.088 | 189 → 47     | editada         |
| Proyecciones              | 8.804 → 6.252   | 33.679 → 30.247 | 8.697 → 6.145   | 44.982 → 38.099 | 188 → 104    | cambios comunes |
| Otros sistemas            | 10.462 → 7.119  | 38.076 → 28.445 | 10.391 → 7.048  | 53.249 → 38.881 | 328 → 149    | cambios comunes |
| Mitos y realidades        | 13.440 → 4.554  | 58.400 → 30.656 | 13.259 → 4.373  | 74.522 → 36.197 | 595 → 125    | editada         |
| Escala del gasto          | 1.632 → 725     | 6.209 → 3.299   | 1.632 → 725     | 8.616 → 4.466   | 75 → 28      | cambios comunes |
| Metodología               | 9.394 → 8.820   | 39.761 → 37.916 | 9.286 → 8.712   | 58.969 → 56.370 | 336 → 296    | cambios comunes |
| Fuentes                   | 9.561 → 9.561   | 52.289 → 52.289 | 9.457 → 9.457   | 73.955 → 73.955 | 1958 → 1958  | sin cambios     |

«Cambios comunes»: la página no se ha editado en esta fase, pero ya pliega lo que pliegan los componentes comunes («Cómo leerlo», definiciones sueltas, notas y pies largos, «Qué cubre esta página»). «Tu pensión», «Portada» y «Fuentes» no usan esos componentes en su estado inicial.

## Bloques de las páginas editadas (1360 px)

Una fila por bloque visible antes de la fase con más de quince palabras (no se listan encabezados ni etiquetas cortas). Decisión: **mantener** (sigue visible), **plegar** (sigue en la página, dentro de un desplegable), **dividir** (la primera frase o el aviso siguen visibles y el resto se pliega) o **quitar** (ya no está en la página).

### Mitos y realidades

| Bloque (primeras palabras)                                                   | Palabras | Decisión | Motivo                                                                                     |
| ---------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------------------------------------------------ |
| Afirmaciones que circulan sobre las pensiones, tal como…                     | 19       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cada gráfico y cada tabla lleva su fuente.…                                  | 25       | quitar   | Introducción que repite lo que ya dice la página (fuente y tabla en cada gráfico).         |
| Para cada afirmación se muestra qué dicen los…                               | 32       | quitar   | Introducción que repite lo que ya dice la página (fuente y tabla en cada gráfico).         |
| Los datos permiten ver cuánto vale el Fondo…                                 | 74       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El valor pasa de 60.022 millones de euros…                                   | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Mide el valor acumulado a precio de adquisición,…                            | 36       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Dato derivado: cada cifra anual es la diferencia…                            | 25       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La mayor retirada anual de la serie es…                                      | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Referencia: obligaciones reconocidas de las pensiones contributivas con…     | 81       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| En 2025, el valor del Fondo equivale a…                                      | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Mide cuánto tiempo del gasto actual en pensiones…                            | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo de esta web que expresa el valor…                                    | 70       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El resultado depende de la medida del gasto:…                                | 33       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Fondo en meses de gasto. Número de meses…                                    | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor del Fondo. Valor del Fondo de Reserva…                                 | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto medio mensual. Gasto en pensiones contributivas del…                   | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto anual. Gasto en pensiones contributivas del año,…                      | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Meses del periodo. Número de meses que tiene…                                | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo propio, el mismo que en la página…                                   | 54       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2025, el valor del Fondo equivale a…                                      | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo de esta web que expresa el valor…                                    | 77       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor del Fondo a precio de adquisición y…                                   | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Fondo en meses de transferencias. Número de meses…                           | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor del Fondo. Valor del Fondo de Reserva…                                 | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Transferencia media mensual. Transferencias del periodo divididas entre…     | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Transferencias del periodo. Transferencias corrientes del Estado y…          | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Meses del periodo. Número de meses que tiene…                                | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La tabla reúne las tres referencias con las…                                 | 64       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Fondo que se constituye en la Tesorería General…                             | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La dotación del Fondo tiene tres componentes: los…                           | 85       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El valor del Fondo que muestra esta web…                                     | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Un fondo propio del Mecanismo de Equidad Intergeneracional:…                 | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor a fin de año a precio de…                                              | 23       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La afirmación puede referirse al Fondo de Reserva…                           | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Si el nivel actual del Fondo es o…                                           | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Qué parte de la evolución se debe a…                                         | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten comparar, año a año, los…                                 | 71       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Las transferencias son las del Estado y organismos…                          | 19       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Las transferencias corrientes del Estado pasan de 12.903…                    | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Mide de dónde vienen los ingresos del sistema…                               | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El peso se calcula sobre todos los ingresos…                                 | 42       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El último año con las tres series es…                                        | 43       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Es el mismo dato que usa la página…                                          | 22       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La serie es la deuda del subsector Seguridad…                                | 48       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Lectura de la OCDE. En su Estudio Económico…                                 | 57       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Son aportaciones del presupuesto del Estado al presupuesto…                  | 41       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El texto refundido de la Ley General de…                                     | 76       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Derechos reconocidos netos de la ejecución del presupuesto,…                 | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cotizaciones sociales como capítulo de ingresos de la…                       | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Expresión de una fuente institucional para prestaciones no…                  | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Son préstamos que el Estado concede a la…                                    | 81       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los concedidos con las leyes de presupuestos recientes…                      | 45       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los préstamos más antiguos no se han devuelto,…                              | 75       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Qué parte exacta de las pensiones contributivas se…                          | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten calcular cuántos afiliados hay por…                       | 91       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Datos derivados: la Seguridad Social no publica estas…                       | 30       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Por pensionista (diciembre): de 2,53 en 2006 a…                              | 38       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las tres líneas son afiliados entre pensionistas o…                          | 64       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Proyecciones publicadas por la fuente con hipótesis demográficas…            | 33       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El ratio de apoyo proyectado pasa de 236,7…                                  | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una proyección no es una predicción: depende de…                             | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Afiliados (relaciones laborales en alta, con pluriempleo) entre…             | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Afiliados a último día de diciembre entre pensiones…                         | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una situación de alta en la Seguridad Social…                                | 31       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El signo de la tendencia depende de la…                                      | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las definiciones sin doble cómputo (ocupados más desempleados…               | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Con los datos de este proyecto no se…                                        | 80       | dividir  | Frase de apertura o aviso a la vista; el detalle, plegado.                                 |
| La tabla es un marco, no un resultado.…                                      | 69       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor actual de las cotizaciones por contingencias comunes…                  | 26       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Solo la parte del trabajador, o también la…                                  | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor actual de las prestaciones esperadas expresado en…                     | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| No hay datos de historiales de cotización individuales…                      | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La respuesta depende del descuento, de la inclusión…                         | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten calcular tres saldos con definiciones…                    | 64       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los saldos presupuestarios son los del presupuesto del…                      | 49       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2025, el saldo presupuestario no financiero es…                           | 39       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cada medida responde a una pregunta distinta: qué…                           | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La diferencia entre dos medidas es aritmética sobre…                         | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Lectura de la OCDE. La OCDE, apoyándose en…                                  | 65       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los datos recogen también una previsión de una…                              | 41       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La capacidad o necesidad de financiación en contabilidad…                    | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Diferencia entre los ingresos y los gastos no…                               | 40       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cuenta como ingreso las transferencias del Estado y…                         | 42       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Saldo no financiero. Saldo presupuestario no financiero del…                 | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Ingresos no financieros. Derechos reconocidos netos por operaciones…         | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gastos no financieros. Obligaciones reconocidas por operaciones no…          | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Diferencia entre el total de ingresos y el…                                  | 26       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Entre esas operaciones están los préstamos que la…                           | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Ingresos totales. Total de derechos reconocidos netos, incluidos…            | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gastos totales. Total de obligaciones reconocidas, incluidos los…            | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Saldo B.9 del subsector Fondos de la Seguridad…                              | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cotizaciones menos prestaciones contributivas sin transferencias del Estado… | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Que haya o no déficit: el signo y…                                           | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El saldo sin transferencias del Estado y el…                                 | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten comparar cuatro edades que responden…                     | 69       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La edad legal es la edad ordinaria cuando…                                   | 42       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La edad ordinaria legal de 2027 es de…                                       | 40       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las cuatro líneas no son intercambiables: una es…                            | 53       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Edad a partir de la cual se accede…                                          | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Periodo cotizado, en meses, que permite jubilarse a…                         | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Edad media de las altas iniciales de pensión…                                | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Edad media a la que las personas trabajadoras…                               | 70       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La salida de la población activa de las…                                     | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos consultados no detallan las vías por…                              | 33       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Medida estadística de la OCDE; la propia fuente…                             | 40       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Edad a la que puede jubilarse sin penalización…                              | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| No hay una única edad «real»: las cinco…                                     | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| No hay en los datos de la web…                                               | 23       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| «Sostenibilidad» no tiene una definición única: puede referirse…             | 82       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Proyecciones publicadas por las fuentes, no datos observados.…               | 22       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El gasto bruto del Ageing Report pasa de…                                    | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Mide cuánto gastaría el sistema en relación con…                             | 42       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El balance proyectado es de -2,74 % del…                                     | 33       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La ley no emplea ese término: fija un…                                       | 76       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto bruto de las pensiones públicas en porcentaje…                         | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| No hay una definición única: puede referirse al…                             | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cada tres años, desde marzo de 2025, la…                                     | 141      | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Que el sistema sea o no sostenible: depende…                                 | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten ver dos indicadores de riesgo…                            | 87       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los dos indicadores no son comparables entre sí:…                            | 25       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El indicador de Eurostat pasa de 14,5 %…                                     | 25       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El primero es un indicador de «pobreza o…                                    | 82       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos no incluyen un umbral de pobreza…                                  | 17       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La pensión mínima de jubilación pasa de 5.255…                               | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Son importes de referencia de las prestaciones, en…                          | 41       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una sola fuente: Eurostat. El umbral es relativo…                            | 44       | dividir  | Frase de apertura o aviso a la vista; el detalle, plegado.                                 |
| Para las personas mayores en España, la tasa…                                | 38       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Al ser un umbral relativo, la tasa de…                                       | 42       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Porcentaje de las personas de una edad cuya…                                 | 50       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La renta disponible equivalente es la renta total…                           | 75       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los textos consultados de Eurostat no mencionan el…                          | 55       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Indicador relativo de Eurostat a partir de la…                               | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una sola fuente: INE. El año es el…                                          | 22       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La tasa de las personas mayores pasa de…                                     | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las dos series usan el mismo umbral, el…                                     | 34       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Porcentaje de personas por debajo del umbral de…                             | 74       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las tablas del INE ofrecen la tasa de…                                       | 58       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El año de la tabla es el de…                                                 | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una sola fuente: INE. Es otra medida, con…                                   | 19       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Con el alquiler imputado en la renta, la…                                    | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los tres gráficos miden renta baja en relación…                              | 38       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Personas de 65 o más años en riesgo…                                         | 35       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cuantía mínima de la pensión o de la…                                        | 31       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Que la población pensionista sea pobre o no:…                                | 33       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten ver dos tipos de medida:…                                 | 79       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Para una persona con ingresos iguales al salario…                            | 52       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Carrera completa: entrada en el mercado laboral a…                           | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El salario medio (AW) es el salario bruto…                                   | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Tasa de reposición neta: pensión neta sobre ingresos…                        | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Datos derivados: no es una tasa de reposición,…                              | 36       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Con el primer denominador, el cociente es de…                                | 25       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Compara la pensión media de todos los jubilados…                             | 39       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Pensión bruta de una persona modelo, en porcentaje…                          | 41       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La persona modelo es una persona trabajadora soltera…                        | 89       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las carreras con interrupciones, las pensiones reales y…                     | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Tasa teórica de la OCDE con los supuestos…                                   | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor neto de la pensión de la persona…                                      | 49       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los impuestos personales y las cotizaciones sociales de…                     | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El detalle de los impuestos y de las…                                        | 50       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo de esta web con datos de España:…                                    | 64       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| No es una tasa de reposición: compara medias…                                | 56       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo propio con datos observados; se compara con…                         | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cociente. Pensión media anualizada dividida entre el salario…                | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Pensión media mensual. Pensión media mensual de jubilación…                  | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Número de pagas. Número de pagas anuales con…                                | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Salario medio anual. Salario medio anual según la…                           | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Que los pensionistas reales perciban esa proporción: la…                     | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las diferencias entre la tasa teórica y el…                                  | 40       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten ver cuatro medidas de gasto…                              | 78       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Perímetro no verificado en las fuentes consultadas para…                     | 51       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En el último año de cada serie: Eurostat,…                                   | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las series no cubren los mismos años ni…                                     | 58       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Suma de las funciones «vejez» y «supervivientes» de…                         | 34       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los metadatos de la base de datos no…                                        | 50       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto público en pensiones que publica la OCDE…                              | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los metadatos de la base de datos no…                                        | 52       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Obligaciones reconocidas en el año por las pensiones…                        | 34       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El complemento a mínimos de esas pensiones, que…                             | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Que el gasto sea alto o bajo «para…                                          | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten comparar, año a año, el…                                  | 91       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Esta tarjeta no muestra ningún acumulado de la…                              | 116      | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo propio: porcentaje de revalorización menos variación del…            | 53       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Una barra positiva indica que la revalorización aplicada…                    | 41       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La gráfica no suma los años ni calcula…                                      | 66       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Regla vigente de revalorización: se promedian 12 meses…                      | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Media de los IPC interanuales de los meses…                                  | 25       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Porcentaje con el que se revalorizaron las pensiones…                        | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Si la revalorización igualó al IPC en cada…                                  | 39       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El poder adquisitivo de una persona concreta depende…                        | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El acumulado de la revalorización frente al IPC:…                            | 54       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La norma que fija la revalorización de 2012…                                 | 55       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten ver cómo ha evolucionado el…                              | 79       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El indicador observado pasa de 2,77 en 1975…                                 | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Mide la fecundidad de cada año, no cuántas…                                  | 38       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cada serie usa edades de referencia y población…                             | 36       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La dependencia económica de los mayores del Ageing…                          | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La dependencia económica incorpora hipótesis de empleo; la…                  | 33       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El saldo migratorio exterior es otra de las…                                 | 55       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Número medio de hijos por mujer según las…                                   | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Población fuera de las edades de trabajo entre…                              | 33       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Relaciones entre población inactiva y empleada que publica…                  | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Que los nacimientos determinen por sí solos la…                              | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El efecto de una variación de la fecundidad…                                 | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los datos permiten ver cómo ha evolucionado el…                              | 68       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Un grupo de autores académicos (Garvey, Pérez-Salamero González,…            | 117      | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El indicador es el cociente entre los activos…                               | 66       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una sola fuente: las Principales Series del Ministerio…                      | 29       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El cociente pasa de 2,18 en 1982 a…                                          | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cociente entre los trabajadores afiliados a la Seguridad…                    | 77       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El numerador cuenta situaciones de alta que obligan…                         | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Afiliados en alta laboral y situaciones asimiladas de…                       | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La nota de la estadística de pensiones no…                                   | 39       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo propio con dos series publicadas por la…                             | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Afiliados a último día de diciembre. Trabajadores afiliados…                 | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Pensiones en vigor en enero. Pensiones contributivas en…                     | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cociente entre los activos y los pasivos del…                                | 37       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La cifra que da la tabla 7 del…                                              | 33       | dividir  | Frase de apertura o aviso a la vista; el detalle, plegado.                                 |
| Que el resultado de los autores valga para…                                  | 37       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Qué relación hay entre el cociente de afiliados…                             | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El artículo publicado de los mismos autores, que…                            | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las afirmaciones del catálogo, en su orden, cada…                            | 25       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Enlaces a las páginas donde ya está cada…                                    | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Revalorización frente al IPC año a año, con…                                 | 40       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Lo cotizado frente a lo cobrado: solo el…                                    | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Umbrales de pobreza, perímetros del gasto de Eurostat…                       | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |

### Financiación y déficit

| Bloque (primeras palabras)                                                           | Palabras | Decisión | Motivo                                                                                     |
| ------------------------------------------------------------------------------------ | -------- | -------- | ------------------------------------------------------------------------------------------ |
| De dónde sale el dinero de las pensiones,…                                           | 34       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cada gráfico lleva su tabla de datos y…                                              | 23       | quitar   | Introducción que repite lo que ya dice la página (fuente y tabla en cada gráfico).         |
| El Sistema de la Seguridad Social presenta su…                                       | 63       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La ejecución del presupuesto de la Seguridad Social…                                 | 46       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Esta web usa los derechos y las obligaciones…                                        | 52       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El gasto en pensiones responde a cuánto se…                                          | 46       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La ejecución del presupuesto de la Seguridad Social…                                 | 74       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Capítulos de operaciones no financieras de la clasificación…                         | 18       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2025, los ingresos no financieros reconocidos fueron…                             | 39       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los gastos incluyen las pensiones contributivas y también…                           | 36       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Importes en derechos reconocidos netos, no en caja.…                                 | 40       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Las cotizaciones sociales pasan 109.223 millones de euros…                           | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La gráfica muestra de dónde procede cada euro…                                       | 49       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| «Transferencias corrientes del Estado y organismos autónomos» es…                    | 89       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| No se incluyen Clases Pasivas ni pensiones no…                                       | 77       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El gasto en pensiones contributivas pasa 115.722 millones…                           | 49       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las obligaciones reconocidas son el gasto que la…                                    | 47       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| «Déficit de la Seguridad Social» puede referirse a…                                  | 54       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Diferencia entre los ingresos y los gastos no…                                       | 40       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cuenta como ingreso las transferencias del Estado y…                                 | 42       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Saldo no financiero. Saldo presupuestario no financiero del…                         | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Ingresos no financieros. Derechos reconocidos netos por operaciones…                 | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gastos no financieros. Obligaciones reconocidas por operaciones no…                  | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Diferencia entre el total de ingresos y el…                                          | 26       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Entre esas operaciones están los préstamos que la…                                   | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Ingresos totales. Total de derechos reconocidos netos, incluidos…                    | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gastos totales. Total de obligaciones reconocidas, incluidos los…                    | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Diferencia entre los ingresos y los gastos totales…                                  | 47       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Es el saldo de todo el subsector, no…                                                | 77       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Hasta 2002, las competencias de sanidad formaban parte…                              | 44       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los dos saldos presupuestarios son diferencias calculadas a…                         | 31       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2025, el saldo presupuestario no financiero es…                                   | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| En 2025, el saldo no financiero y el…                                                | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las tres cifras difieren porque no miden lo…                                         | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Antes del cambio de perímetro indicado en la…                                        | 24       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cada punto es la diferencia entre ingresos y…                                        | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Es una medida de un subsector concreto (fondos…                                      | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Resta al saldo presupuestario no financiero las transferencias…                      | 41       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Saldo menos transferencias. Saldo no financiero tras restar…                         | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Transferencias corrientes. Derechos reconocidos netos por transferencias corrientes… | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Advertencia: la resta quita también la financiación de…                              | 37       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| «Saldo menos transferencias (cálculo propio)» es: Saldo no…                          | 38       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La diferencia entre las dos barras de cada…                                          | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Esa transferencia financia partidas de distinta naturaleza y…                        | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La expresión «gastos impropios» no tiene una definición…                             | 74       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Es una estimación de 2020 de la AIReF…                                               | 75       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Para comparar el gasto en pensiones a lo…                                            | 67       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La referencia por defecto para el gasto contributivo…                                | 57       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cociente entre el gasto en pensiones de una…                                         | 52       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El resultado depende de qué prestaciones entren en…                                  | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto sobre el PIB. Gasto en pensiones de…                                           | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto en pensiones. Obligaciones reconocidas en el año…                              | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| PIB. Producto interior bruto a precios corrientes del…                               | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Suma de las obligaciones reconocidas por las pensiones…                              | 71       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Contabilidad presupuestaria: obligaciones reconocidas del ejercicio, no pagos…       | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Obligaciones reconocidas en el año por las pensiones…                                | 34       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El complemento a mínimos de esas pensiones, que…                                     | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto en prestaciones de protección social de la…                                    | 46       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los metadatos consultados no delimitan qué administraciones o…                       | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Suma de las funciones «vejez» y «supervivientes» de…                                 | 34       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los metadatos de la base de datos no…                                                | 50       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto público en pensiones que publica la OCDE…                                      | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los metadatos de la base de datos no…                                                | 52       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las líneas del gasto contributivo propio son cálculos…                               | 46       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2021, último año con todas las medidas,…                                          | 49       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las líneas difieren por el perímetro: qué prestaciones…                              | 83       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los saldos de esta página se calculan con…                                           | 84       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Ingresos y gastos no financieros del Sistema, en…                                    | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Ingresos por cotizaciones, transferencias del Estado y organismos…                   | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto en pensiones contributivas por clase, con el…                                  | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Saldo no financiero menos las transferencias corrientes del…                         | 27       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Gasto en pensiones sobre el PIB según varias…                                        | 25       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Desglose de las transferencias del Estado por finalidad…                             | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |

### La «hucha»

| Bloque (primeras palabras)                                                     | Palabras | Decisión | Motivo                                                                                     |
| ------------------------------------------------------------------------------ | -------- | -------- | ------------------------------------------------------------------------------------------ |
| El Fondo de Reserva de la Seguridad Social:…                                   | 51       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cada gráfico lleva su tabla de datos y…                                        | 17       | quitar   | Introducción que repite lo que ya dice la página (fuente y tabla en cada gráfico).         |
| Esta página describe cómo ha evolucionado el Fondo…                            | 18       | quitar   | Introducción que repite lo que ya dice la página (fuente y tabla en cada gráfico).         |
| Fondo que se constituye en la Tesorería General…                               | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La dotación del Fondo tiene tres componentes: los…                             | 85       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El valor del Fondo que muestra esta web…                                       | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Un fondo propio del Mecanismo de Equidad Intergeneracional:…                   | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor a fin de año a precio de…                                                | 23       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Según los datos, los excedentes de las entidades…                              | 57       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El valor pasa de 60.022 millones de euros…                                     | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El valor se registra a precio de adquisición,…                                 | 39       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Datos derivados: cada cifra anual es la diferencia…                            | 28       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La mayor disposición anual de la serie es…                                     | 33       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los años sin barra de disposiciones son años…                                  | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una forma de medir el tamaño del Fondo…                                        | 63       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Suma de las obligaciones reconocidas por las pensiones…                        | 71       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Contabilidad presupuestaria: obligaciones reconocidas del ejercicio, no pagos… | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo de esta web que expresa el valor…                                      | 70       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El resultado depende de la medida del gasto:…                                  | 33       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Fondo en meses de gasto. Número de meses…                                      | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor del Fondo. Valor del Fondo de Reserva…                                   | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto medio mensual. Gasto en pensiones contributivas del…                     | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Gasto anual. Gasto en pensiones contributivas del año,…                        | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Meses del periodo. Número de meses que tiene…                                  | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El Fondo se valora a precio de adquisición,…                                   | 31       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cálculos propios, con la fórmula de «Fondo en…                                 | 174      | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2010, con la liquidación del presupuesto (primer…                           | 66       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Un número de meses más bajo no dice…                                           | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La norma ha cambiado con el tiempo. La…                                        | 27       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La disposición de los activos del Fondo se…                                    | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| A partir de un año que fija el…                                                | 84       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Límite máximo del desembolso anual de cada año,…                               | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El límite parte del 0,10 % del PIB…                                            | 42       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Es un tope, no una previsión de uso:…                                          | 58       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Tres expresiones aparecen juntas en este debate y…                             | 27       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Son aportaciones del presupuesto del Estado al presupuesto…                    | 41       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El texto refundido de la Ley General de…                                       | 76       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Derechos reconocidos netos de la ejecución del presupuesto,…                   | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Son préstamos que el Estado concede a la…                                      | 81       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los concedidos con las leyes de presupuestos recientes…                        | 45       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los préstamos más antiguos no se han devuelto,…                                | 75       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| No hay una definición única en las fuentes…                                    | 89       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La tabla pone, para el mismo periodo, las…                                     | 52       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Lo que sí consta es que los dos…                                               | 52       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cifras del Tribunal de Cuentas para el último…                                 | 36       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La cifra que se usa aquí son los…                                              | 110      | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La ejecución del presupuesto de la Seguridad Social…                           | 46       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Esta web usa los derechos y las obligaciones…                                  | 52       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Ruptura de serie: hasta 2016 la cifra es…                                      | 82       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Definición: transferencias corrientes con origen en el Estado…                 | 130      | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Las transferencias pasan de 8.626 millones de euros…                           | 48       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El gráfico no separa las transferencias por finalidad…                         | 52       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Dato derivado: diferencia entre acumulados de la ejecución…                    | 40       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Entre 2018-T1 y 2026-T3 el trimestre con más…                                  | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El gráfico muestra cuándo se reconocen los derechos…                           | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Dato derivado: suma de las transferencias anuales del…                         | 55       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Contando desde 2010, la suma acumulada llega a…                                | 31       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La cifra final depende del año de inicio…                                      | 55       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Ni las liquidaciones ni la ejecución separan las…                              | 88       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Definición: la ejecución del presupuesto clasifica las transferencias…         | 56       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En la declaración de 2023, el total de…                                        | 52       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cada declaración cubre un periodo distinto y no…                               | 48       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Pendiente de datos: desglose anual de las transferencias…                      | 27       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Otra forma de situar el tamaño del Fondo…                                      | 71       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cálculo de esta web que expresa el valor…                                      | 77       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor del Fondo a precio de adquisición y…                                     | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Fondo en meses de transferencias. Número de meses…                             | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor del Fondo. Valor del Fondo de Reserva…                                   | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Transferencia media mensual. Transferencias del periodo divididas entre…       | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Transferencias del periodo. Transferencias corrientes del Estado y…            | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Meses del periodo. Número de meses que tiene…                                  | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los flujos trimestrales no son un dato publicado…                              | 78       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculos propios, con la fórmula de «Fondo en…                                 | 96       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2025 el valor del Fondo (14.070 millones…                                   | 85       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Es una comparación de tamaños en un año…                                       | 71       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Construcciones ilustrativas, no cifras oficiales. Ninguna es el…               | 24       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los préstamos del Estado, las transferencias del Estado…                       | 103      | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cálculo de esta web, sin equivalente oficial: resta…                           | 68       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Dos saldos de fin de año de fuentes…                                           | 25       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Fondo menos deuda. Valor del Fondo menos saldo…                                | 29       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Valor del Fondo. Valor del Fondo de Reserva…                                   | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Deuda. Saldo a fin de año de la…                                               | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Construcción propia, sin equivalente oficial. Resta dos saldos…                | 38       | dividir  | Frase de apertura o aviso a la vista; el detalle, plegado.                                 |
| En 2025, el Fondo (14.070 millones de euros)…                                  | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Qué es: la diferencia entre un activo y…                                       | 68       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo de esta web, sin equivalente oficial: suma,…                           | 75       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El resultado es siempre positivo y cambia con…                                 | 37       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Un saldo de fin de año y un…                                                   | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Deuda más transferencias acumuladas. Saldo de la deuda…                        | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Deuda. Saldo a fin de año de la…                                               | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Transferencias anuales. Transferencias corrientes del Estado y de…             | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Año que se suma. Cada año desde el…                                            | 17       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Año del resultado. Año al que se refiere…                                      | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El resultado depende del año en que se…                                        | 21       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Construcción propia, sin equivalente oficial. Suma un saldo…                   | 103      | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Con el inicio en 2010, en 2025 la…                                             | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Qué es: la deuda con el Estado y…                                              | 106      | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La serie del Banco de España es la…                                            | 51       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El saldo es la deuda del subsector Seguridad…                                  | 53       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El saldo pasa de 7.268 millones de euros…                                      | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La serie no distingue si una variación se…                                     | 53       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La declaración del Tribunal de Cuentas sobre la…                               | 109      | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El anexo no indica la fecha de concesión…                                      | 107      | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los préstamos por año son una serie derivada…                                  | 71       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Entre 2017 y 2024 el anexo de préstamos…                                       | 54       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| En los años de la liquidación con pasivos…                                     | 60       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los bloques agrupan los préstamos por su finalidad…                            | 62       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La tabla no dice si un préstamo se…                                            | 31       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| A fin de 2023, fecha de la declaración,…                                       | 81       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El Tribunal de Cuentas cifra el saldo de…                                      | 62       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La reserva patrimonial del balance (6.126 millones de…                         | 69       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Son medidas distintas de un mismo fondo: la…                                   | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Para el último ejercicio, la Seguridad Social publica…                         | 88       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Una liquidación y una ejecución que dan las…                                   | 69       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los derechos reconocidos del Mecanismo de Equidad Intergeneracional…           | 96       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La página «Proyecciones» muestra, en el bloque «Sistema…                       | 84       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Meses de gasto en pensiones que equivale el…                                   | 23       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Reglas de dotación y de disposición, con el…                                   | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| De dónde procede el dinero: transferencias del Estado,…                        | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Transferencias del Estado a la Seguridad Social por…                           | 37       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El Fondo de Reserva medido en meses o…                                         | 34       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Dos lecturas separadas: Fondo menos deuda, y deuda…                            | 40       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Contraste de la liquidación del último ejercicio con…                          | 36       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |

### Cotizantes y pensionistas

| Bloque (primeras palabras)                                         | Palabras | Decisión | Motivo                                                                                     |
| ------------------------------------------------------------------ | -------- | -------- | ------------------------------------------------------------------------------------------ |
| La relación entre quienes cotizan y quienes cobran…                | 31       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cada gráfico lleva su tabla de datos y…                            | 19       | quitar   | Introducción que repite lo que ya dice la página (fuente y tabla en cada gráfico).         |
| Esta página describe datos publicados: qué se mide,…               | 18       | quitar   | Introducción que repite lo que ya dice la página (fuente y tabla en cada gráfico).         |
| Los dos extremos de la relación son, por…                          | 57       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los regímenes mostrados no suman el total del…                     | 20       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cada línea cuenta las personas afiliadas en alta…                  | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Subir significa que había más personas en alta…                    | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La serie de pensiones de la fuente difiere…                        | 33       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Las pensiones pasan de 8.227.243 en 2006 a…                        | 26       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La distancia entre las dos líneas son las…                         | 37       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las pensiones de jubilación pasan de 4.991.011 en…                 | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cada clase tiene sus propias reglas y su…                          | 36       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo propio (índice base cien en 2006) a…                       | 18       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Con el año 2006 igual a cien, al…                                  | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Un índice permite comparar ritmos de crecimiento aunque…           | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La pensión media es el importe mensual medio…                      | 71       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La pensión media del total del sistema pasa…                       | 48       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Elegir un deflactor u otro cambia el resultado:…                   | 70       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Es una media por pensión, no por pensionista:…                     | 20       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Mezcla regímenes cuyas pensiones medias tienen niveles distintos,… | 20       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| No es la pensión media de las altas…                               | 20       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Tiene efecto composición: cada año entran pensiones nuevas…        | 82       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| La relación entre afiliados y pensiones se calcula…                | 90       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Número de afiliados (numerador) dividido entre el de…              | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una situación de alta en la Seguridad Social…                      | 43       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La marca «Misma fecha de referencia (fechas contiguas)»…           | 85       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los afiliados son los de los regímenes de…                         | 76       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| No se muestra la definición con cotizantes efectivos…              | 38       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En el último año las tres definiciones dan…                        | 31       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las diferencias entre líneas proceden solo de la…                  | 38       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| En el último año las definiciones con serie…                       | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Para la misma fecha hay más afiliados por…                         | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las series de la Seguridad Social del apartado…                    | 69       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Dato derivado. Las dos series son de la…                           | 49       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El cociente pasa de 2,18 en 1982 a…                                | 27       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El numerador cuenta situaciones de alta, no personas…              | 41       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La serie de pensiones de cada año es…                              | 44       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Contraste con la Seguridad Social: los afiliados de…               | 72       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cociente entre los trabajadores afiliados a la Seguridad…          | 77       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El numerador cuenta situaciones de alta que obligan…               | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Afiliados en alta laboral y situaciones asimiladas de…             | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La nota de la estadística de pensiones no…                         | 39       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo propio con dos series publicadas por la…                   | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Afiliados a último día de diciembre. Trabajadores afiliados…       | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Pensiones en vigor en enero. Pensiones contributivas en…           | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La Seguridad Social publica los afiliados medios de…               | 56       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Afiliados medios: situaciones de alta, no personas ni…             | 25       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Entre 2012 y 2025, los afiliados medios de…                        | 42       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cada par de barras reparte la variación del…                       | 43       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Variación de un año a otro de los…                                 | 54       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los afiliados medios cuentan situaciones de alta, no…              | 51       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Otros cortes de la afiliación (edad, sexo, régimen…                | 24       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La variación de los afiliados de cada grupo…                       | 55       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Los afiliados de un grupo son su población…                        | 74       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La tasa combina dos fuentes con definiciones distintas:…           | 80       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La edad: la población es de todas las…                             | 23       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las fuentes consultadas no publican la población con…              | 16       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo propio con datos de dos fuentes (Seguridad…                | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Variación de los afiliados. Afiliados medios del año…              | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Variación de la población. Población del grupo a…                  | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Tasa media. Media de la tasa de afiliación…                        | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Variación de la tasa. Tasa de afiliación del…                      | 18       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los afiliados de este apartado no son cotizantes…                  | 66       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El portal de la Seguridad Social publica la…                       | 44       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En octubre de 2026 hay 4.982.524 pensiones de…                     | 39       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una pensión pertenece a la persona que la…                         | 46       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La pensión media de esta clase es de…                              | 23       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Las diferencias entre sexos y edades recogen carreras…             | 28       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Hay un número pequeño de afiliados sin sexo…                       | 30       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cada punto es el número de personas afiliadas…                     | 43       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La edad de los afiliados no determina cuándo…                      | 26       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| «Ambos sexos» puede ser algo mayor que la…                         | 24       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| El número de pensiones en vigor cambia cada…                       | 44       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2025 hubo 629.003 altas y 455.090 bajas…                        | 26       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Una alta es una pensión nueva, no necesariamente…                  | 38       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La edad media de las altas de jubilación…                          | 36       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Cada año entran en el sistema pensiones nuevas…                    | 50       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| En 2025, la pensión media de las altas…                            | 32       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| El cociente compara las pensiones que entran con…                  | 43       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Los importes están en euros corrientes de cada…                    | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cociente entre la pensión media de las pensiones…                  | 81       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Compara dos grupos distintos de pensiones en un…                   | 69       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| La fuente publica el importe medio de las…                         | 35       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cálculo propio con el número y el importe…                         | 26       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Cociente de sustitución. Pensión media de las altas…               | 23       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Pensión media de las altas. Importe medio mensual…                 | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Pensión media de las bajas. Importe medio mensual…                 | 21       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Relación entre afiliados y pensiones, y entre afiliados…           | 36       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Pensión media por clase, en euros corrientes y…                    | 22       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Afiliados por pensión con la serie larga de…                       | 20       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Afiliados por nacionalidad, aportación de cada grupo a…            | 30       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |
| Efecto sustitución: pensión media de las altas frente…             | 29       | mantener | Imprescindible para leer el dato: frase de apertura, aviso corto, atribución o dato.       |
| Por qué la ratio por sí sola no…                                   | 19       | plegar   | Apoyo no imprescindible en la primera lectura (definición, «Cómo leerlo», nota o detalle). |

## Segunda tanda: medidas por tipo de texto

Desde esta tanda `scripts/medir-textos.ts` separa las palabras visibles de `<main>` en **lectura**
(texto que se lee de corrido: párrafos, notas, leads, avisos y listas), **tablas** (celdas,
cabeceras y pies de tabla) y **etiquetas** (títulos y ejes de gráficos, rótulos de controles y
resúmenes de desplegables); la columna «interfaz» (botones, índices, enlaces) no se suma a la
lectura. La columna «Palabras» de la tabla de arriba es la suma de todas, por eso la primera tanda
parecía quitar más prosa de la que quitó: en las cuatro primeras páginas, entre el 21 % y el 48 %
de las palabras visibles que quedan son tablas y etiquetas, no explicación. Antes = `main` en
`1e3b56a` (primera tanda fusionada); después = esta rama. Se cuenta solo lo visible: lo plegado no
entra (Chromium devuelve rectángulos para los hijos de un `<details>` cerrado, de modo que se
excluye por ancestro).

### Segunda pasada sobre las cuatro primeras páginas (1360 px)

Los diez bloques visibles más largos de cada página, clasificados:

| Página                    | Qué domina el texto visible                                                                                                                                                                                   | Resultado de la pasada                                                                                                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mitos y realidades        | Tablas de datos (siete de los diez bloques más largos) y, en lectura, el resumen de cada tarjeta (534 palabras) y la primera frase de las notas de gráfico (478): son los avisos que evitan una mala lectura. | Sin cambios: lo que queda es lo imprescindible.                                                                                                                                                                          |
| Financiación y déficit    | Etiquetas de gráfico (la leyenda de los saldos) y los avisos de ruptura de serie y de perímetro.                                                                                                              | Sin cambios.                                                                                                                                                                                                             |
| La «hucha»                | Tablas desplazables (seis de los diez) y los avisos de ruptura de serie.                                                                                                                                      | Aviso de la transferencia reducido a la frase que evita la mala lectura, con el resto en «Más detalle»; pie de la finalidad con el resto en «Notas sobre los datos»; lead más corto (lectura de 1.873 a 1.621 palabras). |
| Cotizantes y pensionistas | La tabla de definiciones de la relación (273 palabras) y las notas en JSX que no se dividían.                                                                                                                 | Notas JSX divididas (cambio común, véase abajo), nota al margen y párrafo de la pensión media con el resto en «Más detalle» (lectura de 1.561 a 1.480).                                                                  |

### Cambio común que afecta a las cuatro

`Chart` y `DataTable` solo dividían las notas y pies que eran cadenas; las que eran JSX con texto
plano (la mayoría de las de «Hucha» y «Cotizantes») se mostraban enteras. `textoPlanoDeNota`
(`src/components/textoNota.ts`) las aplana y se dividen igual; si la nota lleva otros elementos
(enlaces, `<strong>`) no se divide. `frasesVisiblesNota` permite que la nota de `GraficoProyeccion`
mantenga a la vista dos frases (el aviso fijo de proyección y el primer aviso de la nota propia). El
nuevo `TextoDividido` aplica el mismo criterio a los párrafos de explicación de más de 28 palabras:
quedan a la vista las primeras frases hasta 14 palabras y las que empiezan por «Ruptura de serie»,
«No es» o «No son»; el resto va a «Más detalle». Dentro de un desplegable no se divide.

### Lectura, tablas, etiquetas y alto por página, antes → después

1360 px:

| Página                    | Lectura        | Tablas        | Etiquetas | Alto (px)       | Bloques plegados |
| ------------------------- | -------------- | ------------- | --------- | --------------- | ---------------- |
| Portada                   | 608 → 546      | 0 → 0         | 0 → 0     | 2.570 → 2.486   | 0 → 0            |
| Tu pensión                | 2.907 → 2.545  | 0 → 0         | 0 → 0     | 9.370 → 8.900   | 0 → 3            |
| Tipos de pensión          | 2.761 → 1.639  | 2.058 → 2.058 | 0 → 0     | 23.250 → 22.122 | 5 → 26           |
| Cómo se calcula           | 12.318 → 6.029 | 3.123 → 2.357 | 149 → 149 | 53.724 → 39.170 | 33 → 86          |
| Reformas                  | 13.750 → 2.656 | 1.412 → 0     | 70 → 70   | 58.143 → 19.860 | 27 → 52          |
| Financiación y déficit    | 699 → 699      | 28 → 28       | 189 → 189 | 7.858 → 7.858   | 21 → 21          |
| La «hucha»                | 1.873 → 1.621  | 1.678 → 1.678 | 375 → 375 | 22.448 → 22.305 | 55 → 57          |
| Cotizantes y pensionistas | 1.561 → 1.480  | 551 → 551     | 390 → 390 | 19.589 → 19.574 | 49 → 51          |
| Proyecciones              | 4.186 → 3.514  | 764 → 764     | 597 → 597 | 30.247 → 30.013 | 64 → 82          |
| Otros sistemas            | 3.372 → 2.837  | 3.343 → 3.343 | 175 → 175 | 28.445 → 27.770 | 27 → 32          |
| Mitos y realidades        | 2.532 → 2.532  | 1.057 → 1.057 | 611 → 611 | 30.632 → 30.632 | 81 → 81          |
| Escala del gasto          | 516 → 320      | 114 → 114     | 0 → 0     | 3.299 → 3.085   | 2 → 5            |
| Metodología               | 5.061 → 2.681  | 3.647 → 3.647 | 0 → 0     | 37.916 → 31.363 | 11 → 45          |
| Fuentes                   | 9.561 → 9.544  | 0 → 0         | 0 → 0     | 52.289 → 52.289 | 0 → 0            |

390 px:

| Página                    | Lectura        | Tablas        | Etiquetas | Alto (px)       | Bloques plegados |
| ------------------------- | -------------- | ------------- | --------- | --------------- | ---------------- |
| Portada                   | 608 → 546      | 0 → 0         | 0 → 0     | 3.926 → 3.737   | 0 → 0            |
| Tu pensión                | 2.907 → 2.545  | 0 → 0         | 0 → 0     | 14.063 → 13.125 | 0 → 3            |
| Tipos de pensión          | 2.738 → 1.616  | 2.058 → 2.058 | 0 → 0     | 32.399 → 29.566 | 5 → 26           |
| Cómo se calcula           | 12.227 → 5.938 | 3.123 → 2.357 | 103 → 103 | 79.315 → 52.636 | 33 → 86          |
| Reformas                  | 13.734 → 2.640 | 1.412 → 0     | 59 → 59   | 79.751 → 24.158 | 27 → 52          |
| Financiación y déficit    | 665 → 665      | 28 → 28       | 180 → 180 | 9.235 → 9.235   | 21 → 21          |
| La «hucha»                | 1.773 → 1.521  | 1.678 → 1.678 | 330 → 330 | 30.371 → 29.924 | 55 → 57          |
| Cotizantes y pensionistas | 1.499 → 1.418  | 551 → 551     | 325 → 325 | 22.088 → 21.965 | 49 → 51          |
| Proyecciones              | 4.159 → 3.487  | 764 → 764     | 514 → 514 | 38.099 → 36.873 | 64 → 82          |
| Otros sistemas            | 3.306 → 2.771  | 3.343 → 3.343 | 167 → 167 | 38.881 → 37.248 | 27 → 32          |
| Mitos y realidades        | 2.425 → 2.425  | 1.057 → 1.057 | 536 → 536 | 36.216 → 36.216 | 81 → 81          |
| Escala del gasto          | 516 → 320      | 114 → 114     | 0 → 0     | 4.466 → 3.888   | 2 → 5            |
| Metodología               | 4.950 → 2.570  | 3.647 → 3.647 | 0 → 0     | 56.370 → 45.676 | 11 → 45          |
| Fuentes                   | 9.456 → 9.439  | 0 → 0         | 0 → 0     | 73.955 → 73.916 | 0 → 0            |

«Bloques plegados» es el número de `<details>` de la página. «Fuentes» no cambia: es un catálogo
(un enlace y dos rótulos por fuente), no prosa; solo pierde la segunda frase de la nota al margen.
«Financiación y déficit» y «Mitos y realidades» no cambian en la segunda pasada. «Histórico» no es
una ruta: sus componentes compartidos (`BloqueDefiniciones`, `ContenidoPagina`, `hist-aviso`) ya
estaban tratados en la primera tanda; `BloqueDefiniciones` deja de abrir un desplegable dentro de
otro.

### Qué se plegó o quitó, por página

- **Otros sistemas.** Introducciones de los apartados de gasto, edad, reposición y estructura
  reducidas a lo imprescindible, con el resto en «Más detalle» (queda íntegra a la vista la frase
  que distingue las medidas de la OCDE y de Eurostat, que comprueba `r10.test.tsx`).
- **Cómo se calcula.** Ejemplos cerrados por defecto (ninguno abierto), «Qué no calcula» y
  modalidades con la primera frase a la vista, tablas de efecto con el pie dividido, lecturas
  decididas con opciones y efecto en «Más detalle». Las lecturas pendientes y provisionales se
  muestran enteras, con sus motivos tal como están (véase «Casos dudosos» en `DECISIONES.md`).
- **Tipos de pensión.** Cada ficha: lo que es, requisitos y fórmula a la vista; duración,
  compatibilidades y límites en «Más detalle».
- **Reformas.** En cada ficha solo quedan la norma (rango, fechas), el resumen de «Qué cambia» y la
  fuente; el detalle de cambios, valores antes y después, calendario y enlaces va en «Más detalle».
  Se quitan la nota al margen y el párrafo sobre el orden de las fichas (redundantes con el índice).
- **Proyecciones.** Sesenta párrafos pasan a `TextoDividido`; la introducción se reduce.
- **Escala del gasto.** Lead y notas de lectura: queda a la vista la nota de magnitud y la de que
  numerador y denominador no son el mismo gasto; el resto, en «Más detalle».
- **Tu pensión** (solo textos de apoyo, sin tocar el flujo): introducción del panel de supuestos,
  textos de ayuda y enlace compartible con el resto plegado.
- **Metodología.** Veintitrés párrafos con `TextoDividido`; «Dónde consta» de cada apartado y las
  hipótesis, fiabilidad y límites de cada modelo, en «Más detalle»; la nota al margen queda en una
  frase.
- **Fuentes.** La nota al margen deja la frase sobre cómo se genera la lista.

## Tercera tanda: Fuentes, Reformas, Proyecciones y Cómo se calcula

Medidas con `scripts/medir-textos.ts` sobre `main` en 2fd9758 («antes») y sobre la rama `fase/rt-texto-minimo-3` («después»), con el mismo método que las tandas anteriores.

1360 px:

| Página          | Lectura     | Tablas      | Etiquetas | Alto (px)       | Bloques plegados |
| --------------- | ----------- | ----------- | --------- | --------------- | ---------------- |
| Fuentes         | 9544 → 234  | 0 → 0       | 0 → 0     | 52.289 → 3689   | 0 → 20           |
| Proyecciones    | 3514 → 3404 | 764 → 764   | 597 → 597 | 30.013 → 29.893 | 82 → 84          |
| Cómo se calcula | 6029 → 5911 | 2357 → 2357 | 149 → 149 | 39.170 → 39.079 | 86 → 86          |
| Reformas        | 2656 → 2656 | 0 → 0       | 70 → 70   | 19.860 → 19.860 | 52 → 52          |

390 px:

| Página          | Lectura     | Tablas      | Etiquetas | Alto (px)       | Bloques plegados |
| --------------- | ----------- | ----------- | --------- | --------------- | ---------------- |
| Fuentes         | 9439 → 129  | 0 → 0       | 0 → 0     | 73.916 → 4274   | 0 → 20           |
| Proyecciones    | 3487 → 3377 | 764 → 764   | 514 → 514 | 36.873 → 36.597 | 82 → 84          |
| Cómo se calcula | 5938 → 5820 | 2357 → 2357 | 103 → 103 | 52.636 → 52.454 | 86 → 86          |
| Reformas        | 2640 → 2640 | 0 → 0       | 59 → 59   | 24.158 → 24.158 | 52 → 52          |

«Fuentes»: 1.958 bloques de texto visibles → 25 (un desplegable cerrado por organismo; los 20 organismos agrupan 278 enlaces de fuentes y 1.064 enlaces a las páginas donde se usan; comprobado con Playwright que la lista de enlaces, su orden y los 20 encabezados con su ancla son idénticos antes y después). «Reformas» no cambia respecto de la segunda tanda.

### Reformas: comprobación de tablas

La medida de la segunda tanda pasó de 1.412 a 0 palabras de tablas visibles porque las tablas de cada ficha están dentro de «Más detalle» (cerrado). Comprobado con Playwright sobre la compilación de la segunda tanda (fa0fbfd) y la actual, con todos los desplegables abiertos: 19 tablas, 206 filas, 644 celdas, 257 `th` con `scope`, 19 con nombre accesible (título), 82 líneas de fuente y el mismo texto de tabla (8.589 caracteres) en las dos. No se perdió ninguna fila ni columna.

### Diez bloques visibles más largos en el estado inicial (1360 y 390 px, misma lista)

**Cómo se calcula** (todos tablas accesibles, salvo lo indicado): efecto de los meses (479 palabras), parámetros vigentes de jubilación (318), de incapacidad permanente (245), de viudedad (212) y de orfandad (212), requisitos de cinco modalidades (214, 212, 139, 115, 115). Los diez son tablas de datos necesarias. La lectura (5.911 palabras) se reparte en unos 370 bloques cortos: pasos del cálculo (ya con la primera frase a la vista), lecturas de interpretación (estado, motivo y opciones, que no se tocan) y descripciones de modalidades.

**Proyecciones**: tabla de sensibilidades (243), definición de las tres medidas de saldo (119), escenarios (111), resultado por escenario (110), definición del modelo frente al histórico (70), y cinco párrafos de prosa de 70–87 palabras (candidatos a explicar la diferencia con el Ageing Report, aviso del cambio de definición del PIB, saldo, Fondo de Reserva). Dominan gráficos (597 palabras de etiquetas), tablas (764) y controles (692).

### Qué se cambió y qué se dejó

- **Fuentes.** Un `<details>` por organismo, cerrado; el `<h2>` con el ancla va dentro del `summary` y junto a él el número de fuentes. Un enlace a un ancla (índice «Organismos», `?organismo=`) abre el desplegable (`irAEncabezado`). El enlace compartible pasa al interior del desplegable. La apertura se reduce a una línea.
- **Cómo se calcula.** La descripción de «Quién puede acogerse» de cada modalidad pasa a `TextoDividido`. Las notas «Definición:» de los gráficos de coeficientes pasan a texto plano (la lista de tramos era un componente y bloqueaba el pliegue): se ve la primera frase y el resto va a «Notas sobre los datos».
- **Proyecciones.** En el Fondo de Reserva, la frase que remite a «Hucha» va a «Más detalle» y la descripción de la valoración deja visible solo su primera frase; en «Saldos», la frase sobre la calibración del saldo va a «Más detalle». Quedan visibles el aviso del PIB, los candidatos no verificados, las descripciones de cada modelo (una sola frase larga) y las frases de datos.
- **No se tocó:** los motivos de las lecturas abiertas, las tablas, los gráficos y los controles.
