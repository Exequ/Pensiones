# Casos de oro del motor de jubilación (construidos a mano)

Fase 2-A. Seis casos (más los casos 7 a 13, añadidos después) con cuentas que se pueden repetir con una calculadora a partir del texto de la ley y de los datos de `/data` citados. Están en `src/engine/jubilacion/casos-oro-motor.test.ts`. Todos usan bases **constantes y sin actualizar** (para que la cuenta sea de cabeza) y el IPC del escenario (2 %) solo para los años sin dato (2027 en adelante). Se apaga la opción de 25 años salvo que se diga lo contrario. Las cifras de los casos son de **prueba, ficticias**: no son datos de ninguna persona.

Datos de `/data` que usan (referencias `data/parametros/fichero.json#id`):

| Dato                                       | Valor                                         | Referencia                                                                   |
| ------------------------------------------ | --------------------------------------------- | ---------------------------------------------------------------------------- |
| Periodo de cómputo 2030                    | 320 meses                                     | `periodo-calculo-base-reguladora#2037` (rige «a partir de 2037»; 2030 = 320) |
| Divisor 2030                               | 361,67 (310 bases)                            | `divisor-base-reguladora#2030`                                               |
| Divisor 2031                               | 364 (312 bases)                               | `divisor-base-reguladora#2031`                                               |
| Escala desde 2027                          | 50 % + 0,19 % × 248 meses + 0,18 % × 16 meses | `escala-jubilacion-tramos#2027-*`                                            |
| Edad con carrera larga                     | 65 años (780 meses) con 462 meses desde 2027  | `jubilacion-edad-65`, `carrera-jubilacion-65#2027`                           |
| Pensión máxima 2026                        | 3.359,60 €/mes (14 pagas)                     | `pension-maxima#2026`; DT 39.ª: `pension-maxima-incremento-futuro` (0,115)   |
| Mínima 2026 (jub. 65, sin cónyuge a cargo) | 13.106,80 €/año                               | `pension-minima-jubilacion#2026-jub65-unipersonal`                           |

## 1 · Jubilación ordinaria con carrera completa

Nacida el 1-1-1965, se jubila el 1-1-2030 a los 65 años; 43 años cotizados (1-1987 a 12-2029, 516 meses) a 2.500 €/mes.

1. **Edad**: 780 meses cumplidos; con 516 ≥ 462 meses la edad exigida es de 65 años. Cumple. Carencia: 516 ≥ 180. Periodo previo: 180 meses en la ventana ≥ 24.
2. **Base reguladora** (DT 40.ª, 2030): se toman las 310 mejores bases de las 320 anteriores al mes previo (todas valen 2.500) y se dividen entre 361,67: `310 × 2.500 / 361,67 = 775.000 / 361,67 =` **2.142,84 €**.
3. **Porcentaje**: 516 meses ≥ 444 (180 + 248 + 16): 100 %.
4. **Pensión**: 2.142,84 € por paga, **29.999,72 € al año** (14 pagas). Menor que la máxima (3.652,97) y mayor que la mínima (1.013,37): contributiva.

## 2 · Jubilación anticipada voluntaria (12 meses)

Nacida el 1-1-1966, se jubila el 1-1-2030 a los 64 años; 42 años cotizados (504 meses) a 2.500 €/mes.

1. **Edad legal**: con la cotización proyectada hasta los 65 años (504 + 12 = 516 ≥ 462) es de 65 años: 1-1-2031. Anticipación: **12 meses** (máximo 24, art. 208.1.a).
2. **Cotización efectiva**: 504 ≥ 420 meses (35 años, art. 208.1.b).
3. **Base reguladora y porcentaje**: igual que el caso 1 (2.142,84 €; 100 %).
4. **Coeficiente** (art. 208.2): 504 meses está en el tramo «41 años y 6 meses a menos de 44 años y 6 meses» (498 ≤ 504 < 534); 12 meses de anticipación → **5,00 %** (`jubilacion-coeficientes-voluntaria#t3-12`).
5. **Pensión**: `2.142,84 × (1 − 0,05) =` **2.035,70 €** por paga, 28.499,74 € al año.
6. **Requisito del art. 208.1.c**: 28.499,74 > mínima de 2030 a los 65 años (13.106,80 × 1,02⁴ = 14.187,22). Cumple.

