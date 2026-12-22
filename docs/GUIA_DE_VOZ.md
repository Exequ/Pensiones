# Guía de voz de la web

Fase R1. Define cómo se escribe todo texto visible de la web. La protegen `src/app/voz-rutas.test.tsx` (todas las rutas) y
`scripts/voz-web.test.ts` (detector y cadenas de código), con la lista de `scripts/lib/voz.ts` (la lista de esta guía es la de ese módulo).

## Principios

1. **Voz objetiva de publicación.** Los textos informan de qué dice cada fuente y de qué se calcula
   a partir de ella. No narran cómo se hizo el trabajo.
2. **El lector no conoce el proyecto.** Un texto debe entenderse sin saber qué es un fichero de
   datos, un repositorio, una tanda de revisión o una fase.
3. **La web nombra la fuente oficial, no el fichero del proyecto.** Un dato procede de «el INE», «el
   BOE» o «la Seguridad Social», no de «data/…json». Lo que describe cómo se obtuvo y se comprueba el
   trabajo está solo en la página «Metodología».
4. **No se añaden afirmaciones al reescribir.** Quitar una expresión no puede perder un hecho: el
   hecho sigue con su fuente oficial. Si un texto solo describía trabajo interno, se quita.
5. **Neutralidad** (regla c de `CLAUDE.md`): sin opiniones sobre qué reforma hacer ni valoraciones
   de partidos. Afirmar un hecho o el resultado de un cálculo no es opinar.
6. **Voz directa** (fase RV, apartado siguiente): la web afirma lo que muestran sus datos y sus
   cálculos.

## Voz directa (fase RV)

Sustituye al criterio anterior, que pedía mostrar en el texto visible lo que no se puede concluir y
los avisos de confianza.

- **Se afirma lo que muestran los datos y los cálculos**, en promedio y con la legislación vigente,
  con frases directas. La conclusión responde a la pregunta del lector («En promedio, sí», «No
  siempre», «En parte») y la sostiene con las cifras.
- **Los cálculos propios son base para concluir.** Los modelos M1 a M7 y el motor del simulador se
  citan como cálculo de la web («Según el cálculo de la web (modelo M7), …») y se enlaza la sección
  que lo desarrolla.
- **Las limitaciones se explican una vez**: en «Metodología» y en los desplegables de cada sección
  («Definiciones y límites», «Cómo leerlo» o el que diga qué hay dentro). En el texto visible solo aparecen si
  cambian la conclusión, en una línea y con lo que sí se sabe («Si se cuenta todo el tipo de
  contingencias comunes, el cociente queda entre … y …»).
- **La confianza de un dato o de un modelo** no es un aviso ni una cabecera: se dice en palabras
  junto al contraste o a la fuente, o en el desplegable de la sección («Por eso las salidas del
  modelo tienen confianza baja»). El dato `confidence` no cambia.
- **Opiniones de terceros**, con «Según X, …». Los hechos y los resultados de cálculo no llevan
  atribución de cautela.

| Antes                                                                                                                                                              | Ahora                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| «Con los datos de la web no se puede comparar lo cotizado con lo cobrado del conjunto de los jubilados, y la tarjeta no contiene ninguna cifra de uno ni de otro.» | «En promedio, sí. Según el cálculo de la web (modelo M7), quien se jubila hoy con carrera completa cobrará entre … y … euros por cada euro que cotizó para la jubilación.» y el enlace a la sección |
| «Confianza baja: el contraste del modelo con un cálculo publicado no cuadra del todo.» (aviso en la cabecera)                                                      | En el apartado del contraste: «… M7 reproduce su TIR nominal en … de … comparaciones. Por eso las salidas del modelo tienen confianza baja.»                                                        |
| «Qué no se puede concluir: las cifras describen a tres personas tipo, no al conjunto de pensionistas.» (visible)                                                   | «Qué miden las cifras: son de tres personas tipo; la del conjunto de las altas es la del cálculo publicado.»                                                                                        |
| «Los datos permiten comparar, año a año, el porcentaje con el que se revalorizaron las pensiones con dos medidas del IPC.»                                         | «No siempre. Desde …, el porcentaje de revalorización quedó por debajo del IPC medio en … de los … años y por encima en ….»                                                                         |
| «Los datos consultados no permiten reconciliar las tres cifras partida a partida.»                                                                                 | «Cada fuente delimita el gasto de forma distinta; cada delimitación se define arriba y debajo.»                                                                                                     |
| «Los datos permiten ver cuánto vale el Fondo de Reserva … No dice si ese nivel es o no suficiente: no hay en los datos un criterio de suficiencia.»                | «No está vacío. A fin de …, el Fondo de Reserva vale … millones de euros, el … % de su máximo.»                                                                                                     |

