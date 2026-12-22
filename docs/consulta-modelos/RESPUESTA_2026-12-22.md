# Respuesta del chat de modelos (22-12-2026)

Responde a `claude/CONSULTA_MODELOS_2026-12-22.md`, sobre `main` en `6758aa3`. Los ficheros completos están en `modelos_cambios_2026-12-22.zip`, con las mismas rutas que el repositorio.

| Punto    | Respuesta                                                                                             |
| -------- | ----------------------------------------------------------------------------------------------------- |
| 1. M4    | **CAMBIAR**: medida nueva, «saldo contributivo». El aumento hasta 2050 pasa de 5,20 a **5,34 puntos** |
| 2. M5 v2 | **CAMBIAR**: tabla de la DT 39.ª.4 y, además, la base máxima después de 2050. M4 y M6 no cambian      |
| 3. M7    | **CAMBIAR** las tres pruebas. No queda ningún fallo esperado y ningún resultado cambia                |

Pruebas en Python: M4, 29 pasan; M5 y M6, 53 pasan y una omitida; M7, 746 pasan. En la web, 103 pasan (contraste con M5, escenarios de M4 y M7). No se ha ejecutado la suite completa de la web.

## 1. M4: CAMBIAR

**La comparación actual mezcla perímetros.** Cuenta todas las cotizaciones, también las que pagan bajas y el MEI, pero solo el gasto en pensiones. La resta está bien hecha; el nivel (−0,34 % del PIB en 2025) no dice si las cotizaciones pagan lo que financian.

**No hay que repartir las cotizaciones.** Ninguna norma fija qué parte va a pensiones (respuesta actuarial A1). Es mejor sumar al gasto lo que esas cotizaciones también pagan:

saldo contributivo = cotizaciones sin MEI ni cese de actividad − pensiones contributivas − demás prestaciones contributivas sin cese de actividad

Es el perímetro de la brecha contributiva de la web, sin Clases Pasivas. En 2025 cuadra:

| 2025                                        | M€     | % del PIB |
| ------------------------------------------- | ------ | --------- |
| Seguridad Social (saldo contributivo de M4) | 34.831 | 2,06      |
| Clases Pasivas                              | 22.675 | 1,34      |
| Brecha contributiva de la web               | 57.506 | 3,40      |

**Proyección.** Las cotizaciones, con la masa de bases de M2. Las demás prestaciones contributivas, constantes en % del PIB (1,41 %), como el resto de gastos.

| % del PIB, escenario base              | 2025  | 2026  | 2035  | 2040  | 2050  | Aumento 2025-2050 |
| -------------------------------------- | ----- | ----- | ----- | ----- | ----- | ----------------- |
| Saldo contributivo (nuevo)             | −2,06 | −2,26 | −4,13 | −5,48 | −7,40 | **5,34**          |
| Cotizaciones − pensiones (se conserva) | −0,34 | −0,51 | −2,26 | −3,61 | −5,53 | 5,20              |

**¿Se sostiene el «+5,20»?** Sí con su definición, pero cuenta como ingreso la subida del MEI (0,15 puntos), que va al Fondo de Reserva. Para la portada, usar 5,34. Casi todo es gasto en pensiones (del 10,8 % al 16,1 % del PIB); las cotizaciones con derecho siguen en el 10,1 %.

**Rango por escenario:** 3,47 puntos con salarios reales al 2 %; 7,62 con salarios reales sin crecer.

**Qué cambia en lo publicado.** Ninguna cifra existente de M4: las columnas anteriores son idénticas. Se añaden cuatro al final: `cotizaciones_con_derecho`, `otras_prestaciones_contributivas`, `saldo_contributivo` y `saldo_contributivo_pct_pib`. En la web cambia la portada: de 5,20 a 5,34, en la cifra y en la conclusión.

**Texto propuesto para la portada:** «5,34 puntos del PIB más en 2050 que en 2025 es lo que la proyección de la web, con la ley actual, añade a la diferencia entre las prestaciones contributivas de la Seguridad Social y las cotizaciones que las pagan (sin Clases Pasivas; cálculo de la web, modelo M4).» Ya se puede mostrar también el nivel: del 2,06 % al 7,40 % del PIB.

**Límites que quedan (FALTA DATO):**

- **Cuota de solidaridad.** Está en la ley y sube hasta 2045, pero M4 no la proyecta, así que el aumento sale algo alto. Falta la distribución de salarios por encima de la base máxima. Dónde: Muestra Continua de Vidas Laborales con datos fiscales, o Agencia Tributaria.
- **Incapacidad temporal.** Pasó del 6,5 % de las cotizaciones en 2018 al 10,4 % en 2025. Con el % del PIB constante, el aumento saldría bajo si sigue esa tendencia.
- **Clases Pasivas.** M4 no la proyecta. Por eso no se debe sumar 5,34 al 3,40 % de la brecha total.

