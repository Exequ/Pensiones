# M7 · Cobrado frente a cotizado: cuánto se recibe por cada euro cotizado

## 1. Pregunta que responde
Para una persona con una carrera de cotización concreta: ¿cuánto espera cobrar de pensión de jubilación (y de viudedad, si deja cónyuge) en comparación con lo que cotizó? Da dos números:
- **El cociente cobrado / cotizado** (en inglés, *money's worth ratio*). Un cociente de 1,30 significa que, en valor actual, se esperan cobrar 1,30 euros por cada euro cotizado; uno de 0,90, que se esperan cobrar 90 céntimos. Cuando se mide **a la jubilación** (ver el apartado 2), es la misma medida que publican Devesa y otros autores con el nombre de **factor de equidad actuarial (FdEA)**; en la web solo se llama FdEA a esa medida.
- **La rentabilidad implícita (TIR)**: el interés real anual que tendría que dar una cuenta de ahorro para que, ingresando en ella las mismas cotizaciones, se pudiera pagar la misma pensión. Una TIR del 3 % significa que el sistema «devuelve» lo cotizado como si hubiera rendido un 3 % al año por encima de la inflación. Es la cifra principal, porque no depende de elegir un tipo de descuento.

No dice si el sistema es sostenible: mide lo que recibe una persona, no las cuentas del conjunto. Tampoco valora el seguro que da el sistema (pensión de incapacidad, protección si se vive muchos años más de lo normal).

## 2. Cómo funciona
1. Se construye la carrera: cada año se cotiza un porcentaje de la base de cotización. Todo se pasa a euros de 2026 con el IPC, para que un euro de 1990 y uno de 2025 valgan lo mismo.
2. Se calcula la pensión inicial con las reglas de la ley, con el mismo motor de cálculo que el simulador de la web.
3. La pensión se cobra cada año mientras se vive. Como no se sabe cuánto vivirá cada persona, cada año de pensión se pondera por la probabilidad de estar vivo (tablas de mortalidad).
4. Se compara lo cobrado con lo cotizado, llevando las dos cantidades al mismo momento con un tipo de interés real (el «tipo de descuento»). Con un 0 %, simplemente se suman los euros de 2026; con un 2 %, un euro cotizado hace 30 años pesa más que uno cotizado ayer, porque podría haber rendido intereses.

Las dos formas de mirarlo:
- **A la jubilación**: para quien ya ha llegado a jubilarse. Compara lo que cotizó con lo que espera cobrar desde ese día. Es la medida natural para una persona de 65 años hoy.
- **A priori**: vista desde el primer día de trabajo, cuando no se sabe si se llegará a jubilarse. Algunas personas mueren antes y no cobran pensión; lo que cotizaron «financia» a las que sí llegan. Por eso la medida a priori siempre sale más baja. Es la que interesa a quien empieza ahora a cotizar.

La diferencia entre las dos es el **dividendo por supervivencia**: lo que ganan quienes sobreviven gracias a quienes no llegan.

**Qué parte de la cotización se cuenta.** La ley no dice qué parte de la cotización por contingencias comunes paga la jubilación. M7 la estima cada año con el peso del gasto en jubilación sobre el gasto en prestaciones contributivas (sale entre un 17 % y un 19 % del salario, según el año): es el **tipo imputable**, la cifra baja. La cifra alta cuenta todo el tipo de contingencias comunes, de empresa y trabajador (en torno al 28 %). Los resultados se dan con las dos, como un rango.

## 3. Resultados que produce
Para cada persona tipo, sexo y opción: pensión inicial, total cotizado, esperanza de vida al jubilarse, cociente cobrado/cotizado (a la jubilación y a priori) con tipos de descuento reales del 0 %, 1 % y 2 %, TIR a la jubilación y a priori, la pensión que le correspondería en un sistema en el que cada uno cobra exactamente lo que aporta («pensión actuarialmente equivalente») y la edad a la que habría recuperado lo cotizado.

**Personas tipo** (nacidas en 1961, con 65 años en 2026; cada una como hombre y como mujer, con la misma carrera):

| Persona | Base de cotización | Carrera | Jubilación |
|---|---|---|---|
| A | La base mínima de cada año | Desde los 25 años (1986), 40 años cotizados sin huecos | A los 65, en 2026 |
| B | La base media de cada año, según la edad | Igual | Igual |
| C | La base máxima de cada año | Igual | Igual |

Se eligen así porque la fórmula española trata de forma distinta a cada una: la de base mínima puede cobrar un complemento a mínimos; la de base media cobra una pensión proporcional a sus bases; la de base máxima cobra la pensión máxima, que es menor de lo que daría su base. Las tres tienen la misma carrera, para que la diferencia se deba solo a la base y al sexo.

**Resultados principales** (mortalidad del INE de su generación, sin viudedad, sin complemento a mínimos; «imputable / total» según la parte de la cotización que se cuenta):

| Persona | Sexo | Pensión inicial (€/mes) | TIR a la jubilación | TIR a priori | FdEA al 2 % real |
|---|---|---|---|---|---|
| A | Hombre | 863,94 | 3,41 % / 1,94 % | 3,07 % / 1,61 % | 1,58 / 0,98 |
| A | Mujer | 863,94 | 3,76 % / 2,35 % | 3,61 % / 2,20 % | 1,81 / 1,12 |
| B | Hombre | 2.001,67 | 3,35 % / 1,89 % | 3,00 % / 1,56 % | 1,55 / 0,96 |
| B | Mujer | 2.001,67 | 3,70 % / 2,29 % | 3,55 % / 2,14 % | 1,78 / 1,10 |
| C | Hombre | 3.359,60 (la máxima) | 2,84 % / 1,41 % | 2,51 % / 1,09 % | 1,32 / 0,82 |
| C | Mujer | 3.359,60 (la máxima) | 3,21 % / 1,83 % | 3,05 % / 1,68 % | 1,52 / 0,94 |

El FdEA es el cociente entre los dos valores actuales en la fecha de jubilación, en euros de 2026 y al 2 % real. Por ejemplo, para la persona B con el tipo imputable: lo cotizado vale 310.268 € (cada cotización capitalizada al 2 % hasta los 65 años) y las pensiones esperadas 481.589 € el hombre y 551.371 € la mujer (cada pensión descontada al 2 % y ponderada por la probabilidad de seguir con vida ese año).

**Cómo leerlos:**
- La mujer sale con una TIR más alta con la misma carrera y la misma pensión porque vive más: la esperanza de vida a los 65 es de unos 25 años, frente a unos 21 en el hombre.
- La persona de base máxima sale con la TIR más baja porque su pensión está topada por la pensión máxima.
- La persona de base mínima, sin complemento, tiene una pensión inferior a la mínima; con el complemento (que paga el Estado, no las cotizaciones) cobraría más, y por eso se da también esa variante.
- El cociente depende mucho del tipo de descuento: al 2 % (el que se usa por defecto) sale bastante más bajo que con el 0 %, que solo actualiza con el IPC y trata igual un euro de 1986 y uno de 2050. Por eso se dan tres tipos y la TIR es la cifra más fácil de comparar.
- La pensión no se cuenta durante «la esperanza de vida» fija: cada año cuenta según la probabilidad de seguir con vida ese año (renta vitalicia). Contarla durante exactamente esos años daría un valor mayor cuando el interés es positivo, porque ignora que unas personas viven mucho menos y otras mucho más.
- Cociente igual a 1 significa «actuarialmente justo» con ese tipo de descuento. Cuando es mayor que 1, la diferencia se financia con otros recursos (cotizaciones de otras personas o impuestos).
- Con viudedad, el cociente con el tipo imputable baja (se cuenta también la parte de la cotización que paga la viudedad) y con el tipo total sube (se añade una pensión más sin cambiar las cotizaciones).

## 4. Datos de entrada
- Bases mínima y máxima del Régimen General y tipos de cotización de cada año desde 1986 (de 1986 a 1999, de las órdenes anuales de cotización del BOE).
- Base media del Régimen General desde 2018; de 1995 a 2017 se reconstruye con la evolución de la remuneración por asalariado del INE, y antes de 1995 se mantiene en términos reales.
- IPC desde 1986 (de 1986 a 1991, la serie histórica del INE enlazada).
- Peso de la jubilación en el gasto contributivo, de las liquidaciones y la ejecución del presupuesto de la Seguridad Social (2010-2025; antes de 2010 se usa el de 2010).
- Reglas de cálculo de la pensión, pensión máxima y mínimas (las del motor de la web).
- Tablas de mortalidad del INE y la mortalidad proyectada de M1.
- Para comprobar: el Excel del tema 4 del máster de la Universidad de Valencia y las tablas del tema 9 del mismo autor.

## 5. Qué se puede modificar para probar
- **Parte de la cotización que se cuenta**: el tipo imputable a la jubilación (cifra baja) o todo el tipo de contingencias comunes (cifra alta).
- **Tipo de descuento** real: 2 % (por defecto), 1 % o 0 % (sin descontar, solo actualizado con el IPC).
- **Mortalidad**: la del INE de la generación de la persona, la del INE de un año (2024), o una aproximación a la de los pensionistas, que viven algo más que la población general, y más cuanto más alta es su pensión.
- **Viudedad**: sin cónyuge, o con cónyuge 2 años más joven (la diferencia media de edad en los matrimonios según el INE ronda los 2,5 años) que cobraría el 52 % de la base reguladora; como variante, el 60 % desde que el cónyuge cumple 65 años, si no tuviera otra pensión ni rentas.
- **Complemento a mínimos**: contarlo como parte de lo cobrado o no (solo cambia la persona de base mínima).
- La carrera (edad de inicio, edad de jubilación, años sin cotizar) y la generación están fijas en esta versión; cambiarlas exige tocar el código.

## 6. Pruebas sugeridas (valores obtenidos)
**Comprobación con el Excel del tema 4** (hombre, cotiza el 24 % de 20 a 64 años, interés real del 2 %, mortalidad INE 2020): el modelo de referencia reproduce las pensiones del Excel de 25.163,61 € sin dividendo y 27.857,24 € con dividendo a los 65 años, y las de los 60 años, sin diferencia. A los 70 años el Excel tiene un error de fórmula en una fila (falta un año de intereses en la cotización de los 50 años); corregido, la pensión es de 36.649,63 € sin dividendo y 43.457,17 € con dividendo, un 0,04 % más que en el Excel.

Observa qué pasa con esas pensiones del Excel, que están diseñadas para ser actuarialmente justas: la pensión sin dividendo tiene una TIR a la jubilación del 2 % exacto, igual al interés usado, y una TIR a priori del 1,68 %; la pensión con dividendo tiene una TIR a priori del 2 % exacto y una TIR a la jubilación del 2,33 %. Cada pensión es «justa» desde un solo punto de vista, y el dividendo por supervivencia es exactamente la diferencia entre los dos.

Con la pensión de 65 años sin dividendo, el cociente a la jubilación vale 1,84 con el 0 %, 1,36 con el 1 %, 1 con el 2 % y 0,73 con el 3 %: el mismo caso puede parecer muy favorable o desfavorable según el tipo de descuento.

**Personas tipo**: los valores de la tabla del apartado 3. Pruebas fáciles: cambiar de hombre a mujer (sube la TIR), activar la viudedad con el tipo total (sube el cociente) o pasar del tipo imputable al total (baja todo).

## 7. Cómo de fiable es: comprobaciones realizadas
- **Contra el Excel del tema 4**: anualidades, capitales y pensiones reproducidos con una diferencia de una parte en mil billones a los 60 y a los 65 años; a los 70 años, la diferencia se explica entera por el error de fórmula del Excel.
- **Identidades**: con una pensión actuarialmente justa, la TIR sale igual al interés con el que se calculó; con cualquier pensión, el cociente vale 1 exactamente cuando se descuenta a la TIR.
- **Contra el simulador de la web**: la pensión inicial de cada persona coincide con la del motor (diferencia de menos de una billonésima de euro).
- **Contra Devesa y otros (2025, Fedea)**: para las altas de jubilación de 2023, con datos reales de la muestra de vidas laborales, publican un FdEA de 1,61 sin complementos y 1,72 con ellos, descontando las cotizaciones al 2,24 % y las pensiones al 1,22 %. M7, con esos mismos tipos, da 1,73 para la persona de base media. Son métodos distintos (personas reales frente a personas tipo), así que solo sirve como orden de magnitud.
- **Contra el tema 9 del máster** (TIR de personas que se jubilaron en 2023): mismo orden entre personas (mínima más alta que máxima; mujer más alta que hombre). Comparando la TIR nominal, con una tolerancia de ±0,05 puntos fijada antes de calcular, cuadran 5 de 8 casos: los de base máxima, muy bien; los de base mínima se pasan entre 0,05 y 0,06 puntos. Sin la hoja de cálculo del autor no se ha encontrado una explicación común, y el modelo no se ha ajustado para cuadrarlo. Por eso, en la escala de confianza de la web, las salidas de M7 figuran como confianza baja.

## 8. Limitaciones
- Las personas tipo tienen carreras completas y sin interrupciones; las carreras reales son más variadas. No hay historiales reales de cotización.
- La parte del tipo de cotización que financia la jubilación no la publica la Seguridad Social: es una estimación propia y cambia mucho el resultado. Por eso se da un rango.
- La mortalidad de los pensionistas es una aproximación: la del INE multiplicada por un factor calibrado con las tablas del INE de 2015-2019 y las cifras del tema 4, hasta tener las tablas de pensionistas publicadas. Ajusta la esperanza de vida a los 65 años, no la forma de la tabla por edades.
- Antes de 2018 la base media es una reconstrucción, y antes de 2010 el peso de la jubilación en el gasto es el de 2010.
- Solo cuenta la jubilación y la viudedad que deja un jubilado. No incluye la viudedad por fallecimiento antes de jubilarse, la incapacidad, la orfandad ni el complemento por brecha de género.
- Supone que la ley no cambia y que las pensiones se revalorizan con el IPC.
- La tabla del INE de 2020 se usa solo para comprobar el Excel: fue un año de mortalidad muy alta por la COVID.

## 9. Ejecución
En la carpeta `modelos/m7` del repositorio: `python -m pytest -q test_m7.py` y `python m7_cobrado_cotizado.py`. Genera `m7_resultados.csv`, `m7_resumen.csv` y `m7_variantes.csv`, más los ficheros de contraste. La comprobación con el Excel también se puede lanzar sola: `python m7_ref_excel.py`. Necesita Node (la pensión inicial la calcula el motor de la web con `scripts/m7-pension-inicial-motor.ts`), M1 y los datos del repositorio actualizados (`git pull`).
