# Renta y riesgo de pobreza por edad (fase RT8, datos sin publicar)

Datos preparados para una posible sección sobre poder adquisitivo por edad. **Ninguna página los usa.**

- Datos: `data/sin-publicar/renta-por-edad/` (cuatro ficheros, con definiciones y citas). Esta carpeta no entra en la página «Fuentes» ni en los recuentos de «Metodología».
- Descargas: `data-raw/rt8/` (URL, fecha y SHA-256 en `LEEME.txt`), del 22-12-2026.
- ETL: `python3 -I scripts/etl/rt8_renta_edad.py` (con `MODO=local` no descarga nada; reproduce los ficheros byte a byte, lo comprueba `scripts/rt8-renta-edad.test.ts`). Gráficos: `python3 -I scripts/etl/rt8_graficos.py`.
- Al publicar: mover los ficheros a `data/internacional/` y `data/demografia/`, regenerar `docs/FUENTES.md` (hoy estas fuentes solo constan aquí y en `LEEME.txt`) y añadir las afirmaciones a `docs/claims.json`.
- Publicado en la fase MT1 (23-12-2026), con descargas de RT8 y en ficheros nuevos: tasa de riesgo de pobreza por grupos de edad del INE (`data/demografia/ine-ecv-pobreza-grupos-edad.json`) y de 65 a 74 y 75 y más años de Eurostat (`data/internacional/eurostat-pobreza-tramos-mayores.json`). El resto sigue sin publicar.
- Publicado en la fase MT2 (23-12-2026), en ficheros nuevos: renta mediana de 65 y más, 75 y más y total (`data/internacional/eurostat-renta-mediana-mayores.json`), tasas de 2025 con cuatro umbrales y tras los gastos de vivienda (`data/internacional/eurostat-pobreza-sensibilidad.json`).

## Series

| Fichero                         | Fuente                            | Qué contiene                                                                        | Ámbito        | Años                                                                                |
| ------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------- |
| `eurostat-renta-edad`           | Eurostat `ilc_di03`               | Renta disponible equivalente, media y mediana, en euros y en PPA                    | España, UE-27 | España desde 1995 (sin 2002 ni 2003 en 65 o más); UE-27 desde 2005 (según el grupo) |
| `eurostat-renta-edad`           | Eurostat `ilc_pnp2`               | Cociente de la mediana de 65 o más frente a menores de 65                           | España, UE-27 | España desde 1995; UE-27 desde 2015                                                 |
| `eurostat-pobreza-edad-detalle` | Eurostat `ilc_li02`               | Riesgo de pobreza, umbral 60 % de la mediana de cada año                            | España, UE-27 | España desde 1995 o 2004; UE-27 desde 2013 (según el grupo)                         |
| `eurostat-pobreza-edad-detalle` | Eurostat `ilc_li45`               | Riesgo de pobreza tras restar los gastos de vivienda                                | España, UE-27 | España desde 2004; UE-27 desde 2010                                                 |
| `eurostat-pobreza-edad-detalle` | Eurostat `ilc_li22b` y `ilc_li22` | Riesgo de pobreza con umbral anclado en 2008 y en 2019                              | España, UE-27 | 2008-2025 y 2019-2025; UE-27 más corta en la de 2008                                |
| `ine-renta-edad`                | INE, ECV, tabla 9942              | Renta media por persona y por unidad de consumo, con y sin alquiler imputado        | España        | 2008-2025                                                                           |
| `ine-pobreza-edad-detalle`      | INE, ECV, tablas 29281 y 59962    | Riesgo de pobreza (umbral anual y umbral fijo de 2008), con y sin alquiler imputado | España        | 2008-2025                                                                           |

Los años exactos de cada serie están en sus puntos. El último año es 2025 (año de la encuesta).

### Grupos de edad

- **No hay ningún grupo 18-34** en las series publicadas por Eurostat ni por el INE. No se puede calcular a partir de ellas (harían falta los microdatos).
- Eurostat: menos de 18, 16-24 (renta), 16-29 (pobreza), 18-24, 25-49, 50-64, 18-64, 65-74, 65 o más, 75 o más. Los grupos se solapan.
- INE: menos de 16, 16-29, 30-44, 45-64, 65 o más, menos de 18 y 18-64.
- Lo más cercano a «jóvenes» es 16-29 (INE y Eurostat en pobreza) o 18-24 (Eurostat); a «intermedias», 30-44 y 45-64 (INE) o 25-49 y 50-64 (Eurostat).

### Umbrales y definiciones

Las citas literales están en el campo `data` de cada fichero.