## 3 · Jubilación anticipada involuntaria (24 meses)

Nacida el 1-1-1967, se jubila el 1-1-2030 a los 63 años; 41 años cotizados (492 meses) a 2.500 €/mes.

1. **Anticipación**: 24 meses (máximo 48, art. 207.1.a). Cotización efectiva: 492 ≥ 396.
2. **Coeficiente** (art. 207.2): 492 meses está en el tramo «38 años y 6 meses a menos de 41 años y 6 meses» (462 ≤ 492 < 498); 24 meses → **14,00 %** (`jubilacion-coeficientes-involuntaria#t2-24`).
3. **Pensión**: `2.142,84 × (1 − 0,14) =` **1.842,84 €** por paga.
4. **Tope** (art. 210.4): la pensión máxima de 2030 reducida un 0,50 % por trimestre de anticipación (8 trimestres → 4 %): no se alcanza.

## 4 · Jubilación demorada (dos años)

Nacida el 1-1-1964: cumple 65 años el 1-1-2029 con 516 meses cotizados (1-1986 a 12-2028), así que esa es su edad ordinaria. Sigue cotizando dos años más (hasta 12-2030, 540 meses en total, 2.500 €/mes) y se jubila el 1-1-2031.

1. **Base reguladora** (2031: 312 mejores bases de 324 meses entre 364): `312 × 2.500 / 364 =` **2.142,86 €**.
2. **Porcentaje**: 100 % por 540 meses. **Porcentaje adicional** (art. 210.2.a): 2 años completos × 4 % = **8 %**. Total 108 %.
3. **Pensión**: `2.142,86 × 1,08 =` **2.314,29 €** por paga, 32.400,00 € al año. No alcanza la máxima de 2031.
4. **Variante a tanto alzado** (art. 210.2.b): la pensión no lleva el 8 % (2.142,86 €); pago único por año completo `800 × (2.142,86 × 14 / 500)^(1/1,65) = 800 × 60,00^(0,606) =` **9.566,60 €** (se usa 800 porque a los 65 años había 516 < 534 meses cotizados); por 2 años: **19.133,19 €**.

## 5 · Pensión topada

Bases de 9.000 €/mes de 1-1988 a 12-2029 (se reducen a la base máxima de cada mes, que crece +1,2 puntos sobre el IPC desde 2027) con actualización con el IPC: la base reguladora supera la pensión máxima.

- **Pensión máxima de 2030** (DT 39.ª): `3.359,60 × (1 + 0,02 + 0,00115)⁴ = 3.359,60 × 1,02115⁴ =` **3.652,97 €** por paga.
- La pensión calculada (BR × 100 %) es mayor: el estado es «máxima» y la pensión es 3.652,97 €.

## 6 · Pensión mínima

Bases de 900 €/mes de 1-1988 a 12-2029 (sin actualizar), 100 %: base reguladora `310 × 900 / 361,67 = 771,43 €`; la pensión contributiva queda por debajo de la mínima.

- **Mínima de 2030** (jubilación a los 65 años, sin cónyuge a cargo): `13.106,80 × 1,02⁴ = 14.187,22 € al año`, es decir, **1.013,37 € por paga** (÷ 14). Estado «mínima»; el complemento es la diferencia.

## 7 · Anticipada voluntaria topada: salvaguarda de la DT 34.ª.1 (lecturas A y B)