**Prueba automática.** `scripts/lib/relativizacion.ts` (`PATRONES_RELATIVIZACION`) marca la
relativización vacía: «no se puede concluir / comparar / calcular…», «qué no se puede…», «los datos no
permiten…», «con los datos de la web / consultados / disponibles» en una negación, «no hay cifras
oficiales», «no es una fuente oficial», «esta web / la página / la tarjeta no ha / no tiene / no
contiene…», «no contiene ninguna cifra», «no está en los datos» y el aviso «Confianza baja: …». Está
prohibida en el texto visible de todas las páginas (`src/app/voz-rutas.test.tsx`) y en todo «Mitos y
realidades», plegado incluido (también los literales del módulo y el catálogo de afirmaciones, en
`scripts/frases-meta.test.ts`). Se permite en «Metodología» y en el contenido plegado de las demás
páginas.

## Expresiones prohibidas fuera de la zona permitida

Con y sin tilde, en singular y en plural:

| Familia     | Expresiones                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------------- |
| Descarga    | «descargado/a(s)» referido a ficheros, textos, normas o datos; «la descarga está…»                             |
| Repositorio | «repositorio», «repo», «GitHub», «commit», «claims», «Claude», «fichero(s) de datos»                           |
| Rutas       | `data/…`, `data-raw/…`, `/data`, `docs/…`, `modelos/…`, `src/…`, `scripts/…`, `.json`, `.md`, `.ts`            |
| Revisión    | «revisor», «revisión actuarial», «revisión interna»                                                            |
| Literal     | «Literal de la fuente»                                                                                         |
| Registro    | «descargado el AAAA-MM-DD», «versión descargada», «confianza: alta», «fecha de descarga», «nivel de confianza» |

**Fecha de descarga y confianza** (fase R2): se registran en los datos (`fetchedAt`, `confidence`), pero
no se muestran en ningún texto visible, `aria-label`, `title` ni tooltip fuera de «Metodología». La línea
de fuente es el botón «Fuente» o «Fuentes», que abre un desplegable con el título (enlace), el organismo
y, si el dato los lleva, el identificador del documento, el tipo de dato y la cita. En un gráfico es un
botón de su fila, y se abre debajo. A la vista, junto al botón o sobre el título del gráfico, consta
siempre qué es la cifra, con una de estas etiquetas (fases UX5 y UX5b): «Dato observado», «Fijado por ley»
(normas con valores para años futuros), «Cálculo de la web» o «Proyección». Ya no hay formas toleradas: la familia `registro` de
`scripts/lib/voz.ts` prohíbe «descargado el AAAA-MM-DD», «versión descargada», «confianza:
alta|media|baja», la confianza de un dato entre paréntesis o con «con confianza …», «fecha de
descarga» y «nivel de confianza». La confianza de una lectura de interpretación («con confianza baja o
media») es otra cosa y no está prohibida.

**Zona permitida** (`ZONA_PERMITIDA` en `scripts/lib/voz.ts`): la página «Metodología» completa, que
explica la revisión actuarial y los medios de verificación («Dónde consta») y, en «Cómo
reproducirlo», el repositorio, las rutas y los comandos. Ninguna otra.

## Expresiones estándar

