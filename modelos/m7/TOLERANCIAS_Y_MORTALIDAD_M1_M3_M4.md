# Tolerancia de la web frente a M1, M3 y M4, y variantes de mortalidad de M1

Propuesta del chat de modelos, 9-dic-2026. Para `docs/DECISIONES.md` (o `docs/modelos/`) y para los tests de la web.

## 1. Tolerancia: regla general

Cada valor de la web se compara con el del modelo Python con la regla

  |web − modelo| ≤ máx(a, r · |modelo|)

donde r es la tolerancia relativa y a la absoluta. La absoluta solo actúa en valores cercanos a cero (celdas pequeñas, un Fondo casi agotado), donde la relativa no tiene sentido.

Tres condiciones previas:
1. **Misma versión de datos.** Los CSV de los modelos llevan en su LEEME la versión de los datos (commit o huellas de los ficheros de entrada). La comparación solo vale con la misma versión; si los datos cambian, se regeneran los CSV, no se amplía la tolerancia.
2. **Mismas entradas, sin redondear.** Si la web recalcula, lee los mismos ficheros que el modelo. Redondear las entradas (por ejemplo, qₓ a seis decimales) puede mover la población de 2050 más que la tolerancia, y el test debe fallar en ese caso.
3. **Cifras que se muestran.** Cada cifra visible (texto, tabla, gráfico) es el redondeo de la salida del modelo con la misma regla en los dos lados (redondeo «la mitad hacia arriba en valor absoluto»; ojo, `round` de Python redondea al par y `toFixed` de JavaScript tiene sus propios casos). Se compara el texto mostrado con el redondeo del valor del modelo, no dos redondeos entre sí.

### Caso A: la web muestra la salida del modelo (CSV publicado)
Igualdad exacta del número leído (r = 1e-12, solo por la conversión a texto y vuelta). Es el caso de todos los escenarios y sensibilidades publicados.

### Caso B: la web recalcula (palancas en el navegador)

| Modelo | Magnitud | r | a |
|---|---|---|---|
| M1 | Población por sexo y edad simple (cada celda), nacimientos | 1e-6 | 0,01 personas |
| M1 | Agregados: total, menores de 16, 16-64, 65+, 80+ | 1e-6 | 1 persona |
| M1 | Tasa de dependencia y otros cocientes de dos salidas | 2e-6 | 1e-7 |
| M3 | Pensiones por clase, sexo y grupo de edad (celda) | 1e-6 | 0,01 pensiones |
| M3 | Totales por clase y total general; pensionistas estimados | 1e-6 | 1 pensión |
| M3 | Prevalencias (datos ÷ población, sin propagación) | 1e-9 | 1e-12 |
| M4 | Importes (millones de euros corrientes) | 1e-6 | 0,001 M€ (1.000 €) |
| M4 | Pensión media (euros al mes) | 1e-6 | 0,001 € |
| M4 | Porcentajes del PIB (cociente de dos salidas) | 2e-6 | 1e-4 puntos |
| M4 | Fondo de Reserva (saldo, dotación, disposición), financiación adicional | 1e-6 | 0,01 M€ |
| M4 | Afiliados por pensión | 2e-6 | 1e-7 |
| M4 | Hechos discretos: primer año de disposición del Fondo, años en que la disposición alcanza el límite legal, año de agotamiento | exacto | — |

**Puntos de control.** Todas las celdas de 2026 a 2050 en el escenario base (y 2076 en M1, como ilustrativo); en cada escenario o sensibilidad publicada (sección 6 de M1 y M3, `m4_sensibilidades.csv`), los agregados y los porcentajes del PIB de cada año. Los CSV del modelo hacen de fichero de oro en los tests de Vitest.