Añadido en la Revisión 3 del motor. Nacida el 1-1-1963, se jubila el 1-1-2027 (cumple 65 el 1-1-2028: 12 meses de anticipación, 4 trimestres) con 42 años cotizados (504 meses, tramo 3) a 20.000 €/mes, limitados por la base máxima: el 100 % de la base reguladora supera con mucho la pensión máxima. Escenario de IPC del 2 %.

- **B (sin comparación)**: `3.359,60 × 1,02115 × (1 − 0,032) = 3.430,66 × 0,968 =` **3.320,87 €** por paga (coeficiente de la DT 34.ª para 2027, 12 meses, tramo 3: 3,20 %, `jubilacion-coeficientes-voluntaria-limite#2027-t3-12`).
- **A (salvaguarda)**: la pensión que habría correspondido con las normas de antes de la reforma es la mínima de dos: el 100 % de la base reguladora con el coeficiente de 2021 (1,75 % × 4 trimestres = 7 %), y la pensión máxima reducida un 0,50 % por trimestre. Con la máxima actualizada solo con la revalorización general (`3.175,04 × 1,028 × 1,027 × 1,02 = 3.419,11`) la segunda es `3.419,11 × (1 − 0,02) =` **3.350,73 €** por paga, que es la menor de las dos y mayor que B.
- Si la pensión no llega al límite, A y B coinciden (casos 1 a 6, que no cambian).

Efecto en el valor por defecto: el caso de `src/engine/jubilacion/modalidades.test.ts` («coeficientes sobre el límite, de forma gradual») se fija ahora en la lectura B para seguir comprobando el cálculo de la DT 34.ª; los casos de oro 1 a 6 no cambian.

## 8 a 13 · Jubilación parcial y demora con pago único (Fase RS2)

Casos añadidos el 15-12-2026. Mismas convenciones que los anteriores (bases constantes de 2.500 € sin actualizar, opción de 25 años apagada, IPC del 2 % solo desde 2027). Los casos 1 a 7 no cambian. Normas comprobadas en `data-raw/boe/trlgss-2015-consolidado.txt` (arts. 210.2 y 215, DT 4.ª.6 y 10.ª), `data-raw/boe/rd-371-2023.txt` (arts. 2 y 3, redacción vigente desde el 28-8-2026) y `data-raw/boe-rs2/BOE-A-2002-23037.xml` (art. 12 del RD 1131/2002). Datos: `jubilacion-anticipada-reglas#parcial-*`, `jubilacion-demora-reglas#*`, `edad-ordinaria-jubilacion#2027` (804 meses desde 2027 para carreras de menos de 462 meses), `carrera-jubilacion-65#2027` (462), `periodo-calculo-base-reguladora` y `divisor-base-reguladora` (2030: 320 meses, 310 bases, 361,67; 2031: 324, 312, 364).

**Caso 8 · parcial sin relevo (art. 215.1).** Nacida el 1-1-1965, 65 años y 516 meses cotizados a 1-1-2030 (la misma carrera que el caso 1). La pensión que correspondería a jornada completa es la del caso 1, 2.142,84 € (art. 12.1 RD 1131/2002: «el importe de pensión que le correspondería»). Con una reducción de jornada del 50 %: `2.142,84 × 0,50 =` **1.071,42 €** por paga (14.999,86 € al año); con el 75 %: **1.607,13 €**. Con el 24 % o el 76 % no se cumple el margen del 25 al 75 % del art. 215.1. No hay coeficiente reductor por edad ni complemento por hijos.

**Caso 9 · parcial con relevo (art. 215.2).** Nacida el 1-1-1965: 65 años a 1-1-2030. Carrera de 396 meses (1-1997 a 12-2029). Edad ordinaria: con 396 < 462 meses rige la DT 7.ª, 804 meses (67 años) en 2030; anticipación: 24 meses (máximo 36, art. 215.2.a). Requisitos: 396 meses ≥ 396 (33 años; 300 con discapacidad igual o superior al 33 %) y 72 meses de antigüedad. Porcentaje: `50 + 0,19 × (396 − 180) = 91,04 %`. Base reguladora de 2030: 2.142,84 €. Pensión a jornada completa `2.142,84 × 0,9104 = 1.950,84 €`; con el 50 %: **975,42 €** por paga. Sin coeficientes reductores (art. 12.1 RD 1131/2002).