| En lugar de…                                     | Escribir…                                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------------ |
| «no consta en los textos / ficheros descargados» | «no consta en las fuentes consultadas»                                         |
| «con los datos descargados no se puede…»         | lo que sí muestran los datos (fase RV); el límite, en el desplegable           |
| «no está en /data», «no estructurado en /data»   | lo que sí muestran los datos (fase RV); el hueco, en `PENDIENTE_DATOS.md`      |
| «el literal de la fuente es…»                    | la explicación con fuente; la cita del dato queda en el desplegable de fuentes |
| «según el revisor…» (opinión sin comprobar)      | el hecho comprobado, o «no comprobado en las fuentes consultadas»              |
| «la revisión actuarial ha cerrado la lectura»    | «la duda de interpretación está cerrada»                                       |
| «el dato no está descargado»                     | «la fuente no precisa…», «no hay dato publicado para…»                         |
| nombre de un fichero del proyecto                | «según [organismo], …»                                                         |

## Titulares de los gráficos (fase UX5)

Encima del título técnico, cada gráfico dice en una frase el resultado que se ve.

- Solo lo que muestran los datos del gráfico, con su periodo: «El gasto en pensiones sube de A en un año
  a B en otro».
- Voz directa, sin preguntas, adjetivos, causas ni opiniones, y sin punto final.
- Se distingue lo observado de lo proyectado: «…, según la proyección del modelo M4».
- Si el gráfico cambia con un selector, el titular cambia con él.
- Si hay importes en euros de varios años o de años futuros, se dice si son «euros corrientes» o «euros
  constantes» (de qué año).
- Las cifras, los años y el verbo («sube», «baja») salen de los datos. Si no hay una conclusión clara, no
  hay titular y queda el título técnico.

## Nombres de la navegación (fase R3)

Los grupos del menú y su contenido están en `src/modules/navegacion.ts` (única fuente). Sus nombres
describen qué hay dentro, sin cifras ni valoraciones:

| Grupo                   | Contiene                                                                  |
| ----------------------- | ------------------------------------------------------------------------- |
| «Tu pensión»            | Enlace directo al simulador (sin desplegable)                             |
| «Cómo funciona»         | Tipos de pensión, Cómo se calcula, Reformas, Cobrado frente a cotizado    |
| «El sistema por dentro» | Financiación y déficit, La «hucha», Cotizantes/pensionistas, Proyecciones |
| «Comparar y contrastar» | Otros sistemas, Mitos y realidades                                        |
| «Sobre la web»          | Metodología, Fuentes (el «Registro de cambios» no se enlaza, fase RT)     |

Los enlaces del menú usan el título corto de cada sección (`tituloNav`). El índice de cada página se
llama «En esta página» (en «Mitos y realidades», «Afirmaciones») y sus entradas repiten exactamente el
texto de cada encabezado.

## Cajas «Interpretación» (fase RI)

La guía de voz se aplica también dentro de las cajas «Interpretación», sin exenciones (ni la de «Metodología»). Lo único que cambia dentro de una caja es la lista de términos de valoración: se admiten, pero cada uno lleva su criterio definido debajo del texto (`docs/INTERPRETACIONES.md`). Fuera de las cajas, las pruebas de valoraciones y de veredictos no cambian.

## Citas de artículos y fórmulas (fase R5)

Los números de artículo, las abreviaturas de normas («TRLGSS», «DT»), las citas literales y las ubicaciones no se ven en el cuerpo ni en las tablas de «Tipos de pensión»: están en el desplegable «Fuentes» de cada bloque, que las muestra bajo «Se refiere a» (el fragmento al que corresponde) y «Ubicación en el documento». El nombre de una norma sí puede constar cuando es el hecho («el mínimo anual de la Ley de PGE»). Un texto que remite a otra parte lo hace con palabras («se explica en «Cómo se calcula»»), no con un artículo. En una fórmula, cada símbolo lleva nombre, significado en una frase y unidad en la leyenda, sin cifras escritas a mano: las cifras salen de los datos.

## Citas, fórmulas y tablas de «Cómo se calcula» (fase R6)

