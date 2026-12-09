# Respuesta de la consulta actuarial consolidada (9-dic-2026)

Texto íntegro devuelto por el chat actuarial del proyecto. Formato: OK / CAMBIAR / SIN FUENTE por punto. Las citas normativas y jurisprudenciales deben comprobarse en el texto del BOE antes de usarse en la web.

Tengo el repo actualizado (M7 fusionado en el PR #74). He leído `PENDIENTES_COORDINADOR.md`, la especificación de M7, `DECISIONES_ACTUARIALES.md` y las 37 afirmaciones pendientes de `claims-web.json`. Al revisar M7 he encontrado dos problemas que conviene resolver antes de publicar cifras: la configuración del contraste con el tema 9 (A10) y la calibración de k con una tabla de año COVID (A6).

## Bloque A

**A1 · Tipo imputable a jubilación — OK provisional; CAMBIAR a año a año en cuanto haya datos.**

- El 18,5 % sale del resumen del temario sin verificar en la diapositiva. Como cifra es SIN FUENTE: hay que citar la publicación del tema 9 y atribuirla.
- Ninguna norma separa qué parte de la cotización de contingencias comunes financia la jubilación, así que cualquier método es un reparto propio y debe rotularse así.
- Método recomendado, año a año: tipo de contingencias comunes total del año × (obligaciones de jubilación ÷ obligaciones de las prestaciones financiadas con contingencias comunes, sin complemento a mínimos). Datos: ejecución 2018-2025 y liquidaciones 2010-2016. Para 1986-2009, el primer valor disponible, con aviso.
- La fórmula con viudedad es coherente con ese método. Rango: imputable abajo, total arriba.

**A2 · Empresa sí, MEI no — OK.**

- La de la empresa cuenta: es cotización por el trabajador.
- El MEI fuera de la medida principal, porque «no será computable a efectos de prestaciones» (art. 127 bis TRLGSS). Como variante para la cohorte de 2001, donde pesa 40 años; en la de 1961 apenas pesa.

**A3 · Descuento 0 %, 1 % y 2 % — OK.**

- La TIR, que no necesita tipo de descuento, debe ser la medida principal; el MWR, con esos tres tipos como rango.
- No añadiría el rendimiento de la deuda: es otro concepto (coste de oportunidad) y abre un debate que la página no necesita.

**A4 · Complemento a mínimos — principal: sin él.**

- Es criterio profesional. El complemento es prestación no contributiva, financiada por el Estado, y el cociente mide lo cobrado por lo cotizado.
- La versión «con complemento» se muestra al lado solo en la persona A, que es donde cambia, con la frase: «el complemento lo paga el Estado, no las cotizaciones».

**A5 · Viudedad — OK, con un cambio de coherencia.**

- 52 % como principal.
- El 60 % (RD 900/2018) exige 65 años o más, no tener otra pensión pública y rentas bajo el límite. El 70 % exige cargas familiares; descartarlo a esas edades.
- **Incoherencia:** el supuesto S10 («cónyuge sin pensión propia ni rentas») cumple los requisitos del 60 % desde que el cónyuge tiene 65 años. Dos salidas: suponer que el cónyuge tiene pensión propia (52 %, principal) o dar la variante del 60 % desde que cumple 65.
- La base reguladora del causante pensionista es la de su pensión, revalorizada con las revalorizaciones de las pensiones de muerte y supervivencia (Decreto 1646/1972, art. 7.3). En términos reales, constante: lo que ya hace M7.
- La diferencia de edad de 2 años es SIN FUENTE. El dato está en el INE (Movimiento Natural de la Población, edad de los contrayentes), por descargar.
- Vidas independientes y la exclusión de la viudedad causada antes de jubilarse: OK. La medida a priori queda algo baja por esa exclusión; decirlo.

**A6 · Mortalidad de pensionistas k·q — CAMBIAR la calibración.**

- k se calibra contra la tabla INE 2020, un año de mortalidad anormalmente alta (COVID). Las tablas VVRP son de 2015-2020. El cociente sale demasiado bajo y, aplicado a tablas de cohorte de años normales, rebaja de más la mortalidad de los pensionistas: infla la TIR.
- Recalibrar contra la media de 2015-2019 del INE, o contra la de 2018 si solo se puede una tabla.
- Además, una sola ä₆₅ fija un solo momento de la tabla, no su forma por edades. Decirlo en el aviso.
- La asignación de cuartiles (mínima → bajo, media → total, máxima → alto) es razonable.
- Descarga de las VVRP: SIN FUENTE. Lo más probable es que estén en el material de Vidal-Meliá, Ventura-Marco, Regúlez y Pérez-Salamero (2023) o en su documento de trabajo. No lo he podido comprobar; si no están publicadas, hay que pedírselas a los autores.

**A7 · Qué medida se llama FdEA — SIN FUENTE.**

- Hace falta el texto de Devesa et al. (2025) para ver qué definen. No lo cito de memoria.
- Criterio mientras tanto: para la «persona de 65 años hoy», la medida natural es la **condicionada a llegar a la jubilación**, porque esa persona ya ha llegado. Para «quien empieza a cotizar», la **a priori**.
- Si el artículo define el FdEA de otra forma, se usa su nombre solo para su medida y la otra se llama por su descripción.

**A8 · Base mínima — OK: grupos 4 a 11.**

- Es el mínimo del Régimen General: los grupos 4-7 tienen base mensual y los 8-11 la misma base diaria por 30.
- Los grupos 1-3 tienen bases mínimas más altas por categoría profesional y no representan «base mínima».

**A9 · Hueco de datos 1986-1999 — CAMBIAR: cerrarlo antes de publicar cifras.**

- No afecta a la pensión: la ventana de la base reguladora de 2026 empieza en 2001.
- Sí afecta a 14 de los 40 años de cotización, que son los más capitalizados.
- Faltan las bases mínimas y máximas y los tipos de 1986-1999, de las órdenes anuales de cotización (BOE).
- La retropolación de la base media de 1995 a 2017 con la remuneración por asalariado vale si usa tasas de variación y no niveles. Avisar de que entra en la ventana de la persona B y mueve también su pensión.
- Mortalidad de 2025 con la tabla de 2024 y, después de 2075, la de 2075: OK.

**A10 · Diferencia con el tema 9 — no es aceptable sin investigar: hay que buscar la causa.**

- La diferencia es uniforme: unas −0,4 puntos en las ocho comparaciones. Eso apunta a una causa sistemática, no al ruido de la configuración.
- **El contraste no reproduce la configuración del tema.** `contraste_tema9` usa mortalidad del INE **de cohorte**, y el tema usa la **tabla INE 2020**. Con la de cohorte la gente vive más, lo que debería _subir_ la TIR. Al igualar la mortalidad, la diferencia probablemente crecerá.
- Causas candidatas, por orden:
  1. Las cotizaciones de 1986-1999 con el valor real del año 2000 (A9). En la persona C se ve claro: tiene la misma pensión que el tema (la máxima de 2023, 3.058,81 €) y aun así sale −0,43.
  2. El 18,5 % constante frente al tipo año a año. Si el tipo era menor al principio, la media pesa de más en los años que más capitalizan.
  3. La convención de pagos anuales frente a mensuales (efecto pequeño).
- Para la web, cuando cuadre:
  - **Cifra principal:** TIR a la jubilación de la cohorte de 1961, mortalidad del INE.
  - **Rango:** tipo imputable frente a total, INE frente a pensionistas, y el MWR al 0-2 %.
- Hasta que el contraste cuadre o se explique, M7 debe llevar confianza baja según el criterio de modelos.

**A11 · DT 39.ª.4 y «acumulativos» — OK las dos.**

- La tabla de 2051-2065 se lee como incremento acumulado: el último párrafo de la DT 39.ª.4 habla de «un incremento total de 30 puntos».
- «Acumulativos» se lee como compuesto: la máxima oficial de 2026 (3.359,60) lo confirma.

**A12 · DT 34.ª — OK A por defecto, estado pendiente, mostrando B.**

- El argumento de `DECISIONES_ACTUARIALES` es sólido: con B, la frase de la salvaguarda no tendría efecto nunca.
- Antes propuse B como número único por prudencia. Retiro esa propuesta: A es la lectura que da efecto a la norma. Sigue faltando un criterio del INSS.

**A13 · Definiciones del tema 7 — OK, con cautelas; SIN FUENTE la primaria.**

- Cautelas de redacción:
  1. Atribuirlas a la literatura publicada (Boado-Penas, Valdés-Prieto y Vidal-Meliá, 2008; Vidal-Meliá, Boado-Penas y Settergren, 2009), no a los apuntes. Hay que descargar esos artículos.
  2. Decir que son definiciones académicas, no legales, y que España no publica un balance actuarial oficial.
  3. Pérdida actuarial y saldo de caja son conceptos distintos.
  4. El ratio de 0,78 de 2018 es un resultado de un estudio, con sus hipótesis.
- El criterio de «sostenible» del apartado 7 sirve como **definición atribuida**, no como veredicto de la web. Con legislación vigente, el MEI ya es una subida de cotización legislada, y las transferencias del Estado son financiación prevista por la ley. Aplicado sin matices, el criterio da un veredicto. Se presenta así: «según la definición de [autores], un sistema es sostenible si…; con legislación congelada, M4 proyecta…», sin conclusión.

**A14 · Mensaje central — CAMBIAR la redacción.**

- Lo que dicen las normas:
  - Art. 41 CE: un régimen público que «garantice la asistencia y prestaciones sociales suficientes ante situaciones de necesidad».
  - Art. 50 CE: «pensiones adecuadas y periódicamente actualizadas».
  - Los dos son principios rectores (capítulo III del título I). Por el art. 53.3 CE, solo se pueden alegar ante los tribunales según lo que dispongan las leyes que los desarrollen.
- Lo que dice el Tribunal Constitucional: la doctrina de las SSTC 103/1983 y 65/1987 configura la acción protectora como una función de Estado. En la STC 134/1987 se planteó que garantizar las mismas prestaciones a quienes han realizado cotizaciones superiores que a quienes las han efectuado inferiores vulneraría la igualdad. Recuerdo que el Tribunal desestimó la cuestión, pero hay que leer los fundamentos antes de citarlo.
- Matiz clave: la Constitución sí garantiza _suficiencia y actualización_, aunque como principio rector. Lo que **no garantiza** es una relación con lo cotizado. «Nada garantiza una pensión» sería falso; «nada garantiza una pensión _acorde a lo cotizado_» es defendible.
- Escala de grado de las afirmaciones:
  1. Lo que dice la norma (verificable).
  2. Consenso técnico.
  3. Resultado de un estudio, atribuido.
  4. Opinión, en caja de interpretación.
- Redacción propuesta: «Ninguna norma garantiza que la pensión futura guarde una relación determinada con lo cotizado: la Constitución encarga pensiones suficientes y actualizadas, y la fórmula concreta la fija la ley, que puede cambiar».

**A15 · Reformulación de la respuesta de la tanda B sobre R14:**

> «Separar demografía y tasa: afiliados = población en edad de trabajar × tasa de afiliación. La variación se reparte en una parte por la población y otra por la tasa. Después, contribuciones al crecimiento de los afiliados por grupo (nacionalidad, jornada, contrato), cada corte por separado. Los cortes no son aditivos entre sí, porque una misma persona pertenece a varios grupos, y no se suman. "Empleo" no es un factor aparte, es el resultado; "inmigración" se mide solo como afiliados extranjeros, no como flujo migratorio. El denominador (pensiones) se descompone aparte, con altas y bajas.»

Esa respuesta decía «población en edad de trabajar», no «todas las edades». Ver B20.

## Bloque B

**R5 · Tipos de pensión**

- **B1** Leyenda de la fórmula de jubilación y valores transitorios — SIN FUENTE: necesito el texto publicado. Debe coincidir con los símbolos del art. 209.1 (B_i, I_i, i = 1…n) y tomar n y el divisor de la DT 40.ª desde `/data`.

**R6 · Cómo se calcula**

- **B2** `web-como-efecto-meses-demora` — OK. El 4 % se suma al porcentaje de la escala (art. 210.2.a), así que el cambio relativo es 4 ÷ p. Con p = 100 % es correcto. Añadir una línea: «con un porcentaje menor, el cambio relativo es mayor». La pensión máxima, en nota.
- **B3** Leyenda de las fórmulas de modalidades — SIN FUENTE: falta el texto.
- **B4** Pago único fuera de la tabla — OK: no se expresa en porcentaje de la pensión.

**R7 · Financiación y déficit**

- **B5** `web-def-sec-sin-clases-pasivas` — SIN FUENTE. La tabla de sectorización del Banco de España describe el S.1314 como Tesorería General y demás entidades gestoras (incluidas las mutuas de accidentes de trabajo y enfermedades profesionales), Servicio Público de Empleo Estatal y Fondo de Garantía Salarial. No nombra Clases Pasivas, pero no decir algo no es negarlo. Fuente que lo cerraría: el inventario de entes del sector público de la IGAE o su clasificación funcional (COFOG) por subsectores. Prueba con datos: si el gasto en vejez de la Administración Central es del orden del gasto de Clases Pasivas, queda corroborado. Mientras, no se muestra.
- **B6** 13 definiciones y 4 leyendas — SIN FUENTE: necesito los textos.
- **B7** «Con criterio de devengo» en Mitos — CAMBIAR: no quitarlo de Mitos. Añadirlo a la definición del módulo: el SEC registra por devengo, y eso es lo que lo distingue de la caja.

**R8 · La hucha**

- **B8** `web-def-mutuas-cada-anio` — CAMBIAR. Mi afirmación del 19-11 era incorrecta: los datos no muestran aportación en 2019-2022. Redacción: «Las mutuas aportan al Fondo cuando hay excedente; en algunos años no hubo aportación (2019 a 2022)».
- **B9** 8 definiciones nuevas — SIN FUENTE: necesito los textos.
- **B10** Préstamos de 2017 a 2023 sin vencer, afirmado a fin de 2023 — OK.

**R10 · Otros sistemas**

- **B11** Título «según cada fuente» y criterio 1 — OK. Las 12 definiciones, SIN FUENTE (necesito los textos).

**R10b · Otros sistemas ampliado**

- **B12** `web-def-glosario-conceptos-generales` — OK: atribuidas, con confianza media.
- **B13** `web-r10b-ocde-pep-tabla-8-2` — SIN FUENTE. Prueba sencilla para Claude Code: comparar los valores de la base de datos con los de la tabla 8.2 en los años comunes. Si coinciden en todos los países, la equivalencia queda verificada por los datos.
- **B14** `web-r10b-tabla9-ageing-esp` — OK. Es un solo documento que pone las dos medidas juntas y publica la diferencia; el criterio de no mezclar es para series de fuentes distintas.
- **B15** `web-r10b-eeuu-fuente-primaria` — OK, con confianza media: «según el resumen del CRS de [fecha], basado en el Trustees Report 2026». La fecha de agotamiento es una proyección: decirlo.
- **B16** `web-r10b-principios` — CAMBIAR el rótulo: «¿Con qué índice se revalorizan las bases de cotización?» en lugar de «¿revaloriza con el rendimiento del sistema?», que mete un juicio. La fila de contingencias, OK.
- **B17** `web-r10b-principios-origen-marco` — CAMBIAR: presentarlo como criterio propio de la web, sin atribuirlo. La publicación localizada usa cuatro principios, no cinco.
- **B18** `web-r10b-principios-eeuu-vacios` — OK con «no se indica».
- **B19** `web-r10b-mfa-paag-2021` — SIN FUENTE: hace falta _Pensions at a Glance_ 2021, capítulo de mecanismos de ajuste. Glosario de Vidal-Meliá (`web-r10b-glosario-vidal-melia`): OK con el capítulo de Holzmann y Palmer.

**R14 · Cotizantes**

- **B20** `web-r14-poblacion-tasa` — CAMBIAR el denominador a la **población de 16 a 64 años**. Con todas las edades, el envejecimiento entra en la «tasa» y la descomposición pierde sentido. La población a 1 de julio es correcta frente a afiliados medios. El «resto» (apátridas, nacionalidad que no consta) entra en el total y no se descompone aparte.
- **B21** `web-r14-cortes-no-aditivos` — OK la redacción. Añadir: «la adquisición de la nacionalidad pasa afiliados de un grupo a otro sin que cambie el total».
- **B22** `web-r14-serie-larga-cociente` — OK: son dos stocks a fechas coherentes. La media anual, como alternativa en nota.
- **B23** `web-r14-serie-larga-dia-uno` — OK, con la frase «se deduce de la coincidencia con la serie de la Seguridad Social».
- **B24** `web-r14-contraste-diciembre-2021` — CAMBIAR: usar el valor de la Seguridad Social. Es la fuente primaria de la afiliación y es coherente con noviembre y con enero. La diferencia, anotada en `DISCREPANCIAS`.
- **B25** `web-r14-efecto-sustitucion-jubilacion` — OK el nombre, con la nota de que no se ajusta por revalorización. **B26** `web-r14-def-sustitucion-factores`: OK sin versión deflactada. Haría falta la revalorización por cohorte, que no se publica.
- **B27** `web-r14-factores-contrato-jornada` — SIN FUENTE. Quitar la frase hasta tener una publicación que lo diga.

**R11 · Mitos y realidades**

- **B28** Las cinco definiciones no sustituidas:
  - (a) Capacidad de financiación: ver B7.
  - (b) Disposiciones del Fondo: son dos conceptos. El importe retirado cada año es un dato; la regla legal y el tope del art. 121.2 son norma. Mantener las dos, con nombres distintos.
  - (c) Gasto proyectado de la OCDE: CAMBIAR, una definición propia para la proyección de la OCDE, separada de la del Ageing Report.
  - (d) Edad de jubilación de la OCDE: usar la redacción literal de _Pensions at a Glance_, que está en el repo. SIN FUENTE hasta comprobarla.
  - (e) Alternativa 1: la misma definición en dos publicaciones. OK, con la nota de 2021 (B24).
- **B29** Matices de las doce sustituidas — OK si el gráfico del Fondo sigue rotulando «a 31 de diciembre». Si el gráfico muestra la UE-27, recuperar esa mención.
- **B30** Etiqueta «pendiente de revisión» — OK: la nota única por página que propuse el 19-11. Si es por tarjeta, una etiqueta neutra con el mismo estilo que «revisada».
- **B31** Pobreza:
  - Eurostat usa el 60 % de la mediana nacional de la renta disponible equivalente, y la OCDE el 50 %. Es la definición estándar, pero hay que citar el glosario y los metadatos descargados de cada una.
  - **`web-mitos-r11-pobreza-misma-fuente` — CAMBIAR.** El agregado de la UE-27 no tiene un umbral único: se calcula con el umbral nacional de cada país. No se puede decir «mismo umbral» para la UE. Comprobarlo en los metadatos de Eurostat.
  - INE, con y sin alquiler imputado: OK como está.
- **B32** `web-mitos-r11-solvencia-contrasintuitivo` — OK atribuido al documento de trabajo ICAE n.º 2105 (2021), con el año. Las hipótesis que lo condicionan: SIN FUENTE, hace falta el artículo de 2023.
- **B33** `web-mitos-r11-ocde-transferencias` y `-brecha` — OK como lecturas atribuidas. La cifra «EU 15.6 billion» se reproduce como figura en el documento, sin corregirla. No se concilia con la ejecución.

**RC · Escala del gasto**

- **B34** Denominador: contributivo con complemento a mínimos como único denominador — OK.
- **B35** `web-rc-gf10-incluye-pensiones-denominador` — OK con esta forma: «las cinco clases corresponden a grupos de la división de protección social (incapacidad, vejez, supervivientes)». Sin afirmar que los perímetros coincidan. `web-rc-numerador-denominador-perimetros`: OK remitir a las definiciones.
- **B36** `web-rc-categorias-sec-impuestos-espana` — CAMBIAR «equivale» por «corresponde principalmente a». Las categorías del SEC incluyen más que el impuesto estatal homónimo (por ejemplo, impuestos autonómicos). La correspondencia exacta necesita la tabla de la IGAE: SIN FUENTE para «equivale».
- **B37** `web-rc-deficit-contributivo-definicion` — CAMBIAR: no usar el nombre «déficit contributivo», que no tiene definición oficial. Si se quiere, definirlo como cálculo propio («cotizaciones sociales menos gasto en pensiones contributivas sin mínimos»).
- **B38** Caja frente a devengo — SIN FUENTE: hace falta la recaudación de la AEAT (caja) o los derechos reconocidos del Estado. Resultados de más de 365 días: OK mostrarlos en días y en años.

**R15 · Reformas**

- **B39** Revalorización de 2013 — SIN FUENTE para decidir. Criterio: citar la norma cuyo texto fija el porcentaje y nombrar las que remiten a ella. Hay que leer el RDL 28/2012 y la Ley de Presupuestos para 2013, que están en el repo.
- **B40** 2011 — CAMBIAR: registrar 0 % de revalorización general (la suspensión del RDL 8/2010 es un resultado legal) y anotar las excepciones: mínimas, SOVI no concurrente y no contributivas. Un hueco haría parecer que falta el dato.
- **B41** Origen del valor de 2026 — CAMBIAR al RDL 3/2026 (art. 2.1), que lo fija con rango de ley. El RD 241/2026 lo aplica.
- **B42** Fin de la suspensión de la jubilación anticipada y parcial — SIN FUENTE. Hasta donde sé, fue el RDL 5/2013, pero hay que descargarlo y comprobarlo antes de enlazarlo.

**RT y otras pendientes**

- **B43** Motivos de las lecturas y avisos obligatorios — SIN FUENTE: necesito los textos.
- **B44** `web-tu-pension-base-sugerida` — OK.
- **B45** `web-hist-complemento-pension` — SIN FUENTE. Hace falta la nota metodológica de la Estadística de Pensiones de la Seguridad Social que diga si el importe medio incluye los mínimos. **B46** `web-fin-complementos-hipotesis`: OK presentada como hipótesis, que depende de B45.
- **B47** `web-sis-perimetro-gasto` — OK. Revisarla si el manual ESSPROS de 2026 descargado permite afirmar el perímetro.
- **B48** `web-metodologia-confianza-modelos` — OK el criterio. M7 entra con confianza baja hasta resolver A10.

## Resumen

| N.º | Respuesta                                                                      |
| --- | ------------------------------------------------------------------------------ |
| A1  | OK provisional; CAMBIAR a año a año con la ejecución; el 18,5 % sin fuente     |
| A2  | OK: empresa sí, MEI no (variante en la cohorte de 2001)                        |
| A3  | OK; la TIR como medida principal                                               |
| A4  | Principal sin complemento; con complemento al lado en la persona A             |
| A5  | OK 52 %; variante del 60 %; diferencia de edad sin fuente                      |
| A6  | CAMBIAR: recalibrar k sin el año COVID; VVRP sin fuente                        |
| A7  | SIN FUENTE (Devesa et al., 2025); «a la jubilación» para la persona de 65 años |
| A8  | OK: grupos 4 a 11                                                              |
| A9  | CAMBIAR: cerrar 1986-1999 con las órdenes de cotización                        |
| A10 | Investigar: el contraste usa mortalidad de cohorte en vez de INE 2020          |
| A11 | OK las dos lecturas                                                            |
| A12 | OK A, pendiente, mostrando B                                                   |
| A13 | OK con cautelas; primarias sin fuente                                          |
| A14 | CAMBIAR: «acorde a lo cotizado», arts. 41, 50 y 53.3 CE                        |
| A15 | Reformulado arriba                                                             |
| B1  | SIN FUENTE (texto)                                                             |
| B2  | OK                                                                             |
| B3  | SIN FUENTE (texto)                                                             |
| B4  | OK                                                                             |
| B5  | SIN FUENTE; prueba con COFOG                                                   |
| B6  | SIN FUENTE (textos)                                                            |
| B7  | CAMBIAR: devengo al módulo                                                     |
| B8  | CAMBIAR: «cuando hay excedente»                                                |
| B9  | SIN FUENTE (textos)                                                            |
| B10 | OK                                                                             |
| B11 | OK; definiciones sin texto                                                     |
| B12 | OK                                                                             |
| B13 | SIN FUENTE; prueba con valores                                                 |
| B14 | OK                                                                             |
| B15 | OK, confianza media                                                            |
| B16 | CAMBIAR el rótulo                                                              |
| B17 | CAMBIAR: criterio propio                                                       |
| B18 | OK                                                                             |
| B19 | SIN FUENTE (PaaG 2021); Vidal-Meliá OK                                         |
| B20 | CAMBIAR: 16 a 64 años                                                          |
| B21 | OK + nacionalidad                                                              |
| B22 | OK                                                                             |
| B23 | OK                                                                             |
| B24 | CAMBIAR: valor de la Seguridad Social                                          |
| B25 | OK                                                                             |
| B26 | OK                                                                             |
| B27 | SIN FUENTE: quitar                                                             |
| B28 | (a) B7; (b) dos nombres; (c) CAMBIAR; (d) SIN FUENTE; (e) OK                   |
| B29 | OK                                                                             |
| B30 | OK                                                                             |
| B31 | CAMBIAR el umbral de la UE-27; el resto OK                                     |
| B32 | OK atribuido; hipótesis sin fuente                                             |
| B33 | OK atribuido                                                                   |
| B34 | OK                                                                             |
| B35 | OK reformulado                                                                 |
| B36 | CAMBIAR «equivale»                                                             |
| B37 | CAMBIAR: sin el nombre                                                         |
| B38 | SIN FUENTE; días y años OK                                                     |
| B39 | SIN FUENTE                                                                     |
| B40 | CAMBIAR: 0 % con excepciones                                                   |
| B41 | CAMBIAR: RDL 3/2026                                                            |
| B42 | SIN FUENTE (RDL 5/2013 por comprobar)                                          |
| B43 | SIN FUENTE (textos)                                                            |
| B44 | OK                                                                             |
| B45 | SIN FUENTE (nota de la Seguridad Social)                                       |
| B46 | OK como hipótesis                                                              |
| B47 | OK                                                                             |
| B48 | OK; M7 con confianza baja                                                      |

Lo que bloquea primero es M7: A10 (repetir el contraste con la tabla INE 2020), A9 (bases y tipos de 1986-1999) y A6 (recalibrar k). Los SIN FUENTE de texto (B1, B3, B6, B9, B11, B43) se cierran si me pegas los textos publicados.
