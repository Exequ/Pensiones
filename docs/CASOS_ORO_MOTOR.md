# Casos de oro del motor de jubilación (construidos a mano)

Fase 2-A. Seis casos (más los casos 7 a 23, añadidos después) con cuentas que se pueden repetir con una calculadora a partir del texto de la ley y de los datos de `/data` citados. Están en `src/engine/jubilacion/casos-oro-motor.test.ts`. Todos usan bases **constantes y sin actualizar** (para que la cuenta sea de cabeza) y el IPC del escenario (2 %) solo para los años sin dato (2027 en adelante). Se apaga la opción de 25 años salvo que se diga lo contrario. Las cifras de los casos son de **prueba, ficticias**: no son datos de ninguna persona.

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

- **B (por defecto desde la fase RA5; con la pensión máxima de 2021 el suelo queda por debajo y no actúa)**: `3.359,60 × 1,02115 × (1 − 0,032) = 3.430,66 × 0,968 =` **3.320,87 €** por paga (coeficiente de la DT 34.ª para 2027, 12 meses, tramo 3: 3,20 %, `jubilacion-coeficientes-voluntaria-limite#2027-t3-12`).
- **A (suelo con la pensión máxima actualizada)**: la pensión que habría correspondido con las normas de antes de la reforma es la mínima de dos: el 100 % de la base reguladora con el coeficiente de 2021 (1,75 % × 4 trimestres = 7 %), y la pensión máxima reducida un 0,50 % por trimestre. Con la máxima actualizada solo con la revalorización general (`3.175,04 × 1,028 × 1,027 × 1,02 = 3.419,11`) la segunda es `3.419,11 × (1 − 0,02) =` **3.350,73 €** por paga, que es la menor de las dos y mayor que B.
- Si la pensión no llega al límite, A y B coinciden (casos 1 a 6, que no cambian).

Efecto en el valor por defecto: desde la fase RA5 rige B, 29,86 € menos por paga en este caso que con A; los casos de oro 1 a 6 no cambian.

## 8 a 13 · Jubilación parcial y demora con pago único (Fase RS2)

Casos añadidos el 15-12-2026. Mismas convenciones que los anteriores (bases constantes de 2.500 € sin actualizar, opción de 25 años apagada, IPC del 2 % solo desde 2027). Los casos 1 a 7 no cambian. Normas comprobadas en `data-raw/boe/trlgss-2015-consolidado.txt` (arts. 210.2 y 215, DT 4.ª.6 y 10.ª), `data-raw/boe/rd-371-2023.txt` (arts. 2 y 3, redacción vigente desde el 28-8-2026) y `data-raw/boe-rs2/BOE-A-2002-23037.xml` (art. 12 del RD 1131/2002). Datos: `jubilacion-anticipada-reglas#parcial-*`, `jubilacion-demora-reglas#*`, `edad-ordinaria-jubilacion#2027` (804 meses desde 2027 para carreras de menos de 462 meses), `carrera-jubilacion-65#2027` (462), `periodo-calculo-base-reguladora` y `divisor-base-reguladora` (2030: 320 meses, 310 bases, 361,67; 2031: 324, 312, 364).

**Caso 8 · parcial sin relevo (art. 215.1).** Nacida el 1-1-1965, 65 años y 516 meses cotizados a 1-1-2030 (la misma carrera que el caso 1). La pensión que correspondería a jornada completa es la del caso 1, 2.142,84 € (art. 12.1 RD 1131/2002: «el importe de pensión que le correspondería»). Con una reducción de jornada del 50 %: `2.142,84 × 0,50 =` **1.071,42 €** por paga (14.999,86 € al año); con el 75 %: **1.607,13 €**. Con el 24 % o el 76 % no se cumple el margen del 25 al 75 % del art. 215.1. No hay coeficiente reductor por edad ni complemento por hijos.