**Caso 10 · parcial con relevo y más de dos años de anticipación (art. 215.2.c, párrafo 2.º).** Nacida el 1-1-1966 (64 años), misma carrera que el caso 9: edad ordinaria de 804 meses, anticipación de 36 meses (más de 24). La reducción del primer año debe estar entre el 20 y el 33 %: con el 30 %, `1.950,84 × 0,30 =` **585,25 €** por paga; con el 50 %, no se cumple. Si quien llama no indica que la reducción es la del primer año (`parcial.tramoPrimerAnio`), el motor aplica el margen general como hasta ahora.

**Caso 11 · demora con cantidad a tanto alzado, 880 y un semestre (art. 210.2.b).** Nacida el 1-1-1964; carrera desde 7-1984. Cumple 65 años el 1-1-2029 con 534 meses cotizados (44 años y 6 meses): la cifra del numerador es 880. Se jubila el 1-8-2031 tras cotizar hasta 7-2031: 31 meses de demora, dos años completos y un semestre (más de 6 meses, a partir del segundo año completo). Pensión sin porcentaje adicional: `312 × 2.500 ÷ 364 =` **2.142,86 €**. Pago único por año: `880 × (2.142,86 × 14 ÷ 500)^(1/1,65) = 880 × 60^0,6061 =` **10.523,26 €**; por dos años y el semestre (×0,5): `2,5 × 10.523,26 =` **26.308,14 €**.

**Caso 12 · demora mixta, de dos a ocho años y seis meses (RD 371/2023, art. 3.2).** La carrera del caso 4 (edad ordinaria el 1-1-2029 con 516 meses: cifra de 800; jubilación el 1-1-2031). Dos años completos se dividen en dos partes iguales: uno al 4 % y otro a tanto alzado. Pensión: `2.142,86 × 1,04 =` **2.228,57 €**. Pago único de un año, con la pensión inicial que incluye el 4 % (lectura propia rotulada, tanda 4 de la revisión actuarial): `800 × (2.228,57 × 14 ÷ 500)^(1/1,65) =` **9.796,72 €**.

**Caso 13 · demora mixta, nueve o más años (RD 371/2023, art. 3.3).** Nacida el 1-1-1955; carrera de 1-2004 a 12-2029 (312 meses). La edad ordinaria de 2020 es de 790 meses (65 años y 10 meses; con 202 meses cotizados no llega a los 444 de la carrera larga): el 1-11-2020, con 202 meses cotizados (menos de 534: cifra de 800). Jubilación el 1-1-2030: 110 meses de demora cotizados; se toman semestres completos (108 meses = 9 años). Cinco años a tanto alzado y cuatro al 4 %: 16 % adicional. Porcentaje `50 + 0,19 × 132 + 16 = 91,08 %`; pensión `2.142,84 × 0,9108 =` **1.951,70 €**; pago único `5 × 800 × (1.951,70 × 14 ÷ 500)^(1/1,65) =` **45.199,42 €**.

Las cifras de los casos 8 a 13 se calcularon aparte con un cálculo directo en Python a partir de los JSON de `data/parametros` (no con el motor); coinciden con las del motor hasta el céntimo.

## Verificación independiente

Las cifras de los casos 1 a 6 se recalcularon (el caso 7 se calculó a mano con las operaciones escritas arriba) aparte con un cálculo directo en Python a partir de los JSON de `data/parametros` (no con el motor); los valores coinciden con los del motor hasta el céntimo. Los tests comparan el motor con esas cifras (`toBeCloseTo`) y con las fórmulas escritas de forma independiente en el propio test.
