# Propuesta de texto para `modelos/m7/M7_descripcion.md`: la cohorte de 2001 (fase M7b)

Este texto lo incorpora el usuario a `M7_descripcion.md`; la fase M7b no modifica ese fichero. Las cifras salen de `data/proyecciones/m7b-resumen.json` (euros de 2026, mortalidad INE de la generación, sin viudedad ni complemento a mínimos).

## Añadir al apartado 1 («Pregunta que responde»)

M7b aplica el mismo cálculo a quien empieza a cotizar hoy: una persona nacida en 2001 que da de alta en 2026, a los 25 años, con 40 años de carrera sin lagunas y se jubila a los 65 en 2066, que es su edad ordinaria (480 meses cotizados frente a los 462 que exige la DT 7.ª para jubilarse a los 65). Responde: con las reglas de hoy, ¿cuánto cobraría por cada euro cotizado, y cómo cambia frente a quien se jubila ahora (cohorte de 1961)?

## Añadir al apartado 2 («Cómo funciona»)

Para los años futuros la carrera se proyecta con el escenario base de M2 a M4: las bases mínima y media crecen un 1 % real al año, el IPC es del 2 % y ambos supuestos se mantienen más allá de 2050 (extrapolación de M7b). La base máxima y la pensión máxima siguen la DT 38.ª y la DT 39.ª tal como las lee el motor de la web (base máxima: IPC más 1,2 puntos hasta 2050 y después solo IPC; pensión máxima: IPC más 0,115 puntos hasta 2050, tabla de la DT 39.ª.4 de 2051 a 2065 y después IPC). El tipo imputable a la jubilación es el del último año con dato (cociente de 2025 por el tipo total de 2026) y se mantiene constante. La pensión inicial la calcula el motor de la web (`scripts/m7-pension-inicial-motor.ts`, con las bases proyectadas) y se pasa a euros de 2026 con el IPC del escenario. La mortalidad es la de la generación de M1 (tras 2075, la tabla de 2075). El MEI (DT 43.ª) es una variante: el resultado principal no lo cuenta como cotización.

## Añadir al apartado 3 («Resultados que produce»)

`m7b_resultados.csv` (576 filas), `m7b_resumen.csv` (12 filas: persona, sexo y cohorte, con rango entre tipo imputable y total y con y sin MEI), `m7b_sensibilidad_g.csv` (crecimiento real del 0, 1 y 2 %), `m7b_concordancia_m5.csv` y `m7b_carrera_2001.csv`.

Resultado principal (tipo imputable, descuento real del 2 %, a la jubilación):

| Persona | Sexo    | Pensión 1961 → 2001 (€/mes de 2026) | TIR jubilación 1961 → 2001 | FdEA 2 % 1961 → 2001 |
| ------- | ------- | ----------------------------------- | -------------------------- | -------------------- |
| A       | hombres | 864 → 1507                          | 3,41 % → 3,63 %            | 1,58 → 1,71          |
| A       | mujeres | 864 → 1507                          | 3,76 % → 3,84 %            | 1,81 → 1,87          |
| B       | hombres | 2002 → 2740                         | 3,35 % → 3,83 %            | 1,55 → 1,80          |
| B       | mujeres | 2002 → 2740                         | 3,70 % → 4,05 %            | 1,78 → 1,97          |
| C       | hombres | 3360 → 4022                         | 2,84 % → 2,73 %            | 1,32 → 1,27          |
| C       | mujeres | 3360 → 4022                         | 3,21 % → 2,96 %            | 1,52 → 1,39          |

Con el tipo total de contingencias comunes, el cociente a la jubilación al 2 % queda entre 0,83 y 1,28 en la cohorte de 2001 y entre 0,82 y 1,12 en la de 1961. Las personas A y B mejoran porque la pensión inicial crece más que lo cotizado y la esperanza de vida es mayor; la persona C empeora porque su pensión queda limitada por la pensión máxima y cotiza más en euros de 2026. La sensibilidad al crecimiento real de salarios (hombre de base media, cociente al 2 %): 1,67 con 0 %, 1,80 con 1 % y 1,94 con 2 %; la persona C no cambia.

## Añadir al apartado 6 («Pruebas»)

- Concordancia con M5 v2: con la misma carrera y jubilación en 2066, sin topes (salario relativo de 0,5 y de 1) la pensión y la tasa de reposición coinciden con una diferencia relativa de 6·10⁻¹⁵. Con la pensión máxima (salario relativo de 1,5 y de 3) el motor da un 14,4 % más que M5 v2, porque M5 v2 sigue sumando 0,115 puntos al IPC tras 2050 y no aplica la tabla de la DT 39.ª.4. M7b usa la lectura del motor.
- La cohorte de 1961 no cambia: sus resultados son idénticos a `m7_resultados.csv`.
- Propiedades sobre las 288 combinaciones de la cohorte de 2001 (el MEI baja las medidas, la mujer cobra más que el hombre por cada euro cotizado, etc.) y reproducibilidad de la pensión del motor.

## Añadir al apartado 8 («Limitaciones»)

La cohorte de 2001 es un cálculo a 40 años con salarios, precios y legislación congelados; la confianza es baja. Dependen del escenario: el crecimiento real de salarios (la base mínima crece con el mismo supuesto que la media), el tipo imputable constante, la lectura del motor de la DT 38.ª y la DT 39.ª tras 2050 y la extrapolación de M2 a M4 más allá de 2050. No se aplica el aumento del MEI que prevé la DA 2.ª del RDL 2/2023 tras el informe de la AIReF.