**Caso 9 · parcial con relevo (art. 215.2).** Nacida el 1-1-1965: 65 años a 1-1-2030. Carrera de 396 meses (1-1997 a 12-2029). Edad ordinaria: con 396 < 462 meses rige la DT 7.ª, 804 meses (67 años) en 2030; anticipación: 24 meses (máximo 36, art. 215.2.a). Requisitos: 396 meses ≥ 396 (33 años; 300 con discapacidad igual o superior al 33 %) y 72 meses de antigüedad. Porcentaje: `50 + 0,19 × (396 − 180) = 91,04 %`. Base reguladora de 2030: 2.142,84 €. Pensión a jornada completa `2.142,84 × 0,9104 = 1.950,84 €`; con el 50 %: **975,42 €** por paga. Sin coeficientes reductores (art. 12.1 RD 1131/2002).

**Caso 10 · parcial con relevo y más de dos años de anticipación (art. 215.2.c, párrafo 2.º).** Nacida el 1-1-1966 (64 años), misma carrera que el caso 9: edad ordinaria de 804 meses, anticipación de 36 meses (más de 24). La reducción del primer año debe estar entre el 20 y el 33 %: con el 30 %, `1.950,84 × 0,30 =` **585,25 €** por paga; con el 50 %, no se cumple. Si quien llama no indica que la reducción es la del primer año (`parcial.tramoPrimerAnio`), el motor aplica el margen general como hasta ahora.

**Caso 11 · demora con cantidad a tanto alzado, 880 y un semestre (art. 210.2.b).** Nacida el 1-1-1964; carrera desde 7-1984. Cumple 65 años el 1-1-2029 con 534 meses cotizados (44 años y 6 meses): la cifra del numerador es 880. Se jubila el 1-8-2031 tras cotizar hasta 7-2031: 31 meses de demora, dos años completos y un semestre (más de 6 meses, a partir del segundo año completo). Pensión sin porcentaje adicional: `312 × 2.500 ÷ 364 =` **2.142,86 €**. Pago único por año: `880 × (2.142,86 × 14 ÷ 500)^(1/1,65) = 880 × 60^0,6061 =` **10.523,26 €**; por dos años y el semestre (×0,5): `2,5 × 10.523,26 =` **26.308,14 €**.

**Caso 12 · demora mixta, de dos a ocho años y seis meses (RD 371/2023, art. 3.2).** La carrera del caso 4 (edad ordinaria el 1-1-2029 con 516 meses: cifra de 800; jubilación el 1-1-2031). Dos años completos se dividen en dos partes iguales: uno al 4 % y otro a tanto alzado. Pensión: `2.142,86 × 1,04 =` **2.228,57 €**. Pago único de un año, con la pensión inicial que incluye el 4 % (lectura propia rotulada, tanda 4 de la revisión actuarial): `800 × (2.228,57 × 14 ÷ 500)^(1/1,65) =` **9.796,72 €**.

**Caso 13 · demora mixta, nueve o más años (RD 371/2023, art. 3.3).** Nacida el 1-1-1955; carrera de 1-2004 a 12-2029 (312 meses). La edad ordinaria de 2020 es de 790 meses (65 años y 10 meses; con 202 meses cotizados no llega a los 444 de la carrera larga): el 1-11-2020, con 202 meses cotizados (menos de 534: cifra de 800). Jubilación el 1-1-2030: 110 meses de demora cotizados; se toman semestres completos (108 meses = 9 años). Cinco años a tanto alzado y cuatro al 4 %: 16 % adicional. Porcentaje `50 + 0,19 × 132 + 16 = 91,08 %`; pensión `2.142,84 × 0,9108 =` **1.951,70 €**; pago único `5 × 800 × (1.951,70 × 14 ÷ 500)^(1/1,65) =` **45.199,42 €**.

Las cifras de los casos 8 a 13 se calcularon aparte con un cálculo directo en Python a partir de los JSON de `data/parametros` (no con el motor); coinciden con las del motor hasta el céntimo.

## 14 a 17 · Jubilación activa y flexible (Fase RS3)

