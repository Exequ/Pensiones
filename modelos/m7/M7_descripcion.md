# M7 · Cobrado frente a cotizado: cuánto se recibe por cada euro cotizado

## 1. Pregunta que responde
Para una persona con una carrera de cotización concreta: ¿cuánto espera cobrar de pensión de jubilación (y de viudedad, si deja cónyuge) en comparación con lo que cotizó? Da dos números:
- **El cociente cobrado / cotizado** (en inglés, *money's worth ratio*; en esta web, **FdEA**, factor de equidad actuarial). Un cociente de 1,30 significa que, en valor actual, se esperan cobrar 1,30 euros por cada euro cotizado; un cociente de 0,90, que se esperan cobrar 90 céntimos.
- **La rentabilidad implícita (TIR)**: el interés real anual que tendría que dar una cuenta de ahorro para que, ingresando en ella las mismas cotizaciones, se pudiera pagar la misma pensión. Una TIR del 3 % significa que el sistema «devuelve» lo cotizado como si hubiera rendido un 3 % al año por encima de la inflación.

No dice si el sistema es sostenible: mide lo que recibe una persona, no las cuentas del conjunto. Tampoco valora el seguro que da el sistema (pensión de incapacidad, protección si se vive muchos años más de lo normal).

## 2. Cómo funciona
1. Se construye la carrera: cada año se cotiza un porcentaje de la base de cotización. Todo se pasa a euros de 2026 con el IPC, para que un euro de 1990 y uno de 2025 valgan lo mismo.
2. Se calcula la pensión inicial con las reglas de la ley, como en el simulador de la web.
3. La pensión se cobra cada año mientras se vive. Como no se sabe cuánto vivirá cada persona, se pondera cada año de pensión por la probabilidad de estar vivo (tablas de mortalidad).
4. Se compara lo cobrado con lo cotizado, llevando las dos cantidades al mismo momento con un tipo de interés real (el «tipo de descuento»). Con un 0 %, simplemente se suman los euros de 2026; con un 2 %, un euro cotizado hace 30 años pesa más que uno cotizado ayer, porque podría haber rendido intereses.

Las dos formas de mirarlo:
- **A la jubilación**: para quien ya ha llegado a jubilarse. Compara lo que cotizó con lo que espera cobrar desde ese día.
- **A priori**: vista desde el primer día de trabajo, cuando no se sabe si se llegará a jubilarse. Algunas personas mueren antes y no cobran pensión; lo que cotizaron «financia» a las que sí llegan. Por eso la medida a priori siempre sale más baja que la medida a la jubilación. Es la medida que interesa a quien empieza ahora a cotizar.

Esa diferencia entre las dos es el **dividendo por supervivencia**: lo que ganan quienes sobreviven gracias a quienes no llegan. Sin dividendo = medida a la jubilación; con dividendo = medida a priori.

## 3. Resultados que produce
Para cada persona tipo, sexo y opción: pensión inicial, total cotizado, esperanza de vida al jubilarse, cociente cobrado/cotizado (a la jubilación y a priori) con tipos de descuento reales del 0 %, 1 % y 2 %, TIR a la jubilación y a priori, la pensión que le correspondería en un sistema en el que cada uno cobra exactamente lo que aporta («pensión actuarialmente equivalente»), y la edad a la que habría recuperado lo cotizado.

**Cómo leerlos:**
- El cociente depende mucho del tipo de descuento: con el 0 % sale alto y con el 2 % bastante más bajo. Por eso se dan tres tipos y no uno.
- La TIR no depende de ningún tipo de descuento. Si la TIR es del 2,5 % y el tipo de descuento es del 2 %, el cociente será mayor que 1.
- Cociente = 1 significa «actuarialmente justo» con ese tipo de descuento: se cobra, en valor actual, lo mismo que se aporta. Cuando es mayor que 1, la diferencia se financia con otros recursos (cotizaciones de otras personas o impuestos).

**Personas tipo** (nacidas en 1961, con 65 años en 2026; cada una como hombre y como mujer, con la misma carrera):

| Persona | Base de cotización | Carrera | Jubilación |
|---|---|---|---|
| A | La base mínima de cada año | Desde los 25 años, 40 años cotizados | A los 65, en 2026 |
| B | La base media de cada año, según la edad | Igual | Igual |
| C | La base máxima de cada año | Igual | Igual |

Se eligen así porque la fórmula española trata de forma distinta a cada una: la de base mínima puede cobrar un complemento a mínimos; la de base media cobra una pensión proporcional a sus bases; la de base máxima cobra la pensión máxima, que es menor de lo que daría su base. Las tres tienen la misma carrera para que la diferencia se deba solo a la base y al sexo. Hay una segunda generación de prueba, la que empieza a cotizar en 2026.

## 4. Datos de entrada
Bases mínima, media y máxima del Régimen General y tipos de cotización de cada año, IPC, reglas de cálculo de la pensión (las de M5 y el motor de la web), pensión máxima y mínimas, tablas de mortalidad del INE y la mortalidad proyectada de M1. Para contrastar, el Excel del tema 4 del máster de la Universidad de Valencia (equivalencia de fórmulas y dividendo por supervivencia).

## 5. Qué se puede modificar para probar
- **Tipo de cotización que se cuenta**: solo la parte que financia la jubilación (cifra baja) o todo el tipo de contingencias comunes, de empresa y trabajador (cifra alta). Por defecto se muestran las dos, como un rango.
- **Tipo de descuento** real (0 %, 1 %, 2 % u otro).
- **Mortalidad**: la del INE de la generación de la persona, la del INE de un año concreto, o una aproximación a la de los pensionistas (que viven algo más que la población general, y más cuanto más alta es su pensión).
- **Viudedad**: con o sin cónyuge, la diferencia de edad entre los dos y el porcentaje de la pensión de viudedad.
- **Complemento a mínimos**: contarlo como parte de lo cobrado o no.
- La carrera: edad de inicio, edad de jubilación, años sin cotizar y base.

## 6. Pruebas sugeridas (valores obtenidos)
**Comprobación con el Excel del tema 4** (hombre, cotiza el 24 % de 20 a 64 años, interés real del 2 %, mortalidad INE 2020): el modelo de referencia reproduce las pensiones del Excel de 25.163,61 € sin dividendo y 27.857,24 € con dividendo a los 65 años, y las de los 60 años, sin diferencia. A los 70 años el Excel tiene un error de fórmula en una fila (falta un año de intereses en la cotización de los 50 años); corregido, la pensión es de 36.649,63 € sin dividendo y 43.457,17 € con dividendo, un 0,04 % más que en el Excel.

Observa qué pasa con esas pensiones del Excel, que están diseñadas para ser actuarialmente justas: la pensión sin dividendo tiene una TIR a la jubilación del 2 % exacto, igual al interés usado, y una TIR a priori del 1,68 %; la pensión con dividendo tiene una TIR a priori del 2 % exacto y una TIR a la jubilación del 2,33 %. Es decir, cada pensión es «justa» desde un solo punto de vista, y el dividendo por supervivencia es exactamente la diferencia entre los dos.

Con la pensión de 65 años sin dividendo, el cociente a la jubilación vale 1,84 con el 0 %, 1,36 con el 1 %, 1 con el 2 % y 0,73 con el 3 %: el mismo caso puede parecer muy favorable o desfavorable según el tipo de descuento. Por eso la TIR es el número más fácil de comparar.

**Personas tipo**: los valores se añadirán con la primera ejecución del modelo (pendiente).

## 7. Cómo de fiable es: comprobaciones realizadas
- **Contra el Excel del tema 4**: anualidades, capitales y pensiones reproducidos con una diferencia de una parte en mil billones a los 60 y a los 65 años; a los 70 años, la diferencia se explica entera por el error de fórmula del Excel.
- **Identidades**: con una pensión actuarialmente justa, la TIR sale igual al interés con el que se calculó; con cualquier pensión, el cociente vale 1 exactamente cuando se descuenta a la TIR.
- **Contra el simulador de la web**: la pensión inicial de cada persona debe coincidir con la del motor al céntimo (pendiente de la primera ejecución).
- **Contra un cálculo publicado**: el tema 9 del mismo máster calcula TIR reales de tres personas de base mínima, media y máxima que se jubilaron en 2023; M7 debe salir en el mismo orden de magnitud y con el mismo orden entre personas. No se ajusta el modelo para cuadrarlo (pendiente de la primera ejecución).

## 8. Limitaciones
- Las personas tipo tienen carreras completas y sin interrupciones; las carreras reales son más variadas. No hay historiales reales de cotización (la muestra de vidas laborales de la Seguridad Social no está descargada).
- La parte del tipo de cotización que financia la jubilación no la publica la Seguridad Social: es una estimación, y cambia mucho el resultado. Por eso se da un rango.
- La mortalidad de los pensionistas es una aproximación provisional, calibrada con las cifras del tema 4, hasta tener las tablas de pensionistas publicadas.
- Solo cuenta la jubilación y la viudedad que deja un jubilado. No incluye la viudedad por fallecimiento antes de jubilarse, la incapacidad, la orfandad ni el complemento por brecha de género.
- Supone que la ley no cambia y que las pensiones se revalorizan con el IPC.
- La tabla del INE de 2020 se usa solo para comprobar el Excel: fue un año de mortalidad muy alta por la COVID.

## 9. Ejecución
En la carpeta `m7` (junto a `m1`, `m5` y `m6`): `python -m pytest -q test_m7.py` y `python m7_cobrado_cotizado.py`. Genera `m7_resultados.csv` y `m7_resumen.csv`. La comprobación con el Excel también se puede lanzar sola: `python m7_ref_excel.py`. Necesita M1, M5 y los datos del repo (`git pull`).