## 2. M5 v2: CAMBIAR (v2.1)

**Se corrige.** De 2051 a 2065, M5 aplica la tabla de la DT 39.ª.4 como incremento total acumulado, la lectura de A11; después, solo el IPC. Hasta 2050 los incrementos suman 2,99 puntos (26 × 0,115), que enlazan con el 3,2 de 2051.

**Había un segundo fallo que la consulta no recoge.** M5 v2 también seguía sumando 1,2 puntos a la base máxima después de 2050, y la DT 38.ª los limita a 2050. No se veía en la pensión porque estaba topada, pero sí en la base reguladora (salario relativo 3: 12.486 €/mes frente a 11.819 del motor). Corregido.

**Resultado:** M5 y el motor coinciden en los cuatro casos de 2066, con y sin topes (diferencia relativa máxima de 6·10⁻¹⁵).

| Resultado de M5                                                                   | Antes   | Ahora   |
| --------------------------------------------------------------------------------- | ------- | ------- |
| Pensión máxima de 2055 (€/año)                                                    | 86.300  | 87.907  |
| Pensión máxima de 2060                                                            | 95.821  | 102.300 |
| Pensión máxima de 2066                                                            | 108.642 | 124.324 |
| Reposición, salario relativo 1,5, jubilación en 2066                              | 70,4 %  | 80,6 %  |
| Reposición, salario relativo 3, jubilación en 2066                                | 35,2 %  | 40,3 %  |
| Contraste OCDE 2067, doble del salario medio, g = 1,25 % (la OCDE publica 49,9 %) | 47,1 %  | 53,8 %  |
| Contraste OCDE 2067, salario medio, g = 2 %                                       | 68,6 %  | 74,4 %  |

En el contraste con la OCDE, la diferencia del doble del salario medio cambia de signo: de −2,8 a +3,9 puntos. No se ajusta M5 para acercarlo.

**No cambian:** los 51 casos de oro (todos hasta 2050), M4 (solo llega a 2050), M6 (no tiene topes) ni los resultados de M7 y M7b (usan el motor).

`m5_v1.py` conserva los dos fallos. M4 lo usa todavía, sin efecto hasta 2050; si M4 se amplía a 2076, hay que enlazarlo antes con v2.1. Con v2.1, el resultado de M4 en 2050 es el mismo.

## 3. M7: CAMBIAR las tres pruebas

**`EX-PM70S` y `EX-PM70D`: tolerancia de 2·10⁻³ y una prueba exacta nueva.**

- El Excel guarda el factor g de mujeres. Con él, capital × g reproduce sus pensiones a 60, 65 y 70 años con 10⁻¹² (a los 70, descontando el error de la fila 39). La fórmula queda comprobada sin la tabla.
- Lo que falta comparar es la tabla. En hombres, donde sí hay dos ediciones, el cambio mueve la pensión entre 2,6·10⁻³ y 5,0·10⁻³. En mujeres, entre 0,75·10⁻³ y 1,3·10⁻³. El límite de 1·10⁻³ lo fijé sin ese dato y era demasiado estrecho.
- La tabla de mujeres no se puede sacar del Excel: el vínculo externo no guarda valores.

**`test_a65_implicitos_mujeres` (cuartil alto): el valor esperado es 20,7314.** El 20,7315 es un error mío de doble redondeo (20,7314496 → 20,73145 → 20,7315). No sale de ninguna P sin redondear de la hoja del autor: esa explicación del repositorio hay que quitarla.

## Para Claude Code

1. Copiar los ficheros del zip en sus rutas.
2. Añadir las cuatro columnas de M4 al final de `_M4['columnas']` en `scripts/etl/modelos_salidas.py`, actualizar las huellas y los LEEME de `data-raw/modelos-salidas/m4` y regenerar `data/proyecciones/m4-*.json`.
3. Portada: leer `saldo_contributivo_pct_pib` en lugar de `saldo_cot_pens_pct_pib` y aplicar el texto del punto 1.
4. Proyecciones: poner el saldo contributivo como primera medida y dejar «cotizaciones menos pensiones» para el contraste con el Ageing Report.
5. Ejecutar `python m7b_cohorte2001.py` para regenerar `LEEME_m7b.txt`. Solo deben cambiar ese fichero y `m7b_concordancia_m5.csv`.
6. Corregir la explicación del 20,7315 y de los fallos esperados en `docs/PENDIENTE_DATOS.md` y `docs/DISCREPANCIAS.md`, y la de la concordancia con M5 en `docs/DECISIONES.md`.

## Para el chat actuarial

- Confirmar el perímetro del saldo contributivo: MEI y cese de actividad fuera, incapacidad temporal y resto de prestaciones dentro. Es el mismo que el del punto 6 de su consulta.