Casos añadidos el 15-12-2026. Mismas convenciones (bases constantes de 2.500 € sin actualizar, opción de 25 años apagada, IPC del 2 % solo desde 2027). **Los casos 1 a 13 no cambian.** Normas comprobadas en los textos descargados a `data-raw/boe-rs3/` (art. 214 TRLGSS en la redacción vigente desde el 1-4-2025 y arts. 3 a 7 del RD 416/2026, que sustituye al RD 1132/2002 desde el 28-8-2026) y datos en `data/parametros/jubilacion-compatibilidad-reglas.json`. Ninguna de las dos modalidades incluye el complemento a mínimos (art. 214.6 TRLGSS; art. 6.4 RD 416/2026).

**Caso 14 · activa con dos años de demora (art. 214.1 y 214.2).** La carrera del caso 4: nacida el 1-1-1964, cumple 65 años el 1-1-2029 con 516 meses cotizados y se jubila el 1-1-2031 tras cotizar dos años más (540 meses, 2.500 €/mes). Años completos de demora: 24 meses ÷ 12 = 2 (≥ 12 meses exigidos). Pensión reconocida: `2.142,86 × 100 % × (1 + 2 × 4 %) = 2.314,29 €` por paga (el porcentaje adicional del complemento por demora, art. 210.2). Escala del art. 214.2 con dos años de demora: **55 %** (`activa-pct-demora-2-anios`), y **1.272,86 €** por paga (`2.314,29 × 0,55`; 17.820,00 € al año en 14 pagas). Con la lectura alternativa `jubilacion.baseActiva = sin-complemento-demora` (pendiente), el 55 % de 2.142,86 = **1.178,57 €**. Con 24 meses ininterrumpidos en jubilación activa, +5 puntos por cada 12 meses (art. 214.2, último párrafo): 55 + 2 × 5 = **65 %**, 1.504,29 € (con 23 meses solo un periodo: 60 %). Por cuenta propia con un trabajador contratado y de uno a tres años de demora (art. 214.3): **75 %**, 1.735,71 €.

**Caso 15 · el año de demora (art. 214.1).** Nacida el 1-1-1964, 65 años el 1-1-2029. Con seis meses de demora el requisito de doce no se cumple; con un año justo (hecho causante 1-1-2030) se cumple y la escala da **45 %**: `2.142,84 × 1,04 × 0,45 = 1.002,85 €`; jubilarse a los 65 años no es activa (0 meses de demora). Si el periodo mínimo de cotización se reúne después de la edad ordinaria (nacida el 1-1-1960, edad ordinaria 1-9-2026 con 170 meses cotizados, 180 el 1-7-2027), el año se cuenta desde esa fecha: el 1-6-2028 son 11 meses (no cumple) y el 1-7-2028, 12 (cumple, 45 %).

**Caso 16 · flexible por cuenta ajena (arts. 3.1 y 4 del RD 416/2026).** La carrera del caso 1: nacida el 1-1-1965, 65 años y 516 meses cotizados a 1-1-2030; pensión de partida 2.142,84 €. Con una jornada del **50 %** (entre el 33 y el 80 %) la pensión se reduce en proporción inversa a la jornada: `2.142,84 × (1 − 0,50) =` **1.071,42 €** (14.999,86 € al año). Si la actividad por cuenta ajena empieza al menos seis meses después del hecho causante se suma un porcentaje de la pensión previa: 15 % con jornada del 33 % hasta menos del 55 % (`2.142,84 × (0,50 + 0,15) =` **1.392,84 €**) y 25 % con jornada del 55 % o más (con el 80 %: `2.142,84 × (0,20 + 0,25) =` **964,28 €**; con el 55 %, 70 % = 1.499,99 €). Con cinco meses de espera no hay incremento. Fuera del 33 al 80 % (32 y 81) no hay jubilación flexible por cuenta ajena.

**Caso 17 · flexible por cuenta propia y vigencia.** Misma carrera. Por cuenta propia la pensión es el **25 %** (art. 4.3): `2.142,84 × 0,25 =` **535,71 €**, siempre que en los 36 meses anteriores al hecho causante no se estuviera de alta como persona trabajadora por cuenta propia (art. 3.2; con alta, no hay derecho). El RD 416/2026 rige desde el 28-8-2026: con inicio de la actividad anterior a esa fecha, y con una jubilación activa causada antes del 1-4-2025, el motor no calcula y lo avisa (`NoImplementada`).