Lo dicho para «Tipos de pensión» rige también en «Cómo se calcula»: los números de artículo, las abreviaturas de normas, las citas literales y las ubicaciones están en el desplegable «Fuentes» de cada bloque (con «Se refiere a» para el paso, el requisito o el parámetro) y no en el cuerpo ni en las tablas. Los textos de las lecturas pasan por la misma regla: «la norma» sustituye al artículo que hacía de sujeto («la norma integra los «meses sin obligación de cotizar»…»). Para remitir a otra parte de la web se usa el título del apartado entre comillas angulares («Modalidades de la jubilación»), tomado de su constante.

Expresiones fijadas para la tabla del efecto de los meses: «jubilación anticipada voluntaria» y «por causa no imputable a la persona trabajadora» (en las columnas, «voluntaria» e «involuntaria», con esa definición en la nota); «cambio de la pensión» (con signo); «puntos de la base reguladora» para el porcentaje adicional de la demora; «la tabla es orientativa» y «el simulador calcula la jubilación ordinaria, la anticipada y la demorada» (desde la Fase RS; la parcial no la calcula). La nota separa «Definición», «Qué no incluye» y «Vigencia», sin valoraciones y sin decir cuándo conviene jubilarse.

## Definiciones reutilizables (fase R7)

Las definiciones de «gasto en pensiones», «déficit» y «derechos reconocidos» están en un único módulo (`src/contenido/definiciones`) y cada página las pinta por su id; no se reescriben en cada página. Expresiones fijadas: «gasto en pensiones» (cuánto se paga) frente a «financiación» (de dónde sale el dinero); «derechos reconocidos netos» y «obligaciones reconocidas» frente a «recaudación» y «pagos realizados» («no cobros ni pagos», «no pagos de caja»); «cálculo de esta web» o «cálculo propio» para las diferencias y cocientes que no publica la fuente; «todo el subsector, no solo las pensiones» para el saldo de contabilidad nacional; «Sin detalle en las fuentes» para lo que los metadatos no delimitan. Los rótulos de la fuente (filas de la ejecución, nombres de los indicadores de la OCDE, notas de Eurostat) no se escriben en el cuerpo: son la cita del desplegable «Fuentes». Una definición no se refiere a otra por su posición («la medida anterior»), porque puede mostrarse sola en otra página.

## Definiciones de «La hucha» (fase R8)

Se añaden al módulo de definiciones las de «Fondo de Reserva», «disposición y límite anual del desembolso», «préstamos del Estado», «transferencias corrientes del Estado» y las cuatro lecturas propias («Fondo menos deuda», «deuda más transferencias acumuladas», «Fondo en meses de gasto en pensiones» y «Fondo en meses de transferencias»). Expresiones fijadas: «el Fondo de Reserva es uno solo» (el Mecanismo de Equidad Intergeneracional «aporta recursos al Fondo», no tiene un fondo propio; nunca «Fondo MEI»); «desembolso anual con límite» o «tope» (no «uso del Fondo a partir de…» ni agotamiento); «los componentes de la dotación» (excedentes de las entidades gestoras y servicios comunes, aportaciones de las mutuas y cotización finalista) y «no se producen todos los años» para las mutuas; «pasivo a devolver» (los préstamos) frente a «flujo que no se devuelve» (las transferencias); «a fin de {año}, fecha de la declaración» cuando se dice que un préstamo no había vencido. El anexo de préstamos se nombra por su contenido; «Anexo 10», los artículos y las disposiciones de cada norma son ubicación y van en «Fuentes». Un fragmento de ley o del Tribunal de Cuentas entre comillas angulares no se escribe en el cuerpo: se parafrasea y el literal queda en la cita.

## Definiciones y citas de «Otros sistemas» (fase R10)

