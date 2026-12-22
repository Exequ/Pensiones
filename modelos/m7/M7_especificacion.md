# M7 · Especificación: cobrado frente a cotizado (MWR o FdEA, y TIR)

Versión 1 (9-dic-2026). Documento para quien implemente M7 (chat de modelos o Claude Code). El texto para el lector está en `M7_descripcion.md`. Lo que este documento no puede decidir con lo disponible está marcado como **[CONSULTA]** y se recoge en la sección 11.

Ficheros que acompañan a esta especificación:
- `lx_ine2020_hombres_excel_tema4.csv`: columna lx de la hoja «Tabla INE 2020 h» del Excel del tema 4 (edades 0 a 110, con el cierre del Excel: lx × 0,4 desde los 101 años).
- `m7_ref_excel.py`: implementación de referencia mínima que reproduce el Excel y calcula los valores derivados. `python m7_ref_excel.py` imprime la comprobación; `python m7_ref_excel.py --csv` regenera los casos de oro.
- `m7_casos_oro.csv`: 64 casos de prueba con valor esperado, tolerancia y origen.

---

## 1. Qué responde

Para una persona con una carrera de cotización concreta, compara lo que cotiza con lo que se espera que cobre de pensión de jubilación (y, si se elige, la pensión de viudedad que deja), en términos reales y con mortalidad:
- **MWR** (*money's worth ratio*) = valor actual de las prestaciones / valor actual de las cotizaciones, a un tipo de descuento real dado. Es el **FdEA** de la web.
- **TIR**: el tipo real con el que ese cociente vale exactamente 1. No necesita elegir tipo de descuento.

Cada medida se calcula **a la jubilación** (condicionada a llegar viva a la edad de jubilación) y **a priori** (vista desde el inicio de la vida laboral, contando la probabilidad de no llegar).

## 2. Definiciones y fórmulas

### 2.1 Notación
- x: edad de alta (inicio de la vida laboral); R: edad de jubilación; ω = edad final de la tabla.
- C_t: cotización real del año de edad t (x ≤ t < R), en euros constantes del año de referencia.
- P_s: pensión real anual (14 pagas) a la edad s ≥ R. Con revalorización igual al IPC, P_s = P_R (α = 0).
- ₙp_t: probabilidad de que una persona de edad t viva n años más, con la mortalidad elegida.
- i: tipo de descuento real; v = 1/(1 + i).
- **Convención temporal** (la del Excel): cotizaciones y pensiones se pagan al inicio de cada año de edad, una vez al año. Una cotización de la edad t se capitaliza (1 + i)^(R − t) hasta R. La pensión es una renta prepagable desde R. Como el desplazamiento de medio año afecta igual a los dos lados, el cociente apenas depende de esta convención.

### 2.2 Valores en la edad R
- Prestaciones de jubilación: VP(i) = Σ_{k=0}^{ω−R} P_{R+k} · v^k · ₖp_R. Con α = 0, VP = P_R · ä_R(i).
- Cotizaciones **a la jubilación** (sin dividendo por supervivencia): VC_J(i) = Σ_{t=x}^{R−1} C_t · (1 + i)^(R−t).
- Cotizaciones **a priori** (con dividendo por supervivencia): VC_A(i) = Σ_{t=x}^{R−1} C_t · (1 + i)^(R−t) · ₜ₋ₓp_x / ᵣ₋ₓp_x.

VC_A ≥ VC_J porque cada cotización se divide por la probabilidad de sobrevivir desde que se paga hasta R: las cotizaciones de quienes mueren antes de jubilarse «se heredan» entre los supervivientes. Llevar las dos sumas a la edad x (multiplicando por ᵣ₋ₓpₓ·v^(R−x)) da la fórmula a priori habitual, en la que cotizaciones y prestaciones se ponderan por la supervivencia desde x; el cociente no cambia.

### 2.3 Medidas
- MWR_J(i) = VP(i) / VC_J(i) · MWR_A(i) = VP(i) / VC_A(i).
- TIR_J: el i que cumple VP(i) = VC_J(i). TIR_A: el i que cumple VP(i) = VC_A(i).
- Propiedades: MWR_A ≤ MWR_J y TIR_A ≤ TIR_J. Los flujos cambian de signo una sola vez (primero cotizaciones, después pensiones), así que cada TIR es única. Buscarla en [−5 %, 20 %] por bisección o Brent, con tolerancia 1e-10.
- **Pensión actuarialmente equivalente** al tipo i: P*_J(i) = VC_J(i) / ä_R(i) y P*_A(i) = VC_A(i) / ä_R(i). Es la pensión que daría un sistema de cuentas nocionales con tanto nocional i (sin y con dividendo). Identidad: MWR_J(i) = P_R / P*_J(i) con viudedad desactivada. Así se puede leer el MWR como «la pensión que cobra entre la que le correspondería en un sistema actuarialmente justo».
- **Edad de recuperación** (para el lector): primera edad s ≥ R en la que la suma de pensiones reales cobradas desde R (sin descontar, sin mortalidad) supera Σ C_t (sin descontar). Se calcula también con descuento i si se pide.

### 2.4 Dividendo por supervivencia: cómo encaja con «a priori» y «a la jubilación»
En el Excel del tema 4, el dividendo es una opción del sistema nocional: con dividendo, el capital acumula Σ c·W_t·(1 + r)^(R−t) / ᵣ₋ₜpₜ. Dividir por ᵣ₋ₜpₜ o por ₜ₋ₓpₓ/ᵣ₋ₓpₓ es lo mismo (ᵣ₋ₓpₓ = ₜ₋ₓpₓ · ᵣ₋ₜpₜ), así que:
- «sin dividendo» ≡ medida a la jubilación (VC_J);
- «con dividendo» ≡ medida a priori (VC_A).

Por eso M7 no tiene una tercera dimensión «dividendo»: la recoge con las dos medidas y con las dos pensiones equivalentes P*_J y P*_A. Consecuencia útil para los tests: la pensión nocional del Excel sin dividendo tiene TIR_J = r exactamente, y la de con dividendo tiene TIR_A = r exactamente (casos DV-TJ…S y DV-TA…D).

### 2.5 Viudedad (opcional)
Persona casada durante toda la jubilación con un cónyuge de edad R − d al jubilarse (d = diferencia de edad), vidas independientes. Si la persona muere, el cónyuge cobra V_s = 52 % × base reguladora de la jubilación, revalorizada con el IPC (constante en términos reales) y limitada por la pensión máxima, desde el aniversario siguiente al fallecimiento y de por vida:
- VPV(i) = Σ_{k≥1} V · v^k · ₖp_{y}^{cónyuge} · (1 − ₖp_R), con y = R − d. Es la renta reversionaria ä_{R|y} = ä_y − ä_{R:y}.
- Con viudedad, VP pasa a ser VP + VPV en el MWR y en la TIR.
- En v1 solo se cuenta la viudedad que causa un pensionista de jubilación. La que causaría un fallecimiento antes de jubilarse queda fuera (sección 3, supuesto S11).
- **[CONSULTA]** porcentaje (52 %; 60 % si el cónyuge tiene 65 años o más y cumple los requisitos de rentas; 70 % con cargas), regla de la base reguladora del causante pensionista (confirmar con el motor, módulo de supervivencia), diferencia de edad por defecto.
- **Coherencia de cotizaciones**: si se incluye la viudedad, el tipo «imputable» debe cubrir jubilación y supervivencia (S6).

### 2.6 Mortalidad
Tres opciones, la misma en la persona y en el cónyuge (cada uno con su sexo y su año de nacimiento):
1. **INE de cohorte** (por defecto): para una persona nacida el 1 de enero del año N, q de la edad a es el qₐ de la tabla de periodo del año N + a. No hace falta la media de qₓ y qₓ₊₁ de M1: esa corrección es para la población con x años cumplidos a 1 de enero, cuyas fechas de nacimiento se reparten por el año; aquí la persona cumple años el 1 de enero. Años pasados: tablas observadas del INE en `data/demografia`; años anteriores a la primera tabla disponible: la primera tabla disponible (anotar el año). Años futuros: las probabilidades proyectadas que ya usa M1 (hipótesis del INE 2026-2076); después de 2076, las de 2076.
2. **INE de periodo** de un año (por defecto, el último publicado; 2020 solo para los casos de oro): la «esperanza de vida de periodo».
3. **Pensionistas (aproximación provisional)**: qₐ' = min(1, k · qₐ) para a ≥ R, sobre la tabla de la opción 1 o 2; antes de R, la del INE. k se calibra por sexo y grupo para que ä₆₅ al 2 % con la tabla INE 2020 reproduzca las pensiones del tema 4 con tablas de pensionistas VVRP15-20 (65 años, sin dividendo). Hombres (calculado con la tabla del Excel): k = 0,6610 (total), 0,8549 (cuartil más bajo de pensión), 0,5626 (cuartil más alto). Mujeres: calibrar con la tabla INE 2020 mujeres del repositorio contra 19.297,23 €, 20.246,90 € y 18.684,57 € (ä₆₅ implícitos: 20,0733; 19,1317; 20,7314). Asignación por defecto: base mínima → cuartil bajo; base media → total; base máxima → cuartil alto. Sustituir por las tablas VVRP en cuanto estén descargadas **[CONSULTA]**.

Nota: la tabla INE 2020 corresponde a un año de mortalidad anormalmente alta (COVID). Se usa solo para reproducir el Excel; los resultados de la web usan la opción 1 o la tabla de periodo más reciente.

## 3. Supuestos

| N.º | Supuesto | Valor por defecto | Alternativas o palanca | Estado |
|---|---|---|---|---|
| S1 | Unidades | Euros constantes de 2026 (IPC medio anual; para 2026, media de los meses publicados, anotada) | — | Decidido aquí |
| S2 | Revalorización de la pensión | IPC (constante en términos reales, α = 0) | Puntos sobre o bajo el IPC | Legislación vigente congelada |
| S3 | Convención temporal | Pagos anuales al inicio de cada año de edad | — | Decidido aquí (igual que el Excel) |
| S4 | Nacimiento y jubilación | Nacimiento el 1 de enero; jubilación el día que cumple R | — | Decidido aquí (simplifica años de cotización y de tabla) |
| S5 | Cotización: qué tipo | Rango: tipo imputable a jubilación (inferior) y tipo total de contingencias comunes, empresa y trabajador (superior) | Solo la parte del trabajador | **[CONSULTA]** método del tipo imputable. Provisional: 18,5 % constante, media del tema 9 (cifra del resumen del temario; verificar) |
| S6 | Tipo imputable con viudedad | Tipo de jubilación × (gasto jubilación + viudedad) / gasto jubilación, con el gasto por clase de 2025 de `data/sistema` | — | Provisional; **[CONSULTA]** |
| S7 | MEI | No se cuenta como cotización (nutre el Fondo de Reserva) | Incluirlo | **[CONSULTA]**. En la cohorte de 1961 solo afecta a 2023-2025 |
| S8 | Tipos de descuento reales | 0 %, 1 % y 2 % | Cualquiera | Provisional; **[CONSULTA]**. 0 % = «lo cotizado actualizado con el IPC»; 1 % = crecimiento real de salarios central de M2 a M6; 2 % = el del Excel |
| S9 | Complemento a mínimos | Se calcula aparte; las medidas se dan sin él y con él | — | **[CONSULTA]** cuál es la principal |
| S10 | Cónyuge | Diferencia de edad d = 2 años (mujer más joven en las personas hombre; marido mayor en las personas mujer); sin pensión propia ni rentas | d editable | **[CONSULTA]** |
| S11 | Viudedad causada antes de la jubilación, incapacidad, orfandad | Fuera de v1 | v2 | Limitación declarada |
| S12 | Complemento para la reducción de la brecha de género | Fuera (persona sin hijos a efectos del cálculo) | — | Decidido aquí; mencionarlo en la descripción |
| S13 | Pensión inicial | La del motor de la web (`src/engine`) con las lecturas por defecto; M7 la toma de M5 v1 si M5 admite bases nominales históricas, y si no, de una salida del motor | — | Decidido aquí; test de concordancia (sección 9.4) |
| S14 | Base mínima de las personas | Base mínima del Régimen General de los grupos 4 a 11 (mensual) | Grupos 1 a 3 | **[CONSULTA]** |

## 4. Personas tipo

Escenario principal: **cohorte de 1961**, la que cumple 65 años en 2026 (es la «persona de 65 años hoy» que fijó la respuesta actuarial del 19-nov para R13). Cada persona se calcula como hombre y como mujer, con la misma carrera.

| Persona | Base de cotización cada año | Carrera | Jubilación |
|---|---|---|---|
| **A · Base mínima** | Base mínima del Régimen General de ese año (S14) | Alta el 1-1-1986 a los 25 años; 40 años cotizados, sin lagunas | 1-1-2026, a los 65 años |
| **B · Base media** | Base media del Régimen General de ese año × perfil por edad (base media del tramo de edad ÷ base media total, de 2025, la de M2), entre la base mínima y la máxima | Igual | Igual |
| **C · Base máxima** | Base máxima de ese año | Igual | Igual |

**Por qué estas tres:**
1. **Cubren los tres tramos de la fórmula española**, que es donde el MWR cambia de comportamiento: la zona del suelo (A, donde puede actuar el complemento a mínimos), la zona proporcional (B) y el techo (C: la base máxima da una base reguladora por encima de la pensión máxima, así que la pensión queda topada y el MWR baja).
2. **Son las mismas tres que usa el tema 9** (base mínima, intermedia y máxima, hombre y mujer), así que el resultado se puede contrastar con un cálculo publicado (sección 9.5).
3. **La misma carrera y la misma edad de jubilación** aíslan el efecto de la base y del sexo. 40 años cotizados permiten jubilarse a los 65 sin reducción (en 2026 se exigen menos años para jubilarse a los 65; el dato está en `carrera-jubilacion-65`). Variar la carrera queda como palanca.
4. **Hombre y mujer** porque la mortalidad es el factor que más mueve el resultado en el tema 9, y es lo que diferencia a las dos versiones de cada persona.

Escenario secundario (prioridad 2, **prospectivo**): **cohorte de 2001**, alta el 1-1-2026 a los 25 años, jubilación el 1-1-2066 a los 65 con 40 años, las mismas tres bases. Es la TIR a priori del cotizante que empieza hoy. Usa las reglas de M5 para el futuro (legislación congelada, último valor de cada parámetro), crecimiento real de salarios g = 1 % (base media y base mínima crecen con g; base máxima y pensión máxima según sus reglas de evolución, ya en `data/parametros`) y la mortalidad de cohorte proyectada de M1.

## 5. Datos de entrada

| Dato | Dónde | Uso | Situación |
|---|---|---|---|
| Bases mínima y máxima del Régimen General por año, 1986-2025 | `data/parametros` | Personas A y C | Comprobar que la serie llega a 1986; si no, anotar el primer año y **[CONSULTA]** |
| Base media del Régimen General por año, 1986-2025 | `data/macro/base-media-cotizacion-rg-mensual.csv` (la de M2) | Persona B | Comprobar cobertura desde 1986; si empieza después, retropolar con el salario medio del INE y anotarlo |
| Base media por tramo de edad, 2025 | La que usa M2 | Perfil por edad de B | Disponible (M2) |
| Tipos de contingencias comunes por año | `tipo-cc-empresa` y `tipo-cc-trabajador` en `data/parametros` | C_t | Comprobar la serie histórica desde 1986 |
| IPC mensual y anual | `data/macro` (el que usa el motor) | Euros constantes | Disponible |
| Pensión máxima, pensiones mínimas | `data/parametros` | Topes y complemento | Disponible |
| Reglas de la base reguladora y del porcentaje | Las de M5 (`periodo-calculo-base-reguladora`, `divisor-base-reguladora`, `escala-porcentajes-jubilacion`, `edad-ordinaria-jubilacion`, `carrera-jubilacion-65`) | Pensión inicial | Disponible |
| Tablas de mortalidad del INE por año, sexo y edad; probabilidades proyectadas | `data/demografia` y M1 | Supervivencia | Disponible; M1 debe exportar qₓ por año proyectado (sección 6, paso 1) |
| Gasto por clase de pensión, 2025 | `data/sistema` (el que usa M4) | S6 | Disponible |
| Excel del tema 4 | `modelos/m7/` del repositorio | Casos de oro | Disponible; fixture extraído en `lx_ine2020_hombres_excel_tema4.csv` |
| Tabla INE 2020 mujeres | `data/demografia` | Casos EX-PM… | Comprobar que es la misma publicación que la del Excel (test 9.1.4) |
| Tablas de pensionistas VVRP15-20 | No están | Mortalidad de pensionistas | **Pendiente de descarga**; mientras, aproximación de la sección 2.6 |

## 6. Algoritmo

1. **Mortalidad.** Construir, para cada sexo y año de nacimiento necesarios, el vector qₐ de cohorte (2.6). Añadir a M1 una función que exporte qₓ por año proyectado y sexo (no cambia ningún resultado de M1).
2. **Carrera.** Para cada persona: base mensual nominal de cada mes de 1986 a 2025 (los valores anuales de mínima, máxima y media se aplican a los 12 meses), limitada por la mínima y la máxima del año.
3. **Pensión inicial.** Base reguladora, porcentaje, tope de la pensión máxima y complemento a mínimos (por separado) con las reglas de 2026 (S13). Guardar base reguladora, pensión antes y después del tope y complemento.
4. **Cotizaciones reales.** C_t = 12 × base media mensual del año × tipo (S5, S6, S7) × IPC(2026)/IPC(año).
5. **Prestaciones reales.** P_R = pensión anual de 2026 (14 pagas) en euros de 2026; P_s = P_R. Viudedad V (2.5).
6. **Medidas.** VC_J, VC_A, VP, VPV para i ∈ {0 %, 1 %, 2 %}; MWR_J, MWR_A; TIR_J, TIR_A; P*_J, P*_A; e_R (esperanza de vida a R con la tabla usada) y ä_R(2 %); edad de recuperación.
7. **Recorrido de escenarios**: persona (A, B, C) × sexo (H, M) × mortalidad (INE cohorte, INE periodo último año, pensionistas) × viudedad (no, sí) × tipo (imputable, total) × complemento (sin, con; solo cambia en A).

## 7. Salidas

`m7_resultados.csv`, una fila por combinación del paso 7. Importes en euros constantes de 2026.

| Columna | Qué es |
|---|---|
| `cohorte`, `persona`, `sexo`, `mortalidad`, `viudedad`, `tipo_cotizacion`, `complemento_minimos` | Escenario |
| `edad_alta`, `edad_jubilacion`, `anios_cotizados` | Carrera |
| `base_reguladora_mensual`, `pension_mensual_sin_tope`, `pension_mensual`, `complemento_mensual`, `pension_anual` | Pensión inicial (14 pagas) |
| `cotizado_total` | Σ C_t sin descontar |
| `e_R`, `a_R_2` | Esperanza de vida a R y ä_R al 2 % |
| `vp_jub_{0,1,2}`, `vp_viu_{0,1,2}` | Valor en R de las prestaciones de jubilación y de viudedad |
| `vc_jub_{0,1,2}`, `vc_apriori_{0,1,2}` | Valor en R de las cotizaciones |
| `mwr_jub_{0,1,2}`, `mwr_apriori_{0,1,2}` | MWR (FdEA) |
| `tir_jub`, `tir_apriori` | TIR reales |
| `pension_equiv_jub_{0,1,2}`, `pension_equiv_apriori_{0,1,2}` | Pensión actuarialmente equivalente |
| `edad_recuperacion` | Edad a la que recupera lo cotizado (sin descontar) |

Más `m7_resumen.csv` (las 12 filas principales: 3 personas × 2 sexos × 2 viudedades, mortalidad INE de cohorte, rango de tipo) y un LEEME con los parámetros de la ejecución, la versión de los datos y las fechas de los ficheros usados.

## 8. Palancas

Edad de alta, edad de jubilación (con las reglas de M5 de anticipada y demora si están implementadas; si no, solo edades ordinarias), lagunas (años sin cotizar), base (múltiplo de la base media), tipo de cotización, tipo de descuento, mortalidad (opción y factor k), viudedad (porcentaje y diferencia de edad), revalorización (puntos sobre el IPC), MEI dentro o fuera, cohorte.

## 9. Casos de prueba

Todas las comparaciones: |modelo − esperado| ≤ máx(tol_abs, tol_rel · |esperado|).

### 9.1 Reproducción del Excel del tema 4 (`m7_casos_oro.csv`, ids EX-…)
Hipótesis del Excel: hombre, cotiza de 20 a R − 1, salario inicial 12.000 € con crecimiento del 3 % anual (21-30), × 1,01 adicional desde 31 (31-40), × 0,98 desde 41 (41-57), × 0,98 otra vez desde 58 (58-64); para R = 70, salario constante de 65 a 69 igual al de 64. Cotización del 24 %, tanto nocional real del 2 %, tabla INE 2020 hombres (fixture), α = 0.

1. **Anualidades** ä₆₀, ä₆₅, ä₇₀ (EX-A…): 17,9622237819; 15,3935869372; 12,8175285690. Tolerancia relativa 1e-12.
2. **Capitales y pensiones a 60 y 65** (EX-K60…, EX-P60…, EX-K65…, EX-P65…): reproducidos a 1e-15 con el script; tolerancia 1e-9. Pensiones: 17.406,35 / 18.447,45 (60, sin y con dividendo) y 25.163,61 / 27.857,24 (65).
3. **Error del Excel a los 70.** En la hoja de cálculo, fila 39 (edad 50) del caso de jubilación a los 70, el producto de capitalización termina en AA57 en lugar de AA58: falta un factor 1,02. El resto de filas está bien. Por eso el Excel da 36.633,79 € (sin dividendo) y 43.438,18 € (con dividendo), y los valores correctos son **36.649,63 €** y **43.457,17 €** (+0,043 %). Los casos EX-K70… y EX-P70… llevan el valor corregido; la nota de cada caso explica cómo comprobar que modelo − 0,24·W₅₀·(1,02²⁰ − 1,02¹⁹) [÷ ₂₀p₅₀ con dividendo] = valor del Excel. El mismo error está en los valores de mujeres a los 70 (el capital sin dividendo es idéntico al de hombres): la pensión corregida sin dividendo es 30.777,72 € (Excel: 30.764,41 €). Lo que cuenta el tema («a los 70, el 146 % de la pensión de los 65») no cambia al redondear (145,6 % frente a 145,6 %).
4. **Mujeres** (EX-PM…): necesitan la tabla INE 2020 mujeres, que el Excel toma de otro libro. Primero, comparar la tabla INE 2020 hombres del repositorio con el fixture: si coinciden (1e-9), usar tolerancia 1e-9 en mujeres; si no, documentar la diferencia en `docs/DISCREPANCIAS.md` y usar 2e-3 (el mismo cambio de edición mueve la pensión de hombres entre 2,6e-3 y 5,0e-3). La mecánica se comprueba aparte y exacta: capital × g de mujeres del Excel = pensión, con 1e-12.
5. **Otros**: salario medio de carrera 23.858,98 €, último salario 33.033,47 €, efecto del dividendo (5,98 %, 10,70 %, 18,57 % corregido), descomposición de la jubilación a los 60 (0,6917 = 0,8072 × 0,8570).
6. **Media hombre-mujer**: la fila «Panual unisex» del Excel es la media aritmética de las dos pensiones, no una tabla unisex. No se usa como test.

### 9.2 Valores derivados (ids DV-…, calculados con `m7_ref_excel.py`, no están en el Excel)
| Pensión del Excel | TIR a priori | TIR a la jubilación | MWR a priori (2 %) | MWR a la jubilación (2 %) |
|---|---|---|---|---|
| 60 sin dividendo | 1,8085 % | **2 %** | 0,9436 | **1** |
| 60 con dividendo | **2 %** | 2,1924 % | **1** | 1,0598 |
| 65 sin dividendo | 1,6758 % | **2 %** | 0,9033 | **1** |
| 65 con dividendo | **2 %** | 2,3251 % | **1** | 1,1070 |
| 70 sin dividendo (corregida) | 1,4772 % | **2 %** | 0,8434 | **1** |
| 70 con dividendo (corregida) | **2 %** | 2,5218 % | **1** | 1,1857 |

En negrita, las identidades exactas (tolerancia 1e-9). MWR de la pensión a 65 sin dividendo con otros tipos: 1,6730 / 1,8400 al 0 %; 1,2333 / 1,3610 al 1 %; 0,6571 / 0,7297 al 3 % (a priori / a la jubilación). Viudedad (prueba de mecánica, con la tabla de hombres para los dos cónyuges): ä₆₅|₆₃ = 3,959827 y MWR_J al 2 % con viudedad del 52 % = 1,133764.

### 9.3 Propiedades (sobre las personas tipo, todas las combinaciones)
1. MWR(i = TIR) = 1 ± 1e-9, para cada medida.
2. MWR_A ≤ MWR_J y TIR_A ≤ TIR_J.
3. MWR decrece al subir i.
4. Con viudedad ≥ sin viudedad; con porcentaje de viudedad 0, o con el cónyuge muerto al inicio, VPV = 0 exactamente.
5. Multiplicar todas las cotizaciones por 2 divide los MWR por 2 exactamente.
6. Persona C: pensión inicial = pensión máxima de 2026 de `data/parametros` (al céntimo).
7. Con la mortalidad de pensionistas (k < 1), MWR y TIR suben respecto al INE para la misma persona.
8. Con las mismas cotizaciones, MWR de la mujer > MWR del hombre con la mortalidad del INE (no es una ley, pero debe cumplirse con las tablas españolas; si falla, revisar).
9. Pensión nocional de comprobación: si P_R se sustituye por P*_A(i) (o P*_J(i)), MWR_A(i) (o MWR_J(i)) = 1.

### 9.4 Concordancia con otros modelos
- Pensión inicial de M7 = motor de la web, ± 0,01 €/mes, para las tres personas y los dos sexos.
- Cohorte prospectiva: pensión inicial = M5 para la misma carrera, tolerancia relativa 1e-9.
- Esperanza de vida de periodo a los 65 que use M7 = la que publica el INE para ese año (tolerancia 0,05 años, por la diferencia entre e completa y abreviada).
- Con mortalidad de M6 (cuando M6 use las tablas del INE) y c = tipo total, la pensión nocional de M6 = P*_J(g) de M7.

### 9.5 Contraste con el tema 9 (no bloqueante)
Configuración del tema 9: alta a los 30 años en 1986, jubilación a los 67 en 2023, tipo imputable ≈ 18,5 %, INE 2020, pensión constante en términos reales. Resultados del tema (según el resumen del temario; verificar en la diapositiva): TIR real a priori, hombres de 2,34 % (base máxima) a 2,58 % (mínima), mujeres de 3,10 % a 3,34 %; a la jubilación, hombres de 2,76 % a 3,01 % y mujeres de 3,29 % a 3,53 %. M7 con esa configuración debe salir en el mismo orden de magnitud y con el mismo orden entre personas (mínima > máxima con INE; mujer > hombre). Diferencias de algunas décimas son esperables (tipo imputable año a año, bases y reglas exactas). Anotar el resultado en `docs/DISCREPANCIAS.md`, no ajustar M7 para cuadrarlo.

## 10. Ejecución y ficheros

Carpeta `m7` junto a `m1`…`m6`, como los demás modelos: `m7_cobrado_cotizado.py`, `test_m7.py` (casos de 9.1 a 9.4), `m7_casos_oro.csv`, `lx_ine2020_hombres_excel_tema4.csv`, `m7_ref_excel.py`, `M7_descripcion.md`, README. Salidas: `m7_resultados.csv` y `m7_resumen.csv`. Necesita M1 (mortalidad proyectada), M5 (reglas) y `git pull`.

## 11. Lo que no se ha podido decidir (a la consulta actuarial)

Mientras no haya respuesta, M7 se implementa con el valor por defecto de cada punto, marcado como provisional en el LEEME.

1. **Tipo imputable a jubilación** (S5) y a jubilación más supervivencia (S6): método año a año (por ejemplo, gasto de la clase entre gasto de las prestaciones financiadas con contingencias comunes) o el 18,5 % constante del tema 9.
2. **Qué cotización cuenta**: con la de la empresa (por defecto) o solo la del trabajador como medida principal; MEI fuera (por defecto) o dentro (S7).
3. **Tipos de descuento** (S8): 0 %, 1 % y 2 % reales, o otros (crecimiento real observado de la base media, rendimiento real de la deuda pública).
4. **Complemento a mínimos** (S9): dentro de la medida principal o solo como variante.
5. **Viudedad** (2.5 y S10): porcentaje (52 % o 60 %), base reguladora del causante pensionista, diferencia de edad de 2 años, vidas independientes, y si en v2 se añade la viudedad por fallecimiento antes de jubilarse.
6. **Mortalidad de pensionistas** (2.6): fuente de las tablas VVRP15-20, validez de la aproximación k·q mientras no estén, y la correspondencia cuartil-persona.
7. **Nombre en la web**: cuál de las dos medidas se llama FdEA (a la jubilación o a priori) y si coincide con la definición publicada que cita la web (Devesa et al., 2025).
8. **Base mínima de referencia** (S14): grupos 4 a 11 o 1 a 3.
9. **Años anteriores a la primera tabla del INE** del repositorio para la cohorte de 1961: usar la primera tabla disponible (por defecto) u otra fuente.