Las cifras de los casos 14 a 17 se calcularon aparte con un cálculo directo en Python a partir de los JSON de `data/parametros` (no con el motor); coinciden con las del motor hasta el céntimo.

## Verificación independiente

Las cifras de los casos 1 a 6 se recalcularon (el caso 7 se calculó a mano con las operaciones escritas arriba) aparte con un cálculo directo en Python a partir de los JSON de `data/parametros` (no con el motor); los valores coinciden con los del motor hasta el céntimo. Los tests comparan el motor con esas cifras (`toBeCloseTo`) y con las fórmulas escritas de forma independiente en el propio test.

## 18 a 22 · Autónomos (Fase RS4)

Casos añadidos el 22-12-2026. **Los casos 1 a 17 no cambian.** Hecho causante el 1-1-2026, opción de 25 años apagada y bases sin actualizar. La ventana del art. 209.1 y la DT 40.ª en 2026 son 304 meses (agosto de 2000 a noviembre de 2025); se suman las 302 bases mayores y se divide entre 352,33. Normas en `data-raw/boe-rs4/` (arts. 311, 318, 320 y 322 TRLGSS) y datos en `data/parametros/reta-*.json`. Las sumas se han repetido aparte en Python, sin el motor.

**Caso 18 · meses sin cotizar (art. 318.d).** Nacida el 1-1-1961, 1.500 € al mes desde enero de 1987, ocho meses sin cotizar en 2015: 460 meses, 100 %. Los ocho meses valen cero; de las 304 bases se descartan dos ceros y quedan 296 de 1.500 € y seis ceros: `296 × 1.500 ÷ 352,33 = 1.260,18 €`. En el Régimen General esos meses se rellenan y la pensión es mayor. Con una mujer el resultado es el mismo (la DT 41.ª es de las trabajadoras por cuenta ajena).

**Caso 19 · límites de cada mes.** Escribe 6.000 € hasta 2012 y 600 € desde 2013. Hasta 2012 se topa en la máxima y desde 2013 se eleva a la mínima. Sumas por año:

| Año            |  Suma (€) | Año  |  Suma (€) | Año             |  Suma (€) |
| -------------- | --------: | ---- | --------: | --------------- | --------: |
| 2000 (5 meses) | 12.254,35 | 2009 | 37.994,40 | 2018            | 11.102,10 |
| 2001           | 29.998,92 | 2010 | 38.376,00 | 2019            | 11.332,80 |
| 2002           | 30.898,80 | 2011 | 38.761,20 | 2020            | 11.332,80 |
| 2003           | 31.824,00 | 2012 | 39.150,00 | 2021            | 11.332,80 |
| 2004           | 32.778,00 | 2013 | 10.303,20 | 2022            | 11.527,20 |
| 2005           | 33.760,80 | 2014 | 10.508,40 | 2023            |  9.019,56 |
| 2006           | 34.772,40 | 2015 | 10.612,80 | 2024            |  8.823,48 |
| 2007           | 35.953,20 | 2016 | 10.717,20 | 2025 (11 meses) |  7.189,49 |
| 2008           | 36.889,20 | 2017 | 10.877,40 |                 |           |

Se restan las dos menores (2 × 653,59 €) y se divide entre 352,33: **1.608,67 €** de base reguladora. En 2017 la mínima es 893,10 € hasta junio y 919,80 € desde julio; en 2018, 919,80 € hasta julio y 932,70 € desde agosto.

**Caso 20 · anticipada voluntaria (art. 208).** Nacida el 1-1-1962, 2.000 € al mes desde enero de 1984: 504 meses, 64 años, 12 meses de adelanto, coeficiente del 5 %. `302 × 2.000 ÷ 352,33 = 1.714,30 €`; × 0,95 = **1.628,59 €**. La anticipada por causa no imputable no da derecho: el art. 318.d no remite al art. 207.