Se añaden al módulo de definiciones, con el grupo «comparacion-internacional», las de «edad normal de jubilación (OCDE)», «edad efectiva de salida del mercado laboral (OCDE)», las tasas de reposición teóricas bruta y neta, los términos del glosario (reparto, capitalización, cuentas nocionales, pilares y los dos ejes) y los tres cálculos propios con fórmula (la diferencia con España, el cociente entre pensión media y salario medio y la carrera ininterrumpida). Expresiones fijadas: «medidas distintas» (nunca «dos estimaciones de la misma cifra») para el gasto de la OCDE y el de Eurostat, y «según cada fuente» en el título del apartado; «gasto en pensiones» (no «gasto público en pensiones») salvo el nombre de la medida de la OCDE en el título de su gráfico; «edad efectiva de salida del mercado laboral» se refiere a «la salida de la población activa», no a la edad en que se empieza a cobrar una pensión; «tasa de reposición teórica» para la de la OCDE y «cociente entre pensión media y salario medio» (cálculo propio) para la empírica de España, que «no es una tasa de reposición». Para los términos de las fichas, «las fichas de los países describen…» y «el criterio: no hay en las fuentes una definición general del concepto»; ningún término se define con una frase que las fuentes consultadas no respalden. Los nombres de las medidas en inglés, los códigos de las bases de datos, las ubicaciones («tabla …, panel …», páginas del informe, apartados de las fichas) y las citas de las fichas por país no se escriben en el cuerpo: están en «Fuentes», con la etiqueta en español como «Se refiere a». Cuando una etiqueta de los datos empieza por la ubicación («tabla …»), el cuerpo la muestra sin ella.

## Frases sobre la postura de la web (fase RL)

La neutralidad se consigue con el contenido, no declarándola. Se escribe qué dice cada dato, con qué definición, de qué fuente, y las lecturas de terceros se atribuyen una vez con «Según X, …». No se escriben frases sobre lo que la web hace o deja de hacer con su propia postura:

| No se escribe                                                                                                      | Se escribe                                                                                          |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| «Esta página no valora las afirmaciones ni toma partido…», «sin valorarlas», «no valora si las cuantías son…»      | (nada) o la frase de contenido que acompañaba: qué muestra la página, con qué definición            |
| «Se muestran las dos, sin elegir una», «no se elige ninguno como el correcto», «sin escoger ninguna como la buena» | «Se muestran las dos, lado a lado»                                                                  |
| «Es la lectura de los autores y esta web no la adopta ni la discute», «atribuido a ellos», «sin adoptarla»         | «Según los autores, …» una vez; si las hipótesis importan, «bajo sus hipótesis de mejor estimación» |
| «Esta web no afirma que su perímetro coincida…», «esta página no la afirma»                                        | «No consta que su perímetro coincida…» (el aviso de perímetro se mantiene)                          |
| «El simulador no recomienda ninguna», «ninguna opción se presenta como la correcta», «no es un consejo»            | (nada); se conserva cuál es la opción por defecto y qué hace el cálculo con ella                    |
| «No defiende sus resultados», «sin veredicto», «sin dictar veredicto»                                              | (nada)                                                                                              |

Se mantienen, porque evitan una mala lectura de un dato concreto: el perímetro distinto entre fuentes, la ruptura de serie, los años que no coinciden, la hipótesis o la legislación congelada de una proyección, la magnitud que no es lo que parece («no equivale a…», «no son datos observados», «la tabla no dice cuánto…») y la etiqueta «Pendiente de revisión». Ante la duda, se decide por el lector: si quitar un aviso no cambia lo que entiende de los datos, se quita.

**Prueba automática.** `scripts/lib/frases-meta.ts` contiene la lista de patrones (`PATRONES_FRASES_META`, sobre texto sin tildes ni mayúsculas) y las excepciones (`EXCEPCIONES_FRASES_META`). La aplican `src/app/voz-rutas.test.tsx` (texto de todas las rutas renderizadas) y `scripts/frases-meta.test.ts` (literales de texto de `src/`, definiciones y catálogo de afirmaciones, además de las muestras del propio detector: las frases quitadas, que deben marcarse, y las conservadas, que no). Para añadir un patrón: una entrada en `PATRONES_FRASES_META` y una frase de muestra en `FRASES_QUITADAS`. Para una excepción justificada (por ejemplo, una cita literal de una norma): una entrada en `EXCEPCIONES_FRASES_META` con el fragmento exacto, normalizado, y el motivo; la prueba exige que lleve motivo y hoy la lista está vacía a propósito. No se añaden excepciones para frases de postura de la web: se reescriben.
