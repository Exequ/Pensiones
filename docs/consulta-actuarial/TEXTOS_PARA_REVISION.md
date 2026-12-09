# Textos publicados para revisión actuarial (consulta del 9-dic-2026)

Textos literales que la respuesta de la consulta (`RESPUESTA_2026-12-09.md`) pide ver: B1, B3, B6, B9, B11, B28(d) y B43. Se extraen de las fuentes de la web (`data/normativa/prestaciones.json`, `src/contenido/definiciones/`, `src/engine/config/lecturas-por-defecto.json`, `data/internacional/ocde-supuestos-reposicion.json`) con un script de una sola vez; las cifras entre corchetes son referencias a `/data` que la web sustituye por su valor formateado. Ninguno se ha modificado por la consulta: son los textos que hay publicados el 9-12-2026 (PR de la Fase RA2). Cada bloque indica el identificador, la ruta y la página donde se publica.

## B1 · Leyenda de la fórmula de jubilación y valores transitorios

Id: `jubilacion-ordinaria` (`data/normativa/prestaciones.json`, `calculo.formulaEstructurada`). Ruta: `/como-se-calcula` (https://exequ.github.io/Pensiones/como-se-calcula) · Página: «Cómo se calcula» (sección de la jubilación ordinaria).

- Fórmula «Base reguladora y cuantía de la pensión de jubilación» (alcance: completa):
  - BR = ((Σ[i desde … hasta [Meses más recientes del periodo, que se computan sin actualizar: actualizacion-bases#2026-meses-nominales = 24]](B_i) + Σ[i desde [Mes de referencia cuyo índice de precios se usa para actualizar las bases: actualizacion-bases#2026-mes-indice-referencia = 25] hasta [Meses del periodo de cálculo de la base reguladora: periodo-calculo-base-reguladora#2037 = 348]](B_i × (I_[Mes de referencia cuyo índice de precios se usa para actualizar las bases: actualizacion-bases#2026-mes-indice-referencia = 25]) / (I_i)))) / ([Divisor de la suma de las bases: divisor-base-reguladora#2037 = 378])
  - Pensión = BR × P
- Leyenda de símbolos (literal):
  - **BR** (base-reguladora) · Base reguladora · Importe mensual sobre el que se aplica el porcentaje de la pensión. · unidad: euros al mes
  - **B** (base-cotizacion) · Base de cotización · Base de cotización de cada mes del periodo de cálculo, contado hacia atrás desde el mes previo al del hecho causante. Las bases descartadas, las de menor importe, valen cero. · unidad: euros al mes
  - **I** (indice-precios) · Índice de precios al consumo · Índice de precios del mes que indica el subíndice; actualiza las bases de los meses más antiguos. · unidad: índice
  - **i** (indice-mes) · Índice del mes · Número de orden de cada mes del periodo, contado hacia atrás desde el mes previo al del hecho causante. · unidad: mes
  - **P** (porcentaje) · Porcentaje por cotización · Porcentaje de la base reguladora que corresponde a los años cotizados, según la escala de la norma. · unidad: % de la base reguladora
  - **Pensión** (pension) · Cuantía de la pensión · Importe mensual de la pensión de jubilación que resulta de aplicar el porcentaje a la base reguladora. · unidad: euros al mes
- Nota de la fórmula (literal): La cuantía está sujeta al límite máximo y, si procede, al complemento a mínimos.
- Nota de la fórmula (literal): El divisor y el número de meses del periodo de cálculo siguen un calendario transitorio hasta la plena aplicación del texto de la norma; la leyenda de cifras indica el valor de cada uno en el año de los datos.

Los valores transitorios (número de meses del periodo, divisor, mes de referencia del índice) se leen de `data/parametros/actualizacion-bases.json` y de los ficheros de periodo y divisor de la base reguladora; la fórmula los muestra con el valor del año de los datos en la «leyenda de cifras».

## B3 · Leyendas de las fórmulas de las modalidades

Ruta: `/como-se-calcula` (https://exequ.github.io/Pensiones/como-se-calcula) · Página: «Cómo se calcula» (apartado «Modalidades»; ver también `src/modules/como-se-calcula/Modalidades.tsx`).

### Jubilación anticipada por causa no imputable al trabajador (involuntaria) (`jubilacion-anticipada-involuntaria`)

- Fórmula «Pensión de la jubilación anticipada por causa no imputable a la persona trabajadora» (alcance: completa):
  - Pensión_sin tope = BR × P × (1 − C)
  - Tope = Pensión_máx × (1 − [Reducción del tope de la pensión máxima por cada trimestre o fracción de anticipación: jubilacion-anticipada-reglas#involuntaria-tope-pension-pct-trimestre = 0.5] × T)
- Leyenda de símbolos (literal):
  - **Pensión_sin tope** (pension-sin-tope) · Pensión antes del tope · Importe mensual que resulta de aplicar el coeficiente reductor a la pensión calculada con la base reguladora y el porcentaje por años cotizados. · unidad: euros al mes
  - **Tope** (tope) · Tope de la pensión · Pensión máxima reducida por los trimestres de anticipación. · unidad: euros al mes
  - **Pensión_máx** (pension-maxima) · Pensión máxima · Límite de la cuantía inicial de las pensiones del año del hecho causante. · unidad: euros al mes
  - **T** (trimestres) · Trimestres de anticipación · Número de trimestres o fracción de trimestre en que se anticipa la jubilación. · unidad: trimestres
  - **BR** (base-reguladora) · Base reguladora · Importe mensual sobre el que se aplica el porcentaje de la pensión. · unidad: euros al mes
  - **P** (porcentaje) · Porcentaje por cotización · Porcentaje de la base reguladora que corresponde a los años cotizados, según la escala de la norma. · unidad: % de la base reguladora
  - **C** (coeficiente-reductor) · Coeficiente reductor · Parte de la pensión que se descuenta por anticipar la jubilación, en tanto por uno: depende de los meses o fracción de mes de anticipación y de la cotización acumulada, según el cuadro de la norma. · unidad: tanto por uno (el porcentaje del cuadro dividido entre cien)
- Nota de la fórmula (literal): La pensión es la menor de estas dos cantidades: la pensión antes del tope y el tope.
- Nota de la fórmula (literal): El coeficiente reductor se aplica sobre el importe que resulta de aplicar a la base reguladora el porcentaje por meses cotizados.

### Jubilación anticipada por voluntad del interesado (`jubilacion-anticipada-voluntaria`)

- Fórmula «Pensión de la jubilación anticipada por voluntad de la persona» (alcance: completa):
  - Pensión = BR × P × (1 − C)
- Leyenda de símbolos (literal):
  - **Pensión** (pension) · Cuantía de la pensión · Importe mensual de la pensión de jubilación anticipada voluntaria que resulta de reducir la pensión con el coeficiente. · unidad: euros al mes
  - **BR** (base-reguladora) · Base reguladora · Importe mensual sobre el que se aplica el porcentaje de la pensión. · unidad: euros al mes
  - **P** (porcentaje) · Porcentaje por cotización · Porcentaje de la base reguladora que corresponde a los años cotizados, según la escala de la norma. · unidad: % de la base reguladora
  - **C** (coeficiente-reductor) · Coeficiente reductor · Parte de la pensión que se descuenta por anticipar la jubilación, en tanto por uno: depende de los meses o fracción de mes de anticipación y de la cotización acumulada, según el cuadro de la norma. · unidad: tanto por uno (el porcentaje del cuadro dividido entre cien)
- Nota de la fórmula (literal): El coeficiente reductor se aplica sobre el importe que resulta de aplicar a la base reguladora el porcentaje por años cotizados.
- Nota de la fórmula (literal): Si ese importe supera el límite de la pensión máxima, los coeficientes se aplican sobre el límite, con una aplicación gradual que fija una disposición transitoria.
- Nota de la fórmula (literal): En determinados supuestos que prevé la norma rige además un tope de la pensión máxima reducida por cada trimestre o fracción de anticipación.

### Jubilación demorada (complemento económico por demora) (`jubilacion-demorada`)

- Fórmula «Complemento por demora: porcentaje adicional y pago único» (alcance: completa):
  - Pensión = BR × (P + A × [Porcentaje adicional de la base reguladora por cada año completo de demora: jubilacion-demora-reglas#porcentaje-adicional-anual = 4] + F × [Porcentaje adicional por la fracción de año que se computa: jubilacion-demora-reglas#porcentaje-adicional-semestre = 2])
  - PU_inf = [Importe base del pago único con cotización inferior al umbral, en euros: jubilacion-demora-reglas#tanto-alzado-base-menos-44-6 = 800] × ((Pensión_inicial) / ([Divisor de la pensión inicial anual en la fórmula del pago único, en euros: jubilacion-demora-reglas#tanto-alzado-divisor-pension = 500]))^((1) / ([Divisor del exponente de la fórmula del pago único: jubilacion-demora-reglas#tanto-alzado-exponente-divisor = 1.65]))
  - PU_sup = [Importe base del pago único con cotización igual o superior al umbral, en euros: jubilacion-demora-reglas#tanto-alzado-base-44-6-o-mas = 880] × ((Pensión_inicial) / ([Divisor de la pensión inicial anual en la fórmula del pago único, en euros: jubilacion-demora-reglas#tanto-alzado-divisor-pension = 500]))^((1) / ([Divisor del exponente de la fórmula del pago único: jubilacion-demora-reglas#tanto-alzado-exponente-divisor = 1.65]))
  - Complemento = PU × (A + [Parte del pago único que corresponde a la fracción de año que se computa: jubilacion-demora-reglas#tanto-alzado-factor-semestre = 0.5] × F)
- Leyenda de símbolos (literal):
  - **Pensión** (pension-adicional) · Pensión con porcentaje adicional · Importe mensual de la pensión cuando el complemento por demora se abona como porcentaje adicional. · unidad: euros al mes
  - **BR** (base-reguladora) · Base reguladora · Importe mensual sobre el que se aplica el porcentaje de la pensión. · unidad: euros al mes
  - **P** (porcentaje) · Porcentaje por cotización · Porcentaje de la base reguladora que corresponde a los años cotizados, según la escala de la norma. · unidad: % de la base reguladora
  - **A** (anios-demora) · Años completos de demora · Años completos cotizados entre el cumplimiento de la edad ordinaria y el hecho causante. · unidad: años
  - **F** (fraccion) · Fracción de año computable · Uno si hay una fracción de año de demora que la norma computa y cero en caso contrario. · unidad: indicador
  - **PU_inf** (pago-unico-inferior) · Pago único por año, cotización inferior al umbral · Importe a tanto alzado por cada año completo de demora cuando la cotización acumulada es inferior al umbral de la leyenda de cifras. · unidad: euros
  - **PU_sup** (pago-unico-superior) · Pago único por año, cotización igual o superior al umbral · Importe a tanto alzado por cada año completo de demora cuando la cotización acumulada alcanza o supera el umbral de la leyenda de cifras. · unidad: euros
  - **Pensión_inicial** (pension-inicial) · Pensión inicial anual · Pensión inicial anual sin el complemento por demora; si la pensión supera el límite de la pensión máxima, se toma como pensión inicial anual la pensión máxima. · unidad: euros al año
  - **PU** (pago-unico) · Pago único por año · El pago único por año completo que corresponda de los dos anteriores, según la cotización acumulada. · unidad: euros
  - **Complemento** (complemento) · Complemento total por demora · Cantidad total a tanto alzado por la demora. · unidad: euros
  - cifra auxiliar: {"ref": {"fichero": "jubilacion-demora-reglas", "id": "tanto-alzado-umbral-cotizacion-meses"}, "etiqueta": "Cotización acumulada que separa los dos importes del pago único", "como": "duracion"}
- Nota de la fórmula (literal): El porcentaje adicional y el pago único son dos formas de abonar el complemento; la norma admite también combinarlas.
- Nota de la fórmula (literal): Con el porcentaje adicional, la pensión no puede superar la pensión máxima.

### Jubilación parcial (`jubilacion-parcial`)

- Fórmula «Pensión de la jubilación parcial» (alcance: parcial):
  - Pensión_parcial = BR × P × J
- Leyenda de símbolos (literal):
  - **Pensión_parcial** (pension-parcial) · Pensión de la jubilación parcial · Importe mensual de la pensión mientras dura la jubilación parcial, antes de aplicar la pensión mínima de esta modalidad. · unidad: euros al mes
  - **BR** (base-reguladora) · Base reguladora · Importe mensual sobre el que se aplica el porcentaje de la pensión. · unidad: euros al mes
  - **P** (porcentaje) · Porcentaje por cotización · Porcentaje de la base reguladora que corresponde a los años cotizados, según la escala de la norma. · unidad: % de la base reguladora
  - **J** (reduccion-jornada) · Reducción de jornada · Reducción de la jornada de la persona, en tanto por uno de la jornada completa. · unidad: tanto por uno de la jornada
- Nota de la fórmula (literal): La norma fija además una pensión mínima proporcional a la reducción de jornada.

### Incapacidad permanente contributiva (grados parcial, total, absoluta y gran incapacidad) (`incapacidad-permanente`)

- Fórmula «Complemento de la gran incapacidad» (alcance: parcial):
  - C = [Parte de la base mínima de cotización que se suma al complemento: incapacidad-permanente-reglas#gran-incapacidad-complemento-pct-base-minima = 45] × B_mín + [Parte de la última base de cotización que se suma al complemento: incapacidad-permanente-reglas#gran-incapacidad-complemento-pct-ultima-base = 30] × B_últ
- Leyenda de símbolos (literal):
  - **C** (complemento) · Complemento de la gran incapacidad · Importe que se suma a la pensión vitalicia de la gran incapacidad. · unidad: euros al mes
  - **B_mín** (base-minima) · Base mínima de cotización · Base mínima de cotización vigente en el momento del hecho causante. · unidad: euros al mes
  - **B_últ** (ultima-base) · Última base de cotización · Última base de cotización de la persona trabajadora por contingencias comunes. · unidad: euros al mes
- Nota de la fórmula (literal): Los porcentajes del grado y el baremo de las demás situaciones se fijan por desarrollo reglamentario, y la norma no da para ellas una fórmula de cuantía.

## B6 · Definiciones y leyendas de «Financiación y déficit»

Ruta: `/financiacion-y-deficit` (https://exequ.github.io/Pensiones/financiacion-y-deficit) · Página: «Financiación y déficit». Definiciones que usa la página; las que llevan fórmula muestran su leyenda de símbolos. La respuesta habla de 13 definiciones y 4 leyendas: el recuento exacto de la fase anterior no consta en el repositorio, por lo que se incluyen todas las que la página muestra.

#### Saldo presupuestario no financiero (`saldo-presupuestario-no-financiero`)

- Texto: Diferencia entre los ingresos y los gastos no financieros del Sistema de la Seguridad Social en un año, según la ejecución de su presupuesto: derechos reconocidos netos menos obligaciones reconocidas en los capítulos que no son activos ni pasivos financieros.
- Texto: Cuenta como ingreso las transferencias del Estado y deja fuera los préstamos, que son operaciones financieras. La Seguridad Social publica las dos sumas de operaciones no financieras, pero no un saldo con este nombre: la diferencia es un cálculo de esta web.
- Criterio: Contabilidad presupuestaria: derechos y obligaciones reconocidos, no cobros ni pagos.
- Datos: sistema/deficit-definiciones.json#saldo-presupuestario-no-financiero, sistema/deficit-presupuestario-seguridad-social.json#saldo-presupuestario-no-financiero, sistema/deficit-presupuestario-seguridad-social.json#derechos-no-financieros, sistema/deficit-presupuestario-seguridad-social.json#obligaciones-no-financieras
- Leyenda de la fórmula «Saldo presupuestario no financiero»:
  - S_nf = I_nf − G_nf
  - **S_nf** · Saldo no financiero · Saldo presupuestario no financiero del año; si es negativo, los gastos superan a los ingresos. · unidad: millones de euros
  - **I_nf** · Ingresos no financieros · Derechos reconocidos netos por operaciones no financieras, con las transferencias del Estado. · unidad: millones de euros
  - **G_nf** · Gastos no financieros · Obligaciones reconocidas por operaciones no financieras: pensiones y resto de gastos. · unidad: millones de euros

#### Saldo presupuestario total (`saldo-presupuestario-total`)

- Texto: Diferencia entre el total de ingresos y el total de gastos de la ejecución del presupuesto del Sistema de la Seguridad Social, incluidas las operaciones financieras.
- Texto: Entre esas operaciones están los préstamos que la Tesorería recibe del Estado, que figuran como ingreso (pasivos financieros). La diferencia entre los dos totales es un cálculo de esta web.
- Criterio: Contabilidad presupuestaria: derechos y obligaciones reconocidos, no cobros ni pagos.
- Datos: sistema/deficit-definiciones.json#saldo-presupuestario-total, sistema/deficit-presupuestario-seguridad-social.json#saldo-presupuestario-total, sistema/deficit-presupuestario-seguridad-social.json#derechos-totales, sistema/deficit-presupuestario-seguridad-social.json#obligaciones-totales
- Leyenda de la fórmula «Saldo presupuestario total»:
  - S = I − G
  - **S** · Saldo total · Saldo presupuestario total del año, con las operaciones financieras. · unidad: millones de euros
  - **I** · Ingresos totales · Total de derechos reconocidos netos, incluidos los activos y pasivos financieros. · unidad: millones de euros
  - **G** · Gastos totales · Total de obligaciones reconocidas, incluidos los activos y pasivos financieros. · unidad: millones de euros

#### Capacidad o necesidad de financiación de los fondos de la Seguridad Social (contabilidad nacional) (`capacidad-necesidad-financiacion-sec`)

- Texto: Diferencia entre los ingresos y los gastos totales del subsector «fondos de la Seguridad Social» de las administraciones públicas, según el sistema europeo de cuentas (SEC). La publica Eurostat con los datos que transmite cada país. Si es positiva hay capacidad de financiación; si es negativa, necesidad.
- Texto: Es el saldo de todo el subsector, no solo de las pensiones: entran todos sus ingresos y todos sus gastos. Eurostat indica que las convenciones contables son las del sistema europeo de cuentas, que registra los flujos por devengo (cuando nace el derecho o la obligación) y no por caja (cuando se cobra o se paga). Los metadatos consultados no detallan qué entidades componen el subsector en España, por lo que no consta que su perímetro coincida con el del presupuesto del Sistema ni en qué se diferencia; con las fuentes consultadas tampoco se puede conciliar con el saldo presupuestario.
- Criterio: Contabilidad nacional (sistema europeo de cuentas), con criterio de devengo, publicada por Eurostat.
- Datos: sistema/deficit-definiciones.json#necesidad-financiacion-sec-s1314, sistema/deficit-definiciones.json#nota-espana-sanidad-2002, sistema/deficit-sec-fondos-seguridad-social.json#b9-mio-eur, sistema/deficit-sec-fondos-seguridad-social.json#b9-pc-gdp, sistema/deficit-definiciones.json#sec-registro-por-devengo

#### Saldo no financiero menos transferencias corrientes del Estado y OO. AA. (cálculo propio) (`saldo-no-financiero-menos-transferencias`)

- Texto: Resta al saldo presupuestario no financiero las transferencias corrientes que el Sistema recibe del Estado y de sus organismos autónomos. Es un cálculo de esta web que no equivale a ninguna definición publicada ni al saldo de un subconjunto de prestaciones.
- Criterio: Diferencia de dos series de la ejecución del presupuesto (derechos y obligaciones reconocidos).
- Datos: sistema/deficit-presupuestario-seguridad-social.json#saldo-presupuestario-no-financiero, sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes
- Leyenda de la fórmula «Saldo no financiero menos transferencias corrientes del Estado»:
  - S_t = S_nf − T
  - **S_t** · Saldo menos transferencias · Saldo no financiero tras restar las transferencias corrientes del Estado y de sus organismos autónomos; cálculo propio. · unidad: millones de euros
  - **S_nf** · Saldo no financiero · Saldo presupuestario no financiero del año. · unidad: millones de euros
  - **T** · Transferencias corrientes · Derechos reconocidos netos por transferencias corrientes del Estado y de sus organismos autónomos. · unidad: millones de euros

#### Derechos y obligaciones reconocidos, frente a recaudación y pagos (`derechos-reconocidos-netos`)

- Texto: La ejecución del presupuesto de la Seguridad Social publica dos cifras para cada concepto de ingreso, los derechos reconocidos netos y la recaudación neta, y dos para cada concepto de gasto, las obligaciones reconocidas y los pagos realizados. Las dos cifras de cada par no coinciden.
- Texto: Esta web usa los derechos y las obligaciones reconocidos: son importes reconocidos en la contabilidad presupuestaria, no la recaudación ni los pagos de caja. Las transferencias del Estado que se muestran son, por tanto, derechos reconocidos netos. Las fuentes consultadas no definen en qué momento se reconoce un derecho o una obligación.
- Criterio: Contabilidad presupuestaria de la ejecución del presupuesto.
- Datos: sistema/presupuesto-ss-ejecucion.json, sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes

#### Gasto en pensiones sobre el PIB (`gasto-sobre-pib`)

- Texto: Cociente entre el gasto en pensiones de una medida y el producto interior bruto a precios corrientes del mismo año, expresado en porcentaje. Para las medidas de la ejecución del presupuesto, el cociente es un cálculo de esta web con el PIB del INE; Eurostat y la OCDE publican directamente el porcentaje.
- Texto: El resultado depende de qué prestaciones entren en el numerador y de la evolución del PIB en el denominador.
- Criterio: Cálculo propio a partir de las obligaciones reconocidas y del PIB a precios corrientes.
- Datos: sistema/presupuesto-ss-ejecucion.json, macro/pib-ine.json#pib-corriente
- Leyenda de la fórmula «Gasto en pensiones sobre el PIB»:
  - g = (G) / (Y)
  - **g** · Gasto sobre el PIB · Gasto en pensiones de la medida elegida dividido entre el PIB del mismo año; se lee en tanto por cien. · unidad: porcentaje del PIB
  - **G** · Gasto en pensiones · Obligaciones reconocidas en el año por las pensiones de la medida, con o sin complemento a mínimos. · unidad: millones de euros
  - **Y** · PIB · Producto interior bruto a precios corrientes del mismo año, según el INE. · unidad: millones de euros

#### Gasto en pensiones y financiación de las pensiones (`gasto-frente-a-financiacion`)

- Texto: El gasto en pensiones responde a cuánto se paga en pensiones en un año. La financiación responde a otra pregunta: de dónde sale el dinero con el que se pagan ese gasto y el resto de gastos del sistema (cotizaciones, transferencias del Estado y otros ingresos).
- Texto: La ejecución del presupuesto de la Seguridad Social presenta las dos cosas por separado: los gastos, por lo que se paga (entre ellos, cada clase de pensión), y los ingresos, por su origen. Con esa clasificación no se puede decir qué parte de las pensiones paga cada ingreso: un gasto en pensiones más alto no dice por sí solo de dónde sale el dinero, y un ingreso no indica a qué gasto se destina.
- Criterio: —
- Datos: sistema/presupuesto-ss-ejecucion.json, sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes

#### Gasto en pensiones contributivas del Sistema, con complemento a mínimos (`gasto-pensiones-contributivas-con-complemento`)

- Texto: Suma de las obligaciones reconocidas por las pensiones contributivas del Sistema de la Seguridad Social (la fila de la ejecución que suma las cinco clases) y del complemento a mínimos de esas pensiones, que la ejecución anota en una fila propia. Es la referencia de esta web para el gasto contributivo porque el complemento se abona como parte de la pensión; es una convención de la web, no una definición oficial.
- Criterio: Contabilidad presupuestaria: obligaciones reconocidas del ejercicio, no pagos de caja. La suma de las dos filas es un cálculo de esta web.
- Datos: sistema/presupuesto-ss-ejecucion.json

#### Gasto en pensiones contributivas del Sistema, sin complemento a mínimos (`gasto-pensiones-contributivas-sin-complemento`)

- Texto: Obligaciones reconocidas en el año por las pensiones contributivas del Sistema de la Seguridad Social, según la ejecución de su presupuesto: la fila de la ejecución que suma las pensiones de las cinco clases.
- Criterio: Contabilidad presupuestaria: obligaciones reconocidas del ejercicio, no pagos de caja.
- Datos: sistema/presupuesto-ss-ejecucion.json

#### Gasto en prestaciones de vejez (Eurostat, ESSPROS) (`gasto-pensiones-esspros-vejez`)

- Texto: Gasto en prestaciones de protección social de la función «vejez» según la estadística europea de protección social (ESSPROS, siglas de la fuente en inglés), que publica Eurostat en porcentaje del PIB. La estadística clasifica las prestaciones por su función, es decir, por la necesidad que cubren.
- Criterio: Estadística de protección social publicada por Eurostat, en porcentaje del PIB.
- Datos: internacional/eurostat-espana.json#gasto-old-no-aplica-no-aplica-pc-gdp

#### Gasto en prestaciones de vejez y supervivientes (Eurostat, ESSPROS) (`gasto-pensiones-esspros-vejez-supervivientes`)

- Texto: Suma de las funciones «vejez» y «supervivientes» de la estadística europea de protección social (ESSPROS) que publica Eurostat, en porcentaje del PIB. La suma de las dos series es un cálculo de esta web.
- Criterio: Estadística de protección social publicada por Eurostat, en porcentaje del PIB.
- Datos: internacional/eurostat-espana.json#gasto-old-no-aplica-no-aplica-pc-gdp, internacional/eurostat-espana.json#gasto-srv-no-aplica-no-aplica-pc-gdp

#### Gasto público en pensiones (OCDE) (`gasto-pensiones-ocde`)

- Texto: Gasto público en pensiones que publica la OCDE en su serie de indicadores de pensiones, en porcentaje del PIB. El nombre del indicador en la fuente está en «Fuentes». En los años que tienen en común, sus valores coinciden con los de la tabla del informe sobre el gasto público en prestaciones en efectivo de vejez y de supervivientes.
- Criterio: Indicador publicado por la OCDE, en porcentaje del PIB.
- Datos: internacional/ocde-espana.json#pep-no-aplica-z-z-pt-b1gq, internacional/ocde-espana.json#pep-coincide-tabla-8-2

## B9 · Definiciones de «La hucha»

Ruta: `/hucha` (https://exequ.github.io/Pensiones/hucha) · Página: «La «hucha» de las pensiones». La respuesta habla de 8 definiciones nuevas; se incluyen las 10 que muestra la página (`DefinicionHucha`).

#### Fondo de Reserva de la Seguridad Social (`fondo-de-reserva`)

- Texto: Fondo que se constituye en la Tesorería General de la Seguridad Social para atender las necesidades financieras de las prestaciones contributivas. Es uno solo: no existe un fondo separado para el Mecanismo de Equidad Intergeneracional, cuya cotización aporta recursos al mismo Fondo de Reserva.
- Texto: La dotación del Fondo tiene tres componentes: los excedentes de ingresos de las entidades gestoras y servicios comunes que financian las prestaciones contributivas, las aportaciones de las mutuas colaboradoras con la Seguridad Social y lo que se recauda por la cotización finalista del Mecanismo de Equidad Intergeneracional. Cada componente se dota en años distintos: las mutuas aportan al Fondo cuando hay excedente y en algunos años no hubo aportación. Los rendimientos de las inversiones se integran en el Fondo y la serie los recoge aparte de las dotaciones.
- Texto: El valor del Fondo que muestra esta web es el que publican los informes a las Cortes Generales, a precio de adquisición y no a valor de mercado.
- Criterio: Valor a fin de año a precio de adquisición, tal como lo publican los informes a las Cortes Generales; dotaciones acumuladas por componente.
- Datos: sistema/fondo-reserva-anual.json, sistema/fondo-reserva-series.json#valor-fin-ano, parametros/mei-destino.json#destino-fondo-reserva

#### Disposición del Fondo de Reserva y límite anual del desembolso (`fondo-de-reserva-limite-de-desembolso`)

- Texto: La disposición de los activos del Fondo se destina en exclusiva a financiar las pensiones contributivas.
- Texto: A partir de un año que fija el texto refundido, la ley de presupuestos establece para cada ejercicio el desembolso anual del Fondo, como un porcentaje del PIB con un límite máximo que la norma da para cada año. Ese año marca el comienzo de los desembolsos anuales con tope: no es el año en que el Fondo se quede sin recursos ni un año a partir del cual pueda usarse sin límite. El límite es un tope y no una previsión de uso.
- Criterio: Límite máximo del desembolso anual de cada año, en porcentaje del PIB de ese mismo año.
- Datos: parametros/fondo-reserva-desembolso-maximo.json

#### Fondo en meses de gasto en pensiones (cálculo propio) (`fondo-en-meses-de-gasto`)

- Texto: Cálculo de esta web que expresa el valor del Fondo de Reserva a fin de año en meses de gasto en pensiones contributivas: divide el valor del Fondo entre el gasto medio de un mes del mismo año. Es una comparación de tamaños en un año concreto, con el Fondo a precio de adquisición; no dice cuánto tiempo podría sostener el Fondo las pensiones, porque el gasto no es constante.
- Criterio: El resultado depende de la medida del gasto: la referencia es el gasto contributivo con complemento a mínimos y el contraste, un cálculo aproximado con el número de pensiones y la pensión media.
- Datos: sistema/fondo-reserva-series.json#valor-fin-ano, sistema/presupuesto-ss-ejecucion.json
- Leyenda de la fórmula «Fondo en meses de gasto en pensiones»:
  - M_t = (F_t) / (g_t)
  - g_t = (G_t) / (n)
  - **M_t** · Fondo en meses de gasto · Número de meses de gasto en pensiones a los que equivale el valor del Fondo; cálculo propio. · unidad: meses
  - **F_t** · Valor del Fondo · Valor del Fondo de Reserva a fin de año, a precio de adquisición. · unidad: millones de euros
  - **g_t** · Gasto medio mensual · Gasto en pensiones contributivas del año dividido entre los meses del año. · unidad: millones de euros por mes
  - **G_t** · Gasto anual · Gasto en pensiones contributivas del año, según la medida elegida. · unidad: millones de euros
  - **n** · Meses del periodo · Número de meses que tiene el periodo con el que se mide el gasto. · unidad: meses

#### Fondo en meses de transferencias del Estado (cálculo propio) (`fondo-en-meses-de-transferencias`)

- Texto: Cálculo de esta web que expresa el valor del Fondo de Reserva a fin de año en meses de transferencias del Estado a la Seguridad Social: divide el valor del Fondo entre la transferencia media de un mes del periodo elegido. La medida principal usa las transferencias de todo el año y la secundaria, las del último trimestre del año. El resultado en trimestres es el resultado en meses dividido entre los meses que tiene un trimestre.
- Criterio: Valor del Fondo a precio de adquisición y transferencias corrientes del Estado y organismos autónomos en derechos reconocidos netos; los flujos trimestrales son diferencias entre acumulados de la ejecución.
- Datos: sistema/fondo-reserva-series.json#valor-fin-ano, sistema/presupuesto-ss-ejecucion.json
- Leyenda de la fórmula «Fondo en meses de transferencias»:
  - M_t = (F_t) / (t_m)
  - t_m = (T_p) / (n)
  - **M_t** · Fondo en meses de transferencias · Número de meses de transferencias a los que equivale el valor del Fondo; cálculo propio. · unidad: meses
  - **F_t** · Valor del Fondo · Valor del Fondo de Reserva a fin de año, a precio de adquisición. · unidad: millones de euros
  - **t_m** · Transferencia media mensual · Transferencias del periodo divididas entre los meses del periodo. · unidad: millones de euros por mes
  - **T_p** · Transferencias del periodo · Transferencias corrientes del Estado y de sus organismos autónomos del año completo o del último trimestre del año, en derechos reconocidos netos. · unidad: millones de euros
  - **n** · Meses del periodo · Número de meses que tiene el periodo con el que se miden las transferencias. · unidad: meses

#### Fondo menos deuda (cálculo propio) (`fondo-menos-deuda`)

- Texto: Cálculo de esta web, sin equivalente oficial: resta a fin de cada año la deuda de las Administraciones de Seguridad Social, según el Banco de España, al valor del Fondo de Reserva. Compara un activo con un pasivo. Es positivo si el Fondo supera a la deuda y negativo si la deuda supera al Fondo. No es un patrimonio neto contable ni el déficit de la Seguridad Social.
- Criterio: Dos saldos de fin de año de fuentes distintas y con criterios distintos: el Fondo a precio de adquisición y la deuda a valor nominal.
- Datos: sistema/fondo-reserva-series.json#valor-fin-ano, sistema/deuda-pde-seguridad-social.json#deuda-pde-fin-ano
- Leyenda de la fórmula «Fondo menos deuda»:
  - P_t = F_t − D_t
  - **P_t** · Fondo menos deuda · Valor del Fondo menos saldo de la deuda a fin de año; cálculo propio. Es negativo si la deuda supera al Fondo. · unidad: millones de euros
  - **F_t** · Valor del Fondo · Valor del Fondo de Reserva a fin de año, a precio de adquisición. · unidad: millones de euros
  - **D_t** · Deuda · Saldo a fin de año de la deuda de las Administraciones de Seguridad Social, según el Banco de España. · unidad: millones de euros

#### Deuda más transferencias acumuladas, o apoyo financiero del Estado (cálculo propio) (`deuda-mas-transferencias-acumuladas`)

- Texto: Cálculo de esta web, sin equivalente oficial: suma, a fin de cada año, el saldo de la deuda con el Estado, un pasivo que hay que devolver, y las transferencias corrientes del Estado y de sus organismos autónomos acumuladas desde un año de inicio que elige quien consulta, un flujo que no se devuelve. Las dos partidas se muestran juntas pero son de naturaleza distinta y el gráfico y la tabla las identifican por separado.
- Texto: El resultado es siempre positivo y cambia con el año de inicio. No es la cantidad total que el Estado ha desembolsado: la deuda incluye préstamos anteriores al año de inicio y las transferencias empiezan en él.
- Criterio: Un saldo de fin de año y un flujo acumulado, que no son partidas aditivas en sentido contable.
- Datos: sistema/deuda-pde-seguridad-social.json#deuda-pde-fin-ano, sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes
- Leyenda de la fórmula «Deuda más transferencias acumuladas»:
  - A_t = D_t + Σ[s desde a hasta t](T_s)
  - **A_t** · Deuda más transferencias acumuladas · Saldo de la deuda a fin de año más las transferencias acumuladas desde el año de inicio; cálculo propio. · unidad: millones de euros
  - **D_t** · Deuda · Saldo a fin de año de la deuda de las Administraciones de Seguridad Social, según el Banco de España. · unidad: millones de euros
  - **T** · Transferencias anuales · Transferencias corrientes del Estado y de sus organismos autónomos del año s, en derechos reconocidos netos. · unidad: millones de euros
  - **s** · Año que se suma · Cada año desde el de inicio hasta el año del resultado. · unidad: año
  - **a** · Año de inicio · Primer año de las transferencias acumuladas, que elige quien consulta. · unidad: año
  - **t** · Año del resultado · Año al que se refiere el resultado, con la deuda a fin de ese año. · unidad: año

#### Préstamos del Estado a la Seguridad Social (`prestamos-del-estado-a-la-seguridad-social`)

- Texto: Son préstamos que el Estado concede a la Tesorería General de la Seguridad Social. Según el Tribunal de Cuentas, se concedieron para cubrir gastos de gestión ordinaria cuando los recursos propios no bastaban. No son transferencias: la ejecución del presupuesto de la Seguridad Social los contabiliza como pasivos financieros de ingresos y el Banco de España los recoge en la deuda de la Seguridad Social, sin efecto en la deuda del conjunto de las Administraciones Públicas por ser operaciones entre subsectores.
- Texto: Los concedidos con las leyes de presupuestos recientes no devengan intereses y se cancelan en un plazo máximo que se cuenta desde el año siguiente al de su concesión. Los años concretos de cada préstamo están en el anexo de préstamos del Tribunal de Cuentas.
- Texto: Los préstamos más antiguos no se han devuelto, según el Tribunal de Cuentas: los que no tienen plazo de vencimiento siguen sin reintegrarse y los que lo tienen se han prorrogado de forma reiterada. Un real decreto-ley posterior concede un nuevo plazo de cancelación a varios de ellos. En las fuentes consultadas no consta ninguna cancelación ni conversión de estos préstamos en transferencias; constan una recomendación del Tribunal de Cuentas y la ampliación de plazo.
- Criterio: Pasivo a devolver, distinto de las transferencias, que son un flujo no reembolsable.
- Datos: sistema/prestamos-transferencias-tribunal-cuentas.json#origen-prestamos-gestion-ordinaria, sistema/prestamos-transferencias-tribunal-cuentas.json#condiciones-prestamos-recientes, sistema/prestamos-transferencias-tribunal-cuentas.json#prestamos-sin-devolver-y-prorrogados, parametros/prestamos-estado-seguridad-social.json#2021-plazo-maximo-anios, parametros/prestamos-plazo-ampliado-2026.json#apartado-1-plazo-anios, sistema/deuda-pde-seguridad-social.json#deuda-pde-fin-ano, sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes

#### Transferencias corrientes del Estado a la Seguridad Social (`transferencias-corrientes-del-estado`)

- Texto: Son aportaciones del presupuesto del Estado al presupuesto de la Seguridad Social y no se devuelven. La ejecución del presupuesto las registra como ingresos por transferencias corrientes y las clasifica por el organismo de origen: el Estado y sus organismos autónomos.
- Texto: El texto refundido de la Ley General de la Seguridad Social incluye entre los recursos del sistema las aportaciones del Estado consignadas en los presupuestos generales. Dispone que la modalidad no contributiva se financia con aportaciones del Estado y que las prestaciones contributivas se financian básicamente con cotizaciones y otros recursos propios, y, en su caso, con aportaciones del Estado para atenciones específicas. Clasifica entre las prestaciones no contributivas los complementos por mínimos de las pensiones.
- Criterio: Derechos reconocidos netos de la ejecución del presupuesto, por organismo de origen; el Tribunal de Cuentas las cifra por su finalidad.
- Datos: normativa/trlgss-financiacion.json#aportaciones-estado-presupuestos, normativa/trlgss-financiacion.json#no-contributiva-aportaciones-estado, normativa/trlgss-financiacion.json#contributivas-financiacion-basica, normativa/trlgss-financiacion.json#naturaleza-no-contributiva-minimos, sistema/presupuesto-ss-ejecucion.json, sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes

#### Derechos y obligaciones reconocidos, frente a recaudación y pagos (`derechos-reconocidos-netos`)

- Texto: La ejecución del presupuesto de la Seguridad Social publica dos cifras para cada concepto de ingreso, los derechos reconocidos netos y la recaudación neta, y dos para cada concepto de gasto, las obligaciones reconocidas y los pagos realizados. Las dos cifras de cada par no coinciden.
- Texto: Esta web usa los derechos y las obligaciones reconocidos: son importes reconocidos en la contabilidad presupuestaria, no la recaudación ni los pagos de caja. Las transferencias del Estado que se muestran son, por tanto, derechos reconocidos netos. Las fuentes consultadas no definen en qué momento se reconoce un derecho o una obligación.
- Criterio: Contabilidad presupuestaria de la ejecución del presupuesto.
- Datos: sistema/presupuesto-ss-ejecucion.json, sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes

#### Gasto en pensiones contributivas del Sistema, con complemento a mínimos (`gasto-pensiones-contributivas-con-complemento`)

- Texto: Suma de las obligaciones reconocidas por las pensiones contributivas del Sistema de la Seguridad Social (la fila de la ejecución que suma las cinco clases) y del complemento a mínimos de esas pensiones, que la ejecución anota en una fila propia. Es la referencia de esta web para el gasto contributivo porque el complemento se abona como parte de la pensión; es una convención de la web, no una definición oficial.
- Criterio: Contabilidad presupuestaria: obligaciones reconocidas del ejercicio, no pagos de caja. La suma de las dos filas es un cálculo de esta web.
- Datos: sistema/presupuesto-ss-ejecucion.json

## B11 · Definiciones de «Otros sistemas»

Ruta: `/otros-sistemas` (https://exequ.github.io/Pensiones/otros-sistemas) · Página: «Otros sistemas». La respuesta habla de 12 definiciones; se incluyen las 17 que aparecen en los componentes de la página (algunas se comparten con otras páginas).

#### Edad normal de jubilación (OCDE) (`edad-normal-de-jubilacion-ocde`)

- Texto: Edad a la que, según el cálculo de la OCDE, una persona accede a todos los componentes obligatorios del sistema de pensiones de su país, suponiendo que entra en el mercado laboral a la edad de entrada que fija el cálculo y que su carrera es ininterrumpida. La OCDE la publica en una versión actual y en otra futura, y por separado para hombres y para mujeres.
- Criterio: Edad modelo de la OCDE para una carrera ininterrumpida, no una edad observada.
- Datos: internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-definicion-edad-normal-jubilacion, internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-carrera-completa, internacional/ocde-pag.json

#### Edad efectiva de salida del mercado laboral (OCDE) (`edad-efectiva-de-salida-del-mercado-laboral-ocde`)

- Texto: Edad media a la que las personas trabajadoras de edad avanzada salen de la población activa, según la OCDE. La estima con los cambios en las tasas de actividad de cohortes sintéticas por grupos de edad, no con los niveles. Se refiere a la salida de la población activa y no a la edad en que se empieza a cobrar una pensión ni a una edad que fije una norma.
- Criterio: Medida estadística de la OCDE; la propia fuente advierte de que las cifras absolutas de un país deben interpretarse con cautela y de que son robustas las comparaciones entre países o a lo largo del tiempo dentro de un país.
- Datos: internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-definicion-edad-efectiva-salida, internacional/ocde-pag.json

#### Carrera ininterrumpida hasta la edad menor de la normativa (cálculo propio) (`carrera-ininterrumpida-hasta-la-edad-menor`)

- Texto: Meses que tendría una carrera sin interrupciones desde la edad de entrada en el mercado laboral que supone la OCDE hasta la edad menor de jubilación de la normativa española. Se compara con los meses cotizados que la normativa exige para jubilarse ordinariamente a esa edad menor: la edad de España en la OCDE y la edad ordinaria de la normativa responden a carreras distintas y por eso no se contradicen.
- Criterio: Cálculo propio con la edad de entrada que supone la OCDE y la edad menor de jubilación ordinaria de la normativa española.
- Datos: internacional/contraste-espana.json#meses-carrera-completa-desde-22-hasta-65, internacional/contraste-espana.json#carrera-jubilacion-65-propia-2025, internacional/ocde-supuestos-reposicion.json#ocde-pag-entrada-mercado-laboral-22
- Leyenda de la fórmula «Meses de una carrera ininterrumpida»:
  - C = (E − A) × m
  - **C** · Meses de carrera ininterrumpida · Meses de una carrera sin interrupciones entre la edad de entrada y la edad menor de jubilación; cálculo propio. · unidad: meses
  - **E** · Edad menor de jubilación · Edad menor de jubilación ordinaria de la normativa española: la que se aplica a quien acredita el periodo cotizado exigido para ella. · unidad: años
  - **A** · Edad de entrada · Edad a la que la OCDE supone que la persona modelo entra en el mercado laboral. · unidad: años
  - **m** · Meses por año · Número de meses de un año, para pasar de años a meses. · unidad: meses por año

#### Tasa de reposición teórica bruta (OCDE) (`tasa-de-reposicion-teorica-bruta-ocde`)

- Texto: Pensión bruta de una persona modelo, en porcentaje de sus ingresos brutos individuales antes de jubilarse, para un nivel de ingresos expresado como múltiplo del salario medio. Es un cálculo teórico de la OCDE, no la pensión de ninguna persona real.
- Texto: La persona modelo es una persona trabajadora soltera que entra en el sistema en el año de referencia a la edad de entrada que fija el cálculo y se jubila tras una carrera completa, con un salario que crece como el salario medio de la economía. La carrera dura desde esa edad hasta la edad normal de jubilación del país, de modo que su duración cambia de un país a otro. Los parámetros del sistema son los legislados y los supuestos económicos y de mortalidad los fija la OCDE.
- Criterio: Tasa teórica de la OCDE con los supuestos de su edición vigente; no equivale a un cociente entre pensiones y salarios observados.
- Datos: internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-trabajador-que-entra-en-2024, internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-carrera-completa, internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-duracion-carrera, internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-salario-relativo-constante, internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-salario-medio-definicion, internacional/ocde-pag.json

#### Tasa de reposición teórica neta (OCDE) (`tasa-de-reposicion-teorica-neta-ocde`)

- Texto: Valor neto de la pensión de la persona modelo, en porcentaje de sus ingresos netos individuales antes de jubilarse, una vez descontados los impuestos personales sobre la renta y las cotizaciones sociales que pagan las personas trabajadoras y las pensionistas. Por lo demás se mide como la tasa bruta.
- Criterio: Tasa teórica de la OCDE con los supuestos de su edición vigente.
- Datos: internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-tasa-neta-definicion, internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-politica-fiscal-constante, internacional/ocde-supuestos-reposicion.json#ocde-pag-2025-impuestos-pensionistas-en-perfiles, internacional/ocde-pag.json

#### Cociente entre pensión media y salario medio (cálculo propio) (`cociente-pension-media-salario-medio`)

- Texto: Cálculo de esta web con datos de España: la pensión media mensual de jubilación, multiplicada por el número de pagas anuales, dividida entre el salario medio anual según una de las cuatro definiciones de salario medio que se muestran. La pensión media es la de las altas iniciales del año o la de las pensiones en vigor a primero de diciembre, de ambos sexos.
- Texto: No es una tasa de reposición: compara medias de colectivos distintos (personas pensionistas o nuevas personas jubiladas, con carreras de duración diversa, frente a todas las personas trabajadoras del ámbito de cada fuente), no sigue a una persona ni a una carrera completa y no descuenta impuestos ni cotizaciones. Varía según la definición de salario medio.
- Criterio: Cálculo propio con datos observados; se compara con la tasa teórica de la OCDE solo como orden de magnitud.
- Datos: internacional/contraste-espana.json#pension-altas-sobre-salario-eaes, internacional/contraste-espana.json#pension-vigor-sobre-salario-eaes
- Leyenda de la fórmula «Cociente entre pensión media y salario medio»:
  - r = (P × n) / (S)
  - **r** · Cociente · Pensión media anualizada dividida entre el salario medio anual; cálculo propio. Se muestra en tanto por cien. · unidad: razón
  - **P** · Pensión media mensual · Pensión media mensual de jubilación de las altas iniciales del año o de las pensiones en vigor, de ambos sexos. · unidad: euros al mes
  - **n** · Número de pagas · Número de pagas anuales con las que se anualiza la pensión media mensual. · unidad: pagas al año
  - **S** · Salario medio anual · Salario medio anual según la definición de salario medio elegida. · unidad: euros al año

#### Cuentas nocionales (`cuentas-nocionales`)

- Texto: Esquema de aportación definida y de reparto: las cotizaciones de cada persona se anotan en una cuenta individual a la que se aplica una tasa de rentabilidad, pero ese saldo es un apunte contable y no está invertido en activos financieros. La OCDE precisa que los saldos existen solo en los libros de la institución gestora.
- Texto: Al jubilarse, el capital acumulado se convierte en una pensión mensual con una fórmula que depende de la esperanza de vida o de las tasas de mortalidad, de las reglas de indexación y de la tasa de descuento. Se diferencian de la capitalización en que el dinero de las cuentas no se invierte.
- Criterio: Descripción de un capítulo académico de un libro del Banco Mundial, de un documento de debate del Banco Mundial y de la OCDE; ninguna es una entrada de glosario, por lo que la confianza es media.
- Datos: internacional/glosario-conceptos.json#glosario-nocionales-palmer, internacional/glosario-conceptos.json#glosario-nocionales-palmer-cuentas, internacional/glosario-conceptos.json#glosario-nocionales-paag, internacional/glosario-conceptos.json#glosario-nocionales-paag-conversion, internacional/glosario-conceptos.json#glosario-nocionales-abcs

#### Diferencia con España (cálculo propio) (`diferencia-con-espana`)

- Texto: En la tabla de cada gráfico de países, la diferencia de un país es su valor menos el de España en la misma medida y el mismo año, con la unidad de la propia medida: puntos del PIB, años o puntos porcentuales. Un valor positivo significa que el país está por encima de España en esa medida; no dice cuál de los dos valores es preferible. La diferencia no se calcula si falta el dato de alguno de los dos.
- Criterio: Cálculo propio de esta web con los valores publicados por cada fuente; no se mezclan medidas de fuentes distintas.
- Datos: internacional/ocde-pag.json, internacional/eurostat-indicadores.json
- Leyenda de la fórmula «Diferencia con España»:
  - d = v_p − v_E
  - **d** · Diferencia con España · Valor del país menos valor de España, en la misma medida y el mismo año; cálculo propio. · unidad: unidad de la medida
  - **v_p** · Valor del país · Valor que publica la fuente para el país o el agregado en esa medida y año. · unidad: unidad de la medida
  - **v_E** · Valor de España · Valor que publica la misma fuente para España en esa medida y año. · unidad: unidad de la medida

#### Dos ejes de clasificación (`ejes-de-clasificacion-de-los-sistemas`)

- Texto: Las fichas de los países combinan dos criterios para describir un sistema: cómo se financia (reparto o capitalización) y cómo se determina la prestación (prestación definida o aportación definida). Los dos son independientes: una ficha describe un sistema de prestación definida con financiación de reparto (Portugal) y otra, un componente de aportación definida de capitalización junto a otro de aportación definida nocional de reparto (Suecia).
- Criterio: Clasificación que se deduce del uso de los términos en las fuentes consultadas.
- Datos: internacional/paises-sistemas.json#sistema-prt-1, internacional/paises-sistemas.json#sistema-swe-1

#### Pilares de un sistema de pensiones (`pilares-de-un-sistema-de-pensiones`)

- Texto: Capas en las que las fichas de los países agrupan los regímenes de un sistema de pensiones. El contenido de cada pilar no es el mismo en todos los países: en Dinamarca el primer pilar incluye un pequeño régimen de capitalización además de una pensión pública de prestación definida; en Polonia, los dos pilares de la parte obligatoria son el nocional y el de capitalización; en Alemania, el primer pilar es el sistema público de reparto ligado a los ingresos; en Francia hay un segundo pilar de reparto para las personas empleadas del sector privado y en los Países Bajos, un segundo pilar de pensión de empleo privada de capitalización.
- Criterio: Término tal como lo usan las fuentes consultadas; el número y el contenido de los pilares dependen de cada país.
- Datos: internacional/paises-sistemas.json#sistema-dnk-1, internacional/paises-sistemas.json#sistema-dnk-2, internacional/paises-sistemas.json#sistema-pol-1, internacional/paises-sistemas.json#sistema-deu-1, internacional/paises-sistemas.json#sistema-fra-2, internacional/paises-sistemas.json#sistema-nld-2

#### Gasto bruto en pensiones públicas proyectado (Ageing Report de la Comisión Europea) (`gasto-pensiones-ageing-report`)

- Texto: Gasto bruto en pensiones públicas en porcentaje del PIB que proyecta el Ageing Report de la Comisión Europea en su escenario de referencia. La fuente publica además, por separado, el gasto en pensiones de vejez y anticipadas, de incapacidad, de supervivencia y otras.
- Texto: Es una proyección publicada con su propia definición, no una cifra observada: no se une a las series de la ejecución del presupuesto del Sistema ni se presenta como su continuación.
- Criterio: Proyección publicada por la fuente, en porcentaje del PIB.
- Datos: demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-64, demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-65, demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-66, demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-67, demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-68

#### Gasto público en pensiones (OCDE) (`gasto-pensiones-ocde`)

- Texto: Gasto público en pensiones que publica la OCDE en su serie de indicadores de pensiones, en porcentaje del PIB. El nombre del indicador en la fuente está en «Fuentes». En los años que tienen en común, sus valores coinciden con los de la tabla del informe sobre el gasto público en prestaciones en efectivo de vejez y de supervivientes.
- Criterio: Indicador publicado por la OCDE, en porcentaje del PIB.
- Datos: internacional/ocde-espana.json#pep-no-aplica-z-z-pt-b1gq, internacional/ocde-espana.json#pep-coincide-tabla-8-2

#### Gasto público en pensiones proyectado (OCDE) (`gasto-pensiones-ocde-proyectado`)

- Texto: Proyección del gasto público en pensiones que publica la OCDE en su serie de indicadores de pensiones, en porcentaje del PIB. Es una proyección con las hipótesis de la OCDE, no una cifra observada, y es distinta de la del Ageing Report de la Comisión Europea, que tiene su propia definición.
- Texto: El nombre del indicador en la fuente está en «Fuentes».
- Criterio: Proyección publicada por la OCDE, en porcentaje del PIB.
- Datos: internacional/ocde-espana.json#ppep-no-aplica-z-z-pt-b1gq

#### Gasto en pensiones y financiación de las pensiones (`gasto-frente-a-financiacion`)

- Texto: El gasto en pensiones responde a cuánto se paga en pensiones en un año. La financiación responde a otra pregunta: de dónde sale el dinero con el que se pagan ese gasto y el resto de gastos del sistema (cotizaciones, transferencias del Estado y otros ingresos).
- Texto: La ejecución del presupuesto de la Seguridad Social presenta las dos cosas por separado: los gastos, por lo que se paga (entre ellos, cada clase de pensión), y los ingresos, por su origen. Con esa clasificación no se puede decir qué parte de las pensiones paga cada ingreso: un gasto en pensiones más alto no dice por sí solo de dónde sale el dinero, y un ingreso no indica a qué gasto se destina.
- Criterio: —
- Datos: sistema/presupuesto-ss-ejecucion.json, sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes

#### Gasto en pensiones sobre el PIB (`gasto-sobre-pib`)

- Texto: Cociente entre el gasto en pensiones de una medida y el producto interior bruto a precios corrientes del mismo año, expresado en porcentaje. Para las medidas de la ejecución del presupuesto, el cociente es un cálculo de esta web con el PIB del INE; Eurostat y la OCDE publican directamente el porcentaje.
- Texto: El resultado depende de qué prestaciones entren en el numerador y de la evolución del PIB en el denominador.
- Criterio: Cálculo propio a partir de las obligaciones reconocidas y del PIB a precios corrientes.
- Datos: sistema/presupuesto-ss-ejecucion.json, macro/pib-ine.json#pib-corriente
- Leyenda de la fórmula «Gasto en pensiones sobre el PIB»:
  - g = (G) / (Y)
  - **g** · Gasto sobre el PIB · Gasto en pensiones de la medida elegida dividido entre el PIB del mismo año; se lee en tanto por cien. · unidad: porcentaje del PIB
  - **G** · Gasto en pensiones · Obligaciones reconocidas en el año por las pensiones de la medida, con o sin complemento a mínimos. · unidad: millones de euros
  - **Y** · PIB · Producto interior bruto a precios corrientes del mismo año, según el INE. · unidad: millones de euros

#### Gasto en prestaciones de vejez y supervivientes (Eurostat, ESSPROS) (`gasto-pensiones-esspros-vejez-supervivientes`)

- Texto: Suma de las funciones «vejez» y «supervivientes» de la estadística europea de protección social (ESSPROS) que publica Eurostat, en porcentaje del PIB. La suma de las dos series es un cálculo de esta web.
- Criterio: Estadística de protección social publicada por Eurostat, en porcentaje del PIB.
- Datos: internacional/eurostat-espana.json#gasto-old-no-aplica-no-aplica-pc-gdp, internacional/eurostat-espana.json#gasto-srv-no-aplica-no-aplica-pc-gdp

#### Gasto en pensiones contributivas del Sistema, sin complemento a mínimos (`gasto-pensiones-contributivas-sin-complemento`)

- Texto: Obligaciones reconocidas en el año por las pensiones contributivas del Sistema de la Seguridad Social, según la ejecución de su presupuesto: la fila de la ejecución que suma las pensiones de las cinco clases.
- Criterio: Contabilidad presupuestaria: obligaciones reconocidas del ejercicio, no pagos de caja.
- Datos: sistema/presupuesto-ss-ejecucion.json

## B28 (d) · Edad de jubilación de la OCDE

Id: `edad-normal-de-jubilacion-ocde` (arriba, en B11) y `ocde-pag-2025-definicion-edad-normal-jubilacion` (`data/internacional/ocde-supuestos-reposicion.json`). Ruta: `/otros-sistemas` (https://exequ.github.io/Pensiones/otros-sistemas) · Página: «Otros sistemas».

Redacción literal de _Pensions at a Glance 2025_ que hay en el repositorio: «The normal retirement age is defined as the age of eligibility to all mandatory components of the pension system in 2024, assuming labour market entry at age 22 and an uninterrupted career.» (p. 202 del informe (pág. 204 del PDF); capítulo 6, indicador «Effective age of labour market exit»; https://doi.org/10.1787/e40274c1-en). Texto de la web: «Edad a la que, según el cálculo de la OCDE, una persona accede a todos los componentes obligatorios del sistema de pensiones de su país, suponiendo que entra en el mercado laboral a la edad de entrada que fija el cálculo y que su carrera es ininterrumpida. La OCDE la publica en una versión actual y en otra futura, y por separado para hombres y para mujeres.». La cita se copió de un documento descargado en una fase anterior; no se ha vuelto a comprobar en esta sesión (DOI no accesible: 403), de modo que sigue sin fuente verificada hasta que se contraste.

## B43 · Motivos de las lecturas y avisos obligatorios

Ruta: `/como-se-calcula` (https://exequ.github.io/Pensiones/como-se-calcula) · Página: «Cómo se calcula» (apartado «Lecturas que influyen») y Ruta: `/tu-pension` (https://exequ.github.io/Pensiones/tu-pension) · Página: «Tu pensión». Registro del motor (`src/engine/config/lecturas-por-defecto.json`): es el literal; la página muestra el motivo sin las citas de artículos y las pasa a «Fuentes» (`lecturas-sin-citas.ts`). Descripción del registro: Valor por defecto de cada lectura abierta del motor. «pendiente»: sin decidir (docs/REVISION_PRIORIZADA.md; puede llevar motivo si hay una decisión que documentar); «provisional»: decidida con confianza actuarial baja o media, abierta a revisión; «decidida»: decisión firme. El motivo de las no pendientes se muestra en la interfaz. Todo se registra en docs/DECISIONES_ACTUARIALES.md. Cambiar una decisión es cambiar `valor` (y `estado`, `fecha` y `motivo`) de una entrada; los motores y el registro de lecturas (src/engine/lecturas.ts) leen este fichero.

| Id                                                   | Valor                    | Estado      | Fecha      | Motivo (literal)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Pregunta                                        |
| ---------------------------------------------------- | ------------------------ | ----------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `jubilacion.baseMaxima`                              | compuesto                | decidida    | 2026-11-13 | Decidida por evidencia: las bases máximas oficiales de 2025 y 2026 coinciden con la lectura compuesta.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | param-base-maxima-incremento-futuro             |
| `jubilacion.pensionMaxima`                           | compuesto                | decidida    | 2026-11-13 | Decidida por evidencia: la pensión máxima oficial de 2026 coincide con el incremento constante.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | param-pension-maxima-incremento-futuro          |
| `jubilacion.referenciaBaseMinimaLagunas`             | mes-de-la-laguna         | decidida    | 2026-11-14 | Decisión del 14-11-2026, con confianza del 85 al 95 %. El art. 209.1.b integra con «la base mínima de cotización del Régimen General que corresponda al mes respectivo».                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | param-lagunas-integracion                       |
| `jubilacion.opcion25EnUltimoDia2040`                 | incluida                 | decidida    | 2026-11-14 | Decisión del 14-11-2026, con confianza del 85 al 95 %. La exposición de motivos del RDL 2/2023 habla de solicitudes «antes de 1 de enero de 2041», lo que deja dentro el último día de 2040.                                                                                                                                                                                                                                                                                                                                                                                                                                                        | param-opcion-25-anos-ventana                    |
| `jubilacion.lagunasAnterioresAlPrimerAlta`           | integrar                 | provisional | 2026-11-14 | Confianza media. El art. 209.1.b integra los «meses sin obligación de cotizar» sin excluir los anteriores a la primera alta. Confirmada el 14-11-2026 con confianza del 65 al 70 %. Cuarta tanda (19-11-2026): sigue provisional. Norma: art. 209.1.b TRLGSS («meses durante los cuales no hubiese existido obligación de cotizar», sin excluir los anteriores a la primera alta). Alternativa visible: ignorarlos.                                                                                                                                                                                                                                 | param-lagunas-integracion                       |
| `jubilacion.interpolacionIPC`                        | mensual-ine              | decidida    | 2026-11-14 | Decisión del 14-11-2026, con confianza del 85 al 95 %. El art. 209.1.d actualiza cada base con el IPC «desde el mes a que aquellas correspondan», lo que exige el índice mensual.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | param-actualizacion-bases                       |
| `jubilacion.actualizacionFactorMinimo`               | suelo-1                  | provisional | 2026-11-14 | Confianza media. Cambia el valor por defecto (antes sin-suelo): criterio de gestión observado en los nueve informes del autocálculo; el art. 209.1.d no lo dice; efecto de céntimos. Confirmada el 14-11-2026 con confianza del 70 %. Cuarta tanda (19-11-2026): sigue provisional. Apoyo: la práctica de los informes del autocálculo de la Seguridad Social; el art. 209.1.d TRLGSS solo habla de la evolución del IPC. Alternativa visible: sin suelo.                                                                                                                                                                                           | param-actualizacion-bases                       |
| `jubilacion.fraccionDemora`                          | desde-segundo-anio       | decidida    | 2026-11-14 | Decisión del 14-11-2026, con confianza del 85 al 95 %. El art. 210.2.a dice que «a partir del segundo año completo de demora» se computan los periodos de más de seis meses y menos de un año.                                                                                                                                                                                                                                                                                                                                                                                                                                                      | param-jubilacion-demora-reglas                  |
| `jubilacion.maximaDesde2051`                         | incremento-acumulado     | decidida    | 2026-11-13 | Confianza alta. El último párrafo habla de «incremento total de 30 puntos»; la lectura anual literal sumaría más del doble.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | param-pension-maxima-incremento-2051-2065       |
| `jubilacion.salvaguardaDT34`                         | A                        | pendiente   | 2026-11-16 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | param-jubilacion-coeficientes-voluntaria-limite |
| `incapacidad.edadFiccion`                            | carrera-proyectada       | decidida    | 2026-11-13 | Decidida por evidencia: las dos lecturas dan el mismo resultado en todo el dominio soportado.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | param-incapacidad-permanente-reglas             |
| `incapacidad.computoFiccion`                         | meses                    | provisional | 2026-11-14 | Decisión del 14-11-2026, con confianza del 60 al 70 %. El art. 197.1.b habla de «los años que le resten», pero la escala del art. 210.1 es por meses. Cuarta tanda (19-11-2026): sigue provisional. Norma: art. 197.1.b TRLGSS («los años que le resten») frente a la escala por meses del art. 210.1. Alternativa visible: años completos.                                                                                                                                                                                                                                                                                                         | param-incapacidad-permanente-reglas             |
| `incapacidad.divisorPeriodoCorto`                    | coeficiente-rd-1799-1985 | decidida    | 2026-11-14 | Decisión del 14-11-2026, con confianza del 85 al 95 %. El art. 197.2 manda calcular «de forma análoga» sin fijar el divisor; el divisor lo fija el RD 1799/1985.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | param-incapacidad-permanente-reglas             |
| `incapacidad.lagunasAccidenteNoLaboral`              | sin-integrar             | provisional | 2026-11-16 | Decisión del 16-11-2026, con confianza del 60 %. El reglamento de 1985 deja la base reguladora de la total, la absoluta y la gran invalidez por accidente no laboral en alta en las normas anteriores a la Ley 26/1985 (art. 5.4, párrafo 2.º, del RD 1799/1985), y el art. 7.1 del Decreto 1646/1972 no menciona lagunas. El art. 5.5 del mismo reglamento integra las lagunas en otras pensiones, y esa lectura queda como alternativa. Cuarta tanda (19-11-2026): sigue provisional. Normas: RD 1799/1985, art. 5.4, párrafo segundo, y Decreto 1646/1972, art. 7.1. Alternativa visible: integrar las lagunas por el art. 5.5 del RD 1799/1985. | param-incapacidad-permanente-reglas             |
| `incapacidad.redondeoEdadCarencia`                   | sin-redondeo             | decidida    | 2026-11-19 | Decisión del 19-11-2026 (cuarta tanda). El art. 195.3 TRLGSS mide el periodo exigido con el «tiempo transcurrido» entre fechas, sin redondeo a medios años; el redondeo del art. 4.1 del RD 1799/1985 era de las reglas que el art. 195 sustituyó. Antes, provisional desde el 14-11-2026.                                                                                                                                                                                                                                                                                                                                                          | param-incapacidad-permanente-reglas-carencia    |
| `incapacidad.diasCotizadosParcial`                   | naturales                | provisional | 2026-11-14 | Decisión del 14-11-2026, con confianza del 60 al 70 %. La vida laboral cuenta días de alta, es decir, días naturales. Cuarta tanda (19-11-2026): sigue provisional. Norma: art. 195.2 TRLGSS (periodo mínimo en días). Alternativa visible: treinta días por mes.                                                                                                                                                                                                                                                                                                                                                                                   | param-incapacidad-permanente-reglas-carencia    |
| `supervivencia.ventanaBaseReguladora`                | anterior-al-mes-previo   | decidida    | 2026-11-14 | Decisión del 14-11-2026, con confianza del 85 al 95 %. El art. 228 toma el periodo «anterior al mes previo al del hecho causante».                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | param-supervivencia-reglas                      |
| `supervivencia.diasCotizados`                        | naturales                | provisional | 2026-11-14 | Decisión del 14-11-2026, con confianza del 60 al 70 %. La vida laboral cuenta días de alta, es decir, días naturales. Cuarta tanda (19-11-2026): sigue provisional. Norma: art. 219.1 TRLGSS (periodo de cotización en días). Alternativa visible: treinta días por mes.                                                                                                                                                                                                                                                                                                                                                                            | param-supervivencia-reglas                      |
| `supervivencia.carenciaOrfandad`                     | sin-carencia             | decidida    | 2026-11-13 | Confianza alta. El art. 224.1 TRLGSS pide alta, situación asimilada o pensionista; solo importa el art. 219.1, párr. 2.º, no los 500 días del RD 1647/1997.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | param-supervivencia-reglas                      |
| `supervivencia.carenciaFamiliaresAccidenteNoLaboral` | exigir                   | provisional | 2026-11-14 | Confianza baja. El art. 226.1 remite solo al art. 219.1, párr. 2.º; la Orden de 1967 solo exime el accidente de trabajo y la enfermedad profesional. Confirmada el 14-11-2026 con confianza del 70 %. Cuarta tanda (19-11-2026): sigue provisional. Normas: art. 226.1 TRLGSS (remite al párrafo segundo del art. 219.1) y art. 22.1 de la Orden de 13/02/1967. Alternativa visible: exenta.                                                                                                                                                                                                                                                        | param-supervivencia-reglas                      |
| `supervivencia.reduccionViudedad70`                  | no-inferior-52           | decidida    | 2026-11-13 | Confianza alta. Sin suelo, quien cumple los requisitos del 70 % cobraría menos que quien no los cumple (lectura sistemática).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | param-supervivencia-reglas-cuantia              |
| `supervivencia.comparacionCompensatoria`             | anual                    | provisional | 2026-11-14 | Confianza baja. La viudedad de catorce pagas y la compensatoria de doce se comparan por lo cobrado al año; sin criterio publicado del INSS. Confirmada el 14-11-2026 con confianza del 65 %. Cuarta tanda (19-11-2026): sigue provisional. Norma: art. 220.1 TRLGSS (la viudedad se disminuye hasta la cuantía de la compensatoria). Alternativa visible: comparación mensual.                                                                                                                                                                                                                                                                      | param-supervivencia-reglas-cuantia              |
| `supervivencia.incrementoFamiliares`                 | porcentaje-viudedad      | decidida    | 2026-11-13 | Confianza alta. El art. 23.2 de la Orden de 1967 remite al art. 17.2; art. 233.1 TRLGSS.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | param-supervivencia-reglas-cuantia              |
| `supervivencia.reduccionLimiteConjunto`              | orfandad                 | provisional | 2026-11-14 | Confianza baja. El art. 18 de la Orden de 1967 no dice qué se reduce; el art. 17 tampoco (texto incorporado en la Fase 2-E); apoyo solo en el art. 229.3. Confirmada el 14-11-2026 con confianza del 65 %. Cuarta tanda (19-11-2026): sigue provisional. Normas: art. 229.3 TRLGSS y art. 18 de la Orden de 13/02/1967. Alternativa visible: reducción proporcional.                                                                                                                                                                                                                                                                                | param-supervivencia-reglas-limites              |
| `no-contributivas.baseRentasCompatibles`             | cuantia-integra          | decidida    | 2026-11-13 | Decidida por evidencia: la guía del IMSERSO de 2026 aplica el porcentaje sobre el importe anual de la pensión.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | param-pnc-reglas                                |
| `no-contributivas.limiteTrabajo`                     | cuantia-integra          | decidida    | 2026-11-13 | Decidida por evidencia: la guía del IMSERSO suma el IPREM y la cuantía íntegra y cifra el límite.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | param-pnc-reglas                                |
| `no-contributivas.rentasConTrabajoEnCuatroAnios`     | sustituye-364-2          | decidida    | 2026-11-13 | Confianza alta. El propio art. 364.2 acaba con «salvo lo dispuesto en el artículo 366».                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | param-pnc-reglas                                |
| `no-contributivas.limiteConTerceraPersona`           | con-complemento          | provisional | 2026-11-14 | Confianza baja. El texto del art. 363.1.d apunta a sin complemento; el valor se apoya solo en la guía del IMSERSO. Confirmada el 14-11-2026 con confianza del 55 %. Se prevé cerrarla con el real decreto de revalorización de 2026. Cuarta tanda (19-11-2026): sigue provisional. Apoyo: la guía del IMSERSO; el art. 363.1.d TRLGSS remite al art. 364.1, más cerca de la alternativa. Alternativa visible: sin complemento.                                                                                                                                                                                                                      | param-pnc-reglas                                |
| `mei.baseMEI`                                        | base-cotizacion          | decidida    | 2026-11-13 | Confianza alta. Art. 127 bis TRLGSS: lo que supera la base máxima tributa por la cuota de solidaridad (art. 19 bis).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | param-mei-reglas                                |

Aviso de «pendiente de revisión» (`pendiente-de-revision`; etiqueta que acompaña a las afirmaciones sin revisar): Etiqueta que lleva una tarjeta de esta página cuando alguna de sus afirmaciones no se ha podido verificar todavía con una fuente consultada, o cuando su redacción espera todavía la revisión técnica del autor de la web. La etiqueta se calcula a partir del registro de afirmaciones de la web. No dice si lo que muestra la tarjeta coincide o no con las fuentes: indica solo que esa revisión no ha terminado.