**Caso 21 · demora con meses exentos (arts. 311, 320.2 y 210.2).** Nacida el 1-1-1959: 65 años el 1-1-2024 con 480 meses. Cotiza por 1.000 € hasta 2022 y por 2.000 € en 2023, y sigue en alta dos años. Base de 2024: `2.000 × 1,035 = 2.070 €` (variación media del IPC de 2023); de 2025: `2.070 × 1,028 = 2.127,96 €` (la de 2024). Suma: `11 × 2.127,96 + 12 × 2.070 + 12 × 2.000 + 267 × 1.000 = 339.247,56`; ÷ 352,33 = 962,87 €. Dos años de demora, 108 %: **1.039,90 €**. Los 24 meses exentos no suman años (siguen siendo 480 meses) y sí dan la demora. Con la lectura alternativa `mesesExentosDemora = no-cuentan` (la pendiente, Fase RA6) no hay complemento y quedan **962,87 €**: 77,03 € menos por paga; es la cifra del aviso. Con 800 € de base en 2023, la de 2024 sube a los 950,98 € del tramo 1 de la tabla general.

**Caso 22 · tras un cese de actividad (art. 322, párrafo 2.º).** Como el 18, con la prestación por cese acabada en marzo de 2024 y nueve meses sin cotizar: seis entran con 950,98 € y tres con cero. `(295 × 1.500 + 6 × 950,98) ÷ 352,33 = 1.272,12 €`; sin el cese, 1.255,92 €. Si la prestación acabó en marzo de 2014 no había tabla general: con la mínima del régimen (875,70 €), **1.270,84 €**; con la alternativa `lagunasCeseSinTablaGeneral = sin-integrar` (provisional), **1.255,92 €**: 14,91 € menos por paga.

**Meses exentos en el porcentaje y en los periodos exigidos (Fase RA6).** Con la carrera desde marzo de 1994 y jubilación en marzo de 2026 (nacida el 1-1-1958), los meses exentos no suman: el porcentaje es el de los meses anteriores a la edad ordinaria, `50 + 49 × 0,21 + resto × 0,19`. Con alta en enero de 2010 y jubilación en enero de 2026 no se llega a los 180 meses y no hay derecho. Los dos años dentro de los últimos quince se cuentan hacia atrás desde el primer mes exento (art. 205.1.b, párrafo 2.º): quien cotizó 2018 y 2019, llegó a la edad ordinaria en enero de 2020 y se jubila en 2034 los cumple; contados desde la jubilación, solo tendría doce meses.

## 23 · Anticipada involuntaria con los cuadros de la voluntaria (Fase RA7)

Caso añadido el 22-12-2026. **Los casos 1 a 22 no cambian.** Hecho causante el 1-7-2026, 440 meses cotizados desde noviembre de 1989 (36 años y 8 meses, primer tramo), opción de 25 años apagada y bases sin topar para que la pensión sea la máxima, `3.359,60 €`, más una fracción de céntimo. Solo cambia la fecha de nacimiento, y con ella los meses de anticipación. Coeficientes del art. 207.2 y del cuadro de 2026 de la DT 34.ª.2 en `/data`; máxima, 3.359,60 €.

| Meses | Regla de la ley                       | Con el cuadro                        | Se aplica      |
| ----: | ------------------------------------- | ------------------------------------ | -------------- |
|     6 | `3.359,60 × (1 − 3,75 %) = 3.233,61`  | `3.359,60 × (1 − 1,9 %) = 3.295,77`  | **3.295,77 €** |
|    12 | `3.359,60 × (1 − 5,5 %) = 3.174,82`   | `3.359,60 × (1 − 3,05 %) = 3.257,13` | **3.257,13 €** |
|    22 | `3.359,60 × (1 − 13,75 %) = 2.897,66` | `3.359,60 × (1 − 7,2 %) = 3.117,71`  | **3.117,71 €** |
|    24 | `3.359,60 × (1 − 15 %) = 2.855,66`    | `3.359,60 × (1 − 9,1 %) = 3.053,88`  | **3.053,88 €** |

Con 25 meses, con 419 meses cotizados, con la pensión en la máxima o por debajo, en la voluntaria con el subsidio por desempleo, en 2023, en 2033 y en 2034 rige la regla de la ley. Con una pensión bastante mayor que la máxima también: es la mayor de las dos. Las cuentas se han repetido aparte en Python, sin el motor.