### Justificación
1. **Lo que cabe esperar.** El mismo algoritmo, con los mismos datos y en coma flotante de doble precisión, da diferencias del orden de una parte en diez billones (1e-13), por el orden de las sumas o la implementación de las potencias. Una tolerancia de 1e-6 deja siete órdenes de margen para eso y no da falsas alarmas.
2. **Lo que debe detectar.** La diferencia más pequeña que documentan las descripciones es de una parte en diez mil (la fórmula con mₓ de M1 frente a la media de qₓ: +0,01 % en 65+ en 2050). 1e-6 es cien veces menor, así que cualquier error real salta: una palanca aplicada un año tarde, un desfase de una edad, perder la corrección de la convención de edades (+1,8 % en 65+), una clase de pensión con el factor de calibración de otra en M4.
3. **Los cocientes llevan el doble** porque acumulan la diferencia del numerador y la del denominador.
4. **Las absolutas** están muy por debajo de lo que se muestra (millones con dos decimales, es decir, de 10.000 en 10.000; porcentajes del PIB con un decimal) y solo evitan falsas alarmas en celdas casi vacías.
5. **Los hechos discretos** van sin tolerancia porque no se pueden aproximar: si el Fondo se agota en 2051 en un lado y en 2052 en el otro, hay que investigarlo. Si una diferencia de 1e-12 cayera justo en un umbral (el límite de disposición), el test fallaría y se miraría el caso; no se amplía la tolerancia por eso.

El contraste del modelo con fuentes externas (INE, Ageing Report) no es una tolerancia de implementación: son comprobaciones del modelo, ya descritas en cada descripción. Si una actualización de datos moviera la diferencia de M1 con el INE por encima del 1 % en el total o del 2 % en 65+ en 2050, conviene avisar y revisar antes de publicar.

## 2. Variantes de mortalidad de M1

### Qué ofrecer en la web
Un selector «Longevidad» con cuatro opciones, la misma para M1, M3 y M4 (para que las tres páginas cuenten lo mismo), combinable con fecundidad y migración:

| Opción | Qué es | Para qué sirve |
|---|---|---|
| **Central** (por defecto) | Hipótesis de mortalidad del INE 2026-2076, como ahora | Escenario de referencia |
| **Longevidad alta** | Mejora anual adicional de +x % sobre el INE (la palanca que ya existe) | Rango de incertidumbre |
| **Longevidad baja** | Mejora anual de −x % respecto al INE | Rango de incertidumbre |
| **Sin mejora** | Mortalidad del primer año de proyección, constante | Separa cuánto del envejecimiento viene de vivir más y cuánto de la llegada de generaciones numerosas a los 65 |

Como detalle técnico plegado: la mejora adicional libre (el número en % anual) y el ajuste desde los 75 años (factor de 0,92 a 1,08), que es una sensibilidad de edades altas, no un escenario.

No se ofrecen al lector las variantes de convención de edades de la sección 7 de M1: son una cuestión de método, no una hipótesis sobre el futuro, y ya están resueltas (M1 mantiene la media de qₓ y qₓ₊₁). Van en Metodología, plegadas, con su tabla. La versión «sin corrección» no se ofrece en ningún caso, porque es el error que se corrigió.

### Cómo presentarlas
- Cada opción con su efecto en años, no en porcentaje de probabilidades: junto al selector, la esperanza de vida al nacer y a los 65 años, de hombres y de mujeres, en 2050, para cada opción. «+1 % de mejora anual» no lo entiende nadie; «a los 65 se viven 1,2 años más» sí. M1 tiene que añadir esa salida (esperanza de vida de periodo por año proyectado, sexo y edad).
- Lo esencial primero: población de 65 y más, de 80 y más, y tasa de dependencia en 2050. En «Cómo leerlo», que la mortalidad mueve sobre todo a los mayores de 80, y que antes de 2050 la migración mueve la tasa de dependencia mucho más que la mortalidad o la fecundidad.
- Después de 2050, rotulado como ilustrativo, igual que ahora.

### Magnitud de x
No la puedo fijar con lo adjunto. Dos criterios posibles, por orden de preferencia:
1. La sensibilidad de «mayor esperanza de vida» del Ageing Report 2024, si el documento descargado en el repositorio da su magnitud para España (así la web es comparable con el contraste de M4).
2. Si no la da: el x que mueve la esperanza de vida a los 65 en 2050 un año arriba y un año abajo respecto al central (media de hombres y mujeres). M1 puede calcularlo buscando x, sin cambiar nada más.

### Salida técnica para otros modelos
M1 debe exportar las probabilidades de muerte proyectadas por año, sexo y edad (y, a partir de ellas, las de cohorte). Las necesitan M7 (mortalidad de cohorte) y M6 (cuando sustituya la mortalidad provisional de Gompertz por la del INE).