| Serie                   | Umbral o definición                                                                                                 | Dónde se ha leído                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `ilc_li02`              | 60 % de la mediana nacional de la renta disponible equivalente tras transferencias                                  | Glosario de Eurostat «At-risk-of-poverty rate»; filtros `B_60` y `MED_EI`                         |
| `ilc_di03`              | Sin umbral. Renta monetaria del hogar tras impuestos y cotizaciones, por unidad de consumo (escala OCDE modificada) | Glosario «Equivalised disposable income»                                                          |
| `ilc_pnp2`              | Sin umbral. Mediana de mayores de 65 entre mediana de menores de 65                                                 | Glosario «Relative median income ratio»                                                           |
| `ilc_li45`              | Riesgo de pobreza después de restar los gastos de vivienda                                                          | **Solo el nombre del conjunto de datos**: el cálculo del umbral no está descrito en lo descargado |
| `ilc_li22b`, `ilc_li22` | 60 % de la mediana de 2008 o de 2019, fijado en ese año                                                             | Nombre del conjunto de datos y filtros; sin texto metodológico descargado                         |
| INE, 29281              | 60 % de la mediana de los ingresos por unidad de consumo de las personas, cada año                                  | Metodología de la ECV, apartado 15.2                                                              |
| INE, 59962              | Umbral fijado en 2008 (el 60 % de la mediana de ese año)                                                            | Nombre de la tabla                                                                                |
| INE, 9942               | Sin umbral. Unidad de consumo: 1 el primer adulto, 0,5 los demás, 0,3 los menores de 14                             | Metodología de la ECV                                                                             |

### Alquiler imputado

- El INE publica la renta y el riesgo de pobreza **con y sin** alquiler imputado (el alquiler de mercado de una vivienda similar, menos el realmente pagado).
- Eurostat: en el catálogo de conjuntos de datos consultado no hay ninguno de renta ni de pobreza con alquiler imputado, y el glosario define la renta a partir de ingresos monetarios. La comparación con la UE es siempre **sin** alquiler imputado.
- «Tras gastos de vivienda» (`ilc_li45`) no es lo mismo que el alquiler imputado.

## Rupturas y cautelas

- **Año de la renta.** El año de cada punto es el de la encuesta; la renta es la del año natural anterior (también para el INE).
- **Eurostat, España.** Marcas de ruptura (`b`) en 2002, 2004 y 2008, según el grupo y el conjunto; van en las notas de cada punto. Entre 2001 y 2005 los metadatos avisan de discontinuidades (paso del panel de hogares europeo a EU-SILC). Faltan 2002 y 2003 en algunas series.
- **UE-27.** Empieza más tarde que España y cambia de composición de países con datos en los primeros años; usa la serie «UE-27 (desde 2020)».
- **INE.** La metodología de la renta cambió en 2013 (ficheros administrativos); el INE reconstruyó desde 2008, así que la serie de 2008 en adelante es comparable. No se han descargado años anteriores.
- **Población.** Las encuestas excluyen a quienes viven en residencias y otros hogares colectivos, algo relevante para los mayores.
- **Muestra.** Son encuestas: los grupos pequeños tienen más error. No se han descargado los coeficientes de variación.

## Qué permiten y qué no permiten comparar

Permiten:

- Comparar el riesgo de pobreza entre grupos de edad y su evolución en España y en la UE-27, sin alquiler imputado.
- En España, ver cuánto cambia la comparación entre edades al añadir el alquiler imputado (INE).
- Ver la evolución del poder de compra de la renta media de cada grupo si se deflacta (cálculo propio, con el IPC ya presente en `data/parametros/`).
- Separar el efecto de un umbral que se mueve: con umbral anclado, la tasa solo cambia si cambian las rentas del grupo (y los precios, según cómo actualice la fuente el umbral, sin comprobar).

No permiten:

- Saber qué pasa con las personas de 18 a 34 años como grupo.
- Seguir a las mismas personas: cada año el grupo de 65 o más lo forman otras personas.
- Medir riqueza, patrimonio ni consumo. Ser propietario sin hipoteca solo aparece a través del alquiler imputado.
- Comparar niveles de renta entre países en euros: usar PPA.
- Comparar tasas entre países como pobreza absoluta: cada país tiene su propio umbral.
- Atribuir los cambios a las pensiones: la renta del hogar mezcla salarios, prestaciones y composición del hogar.
- Mezclar cifras del INE y de Eurostat: los grupos de edad y la escala de tiempo de las series no coinciden. Donde sí coinciden (65 o más y total, umbral anual), los valores nuevos son iguales a los ya publicados en la web.

## Gráficos de borrador

No siguen todavía el sistema de diseño (no usan `Chart` ni las tipografías de la web).

![Riesgo de pobreza por edad en España, 2004-2025](rt8/g1-riesgo-pobreza-edad.svg)

![Renta media por unidad de consumo en euros de 2025, con y sin alquiler imputado](rt8/g2-renta-real-edad.svg)

![Cociente de renta mediana de mayores de 65 frente a menores de 65, España y UE-27](rt8/g3-cociente-mayores.svg)
