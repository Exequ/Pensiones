# M7 · Cobrado frente a cotizado (MWR o FdEA, y TIR)

Fuente de verdad: `M7_especificacion.md` (versión 1). Texto para el lector: `M7_descripcion.md` (lo gestiona el autor).

## Ficheros

| Fichero | Qué es |
|---|---|
| `m7_cobrado_cotizado.py` | Modelo: carrera, pensión inicial, cotizaciones reales, medidas (VC_J, VC_A, VP, VPV, MWR, TIR, pensiones equivalentes, edad de recuperación) y recorrido de escenarios |
| `test_m7.py` | Pruebas de las secciones 9.1 a 9.4 (y la comprobación del error del Excel con openpyxl) |
| `m7_casos_oro.csv`, `lx_ine2020_hombres_excel_tema4.csv`, `m7_ref_excel.py` | Casos de oro, tabla del Excel y script de referencia (del autor, sin cambios) |
| `m7_motor_entrada.json`, `m7_pension_inicial_motor.csv` | Carreras que M7 pasa al motor de la web y pensión inicial que devuelve (`scripts/m7-pension-inicial-motor.ts`) |
| `m7_resultados.csv` | 144 filas: persona × sexo × mortalidad × viudedad × tipo de cotización × complemento a mínimos |
| `m7_resumen.csv` | 12 filas: persona × sexo × viudedad, mortalidad INE de cohorte, sin complemento, rango de tipo |
| `m7_contraste_tema9.csv`, `m7_contraste_tema9_factor.csv` | Configuración del tema 9 (sección 9.5, no bloqueante) con cuatro variantes una a una (A10; sin la de pagos mensuales desde RA3), con la pensión en euros de 2023 y en euros de 2026 (`*_coherente`), y factor de cotizaciones que reproduciría la TIR del tema |
| `m7_contraste_tema9_nominal.csv` | RA3: TIR nominal de M7 con la configuración del tema 9 frente a las doce celdas del tema (tolerancia ±0,05 puntos), TIR real, deflactor implícito y Ts |
| `m7_diagnostico_persona_a.csv` | RA3: lecturas de la actualización de bases que explican (o no) la pensión de la persona A en el tema 9 |
| `m7_variantes.csv` | Variantes de la consulta del 9-dic-2026: 18,5 % del tema 9, complemento a mínimos de la persona A, viudedad del 60 % desde que el cónyuge cumple 65 años y k de pensionistas calibrados con 2018 o con 2020 |
| `m7_diagnostico_tipo_tema9.csv` | RD: TIR nominal de la configuración del tema 9 con el tipo imputable año a año de M7, el tipo constante del tema y el tipo escalado, y sensibilidad a otras diferencias (paso 3, personas C, A y B) |
| `m7_contraste_fdea_publicado.csv` | RD (A7): MWR a la jubilación y a priori con los dos tipos de interés de Devesa et al. (2025) y del IAE (2025), por persona y sexo |
| `m7_comparacion_le65_pensionistas.csv` | RD: esperanza de vida a 65 años de la aproximación k·q frente a la publicada por nivel de pensión (Pérez-Salamero González et al., 2022; no son las tablas VVRP15-20) |
| `m7_diferencia_edad_conyuges.csv`, `m7_diferencia_edad_conyuges.py` | RD (A5): diferencia media de edad de los contrayentes de matrimonios de distinto sexo, INE, 2016-2025 |
| `LEEME_ejecucion.txt` | Parámetros de la ejecución, tratamiento de los datos que faltan, versión y huellas de los ficheros |
| `m7b_cohorte2001.py` | M7b: la cohorte de 2001 (empieza a cotizar en 2026 a los 25 años, se jubila en 2066 a los 65) con la legislación congelada: proyección de la carrera, pensión del motor con el IPC del escenario, medidas con y sin MEI, sensibilidad a g y concordancia con M5 v2 |
| `m7b_resultados.csv`, `m7b_resumen.csv` | M7b: 576 filas (cohorte de 1961 y de 2001 × persona × sexo × mortalidad × viudedad × tipo × complemento × MEI) y las 12 filas principales (1961 frente a 2001) |
| `m7b_sensibilidad_g.csv`, `m7b_carrera_2001.csv`, `m7b_concordancia_m5.csv` | M7b: la cohorte de 2001 con g = 0, 1 y 2 %; la carrera proyectada (base por año, tipos); la misma carrera con M5 v2 y con el motor (pensión y tasas de reposición) |
| `m7b_parametros_futuros.json`, `m7b_motor_entrada.json`, `m7b_pension_inicial_motor.csv`, `m7b_g0_*`, `m7b_g2_*`, `m7b_m5_*` | M7b: base máxima y pensión máxima de 2025 a 2066 según el motor (`scripts/m7b-parametros-futuros.ts`) y entradas y salidas del motor (pensiones en euros corrientes del año de jubilación) |
| `LEEME_m7b.txt` | M7b: parámetros de la ejecución, tratamiento de lo que falta, concordancia con M5 y huellas de los ficheros |
| `m7_no_cotizado.py`, `m7_no_cotizado.csv`, `LEEME_m7_no_cotizado.txt`, `test_m7_no_cotizado.py` | Fase RN: para la cohorte de 1961, el importe no cotizado (valor actual de las pensiones menos valor actual de lo cotizado, a la jubilación) de cada persona tipo y sexo, con el tipo imputable y el total y tres tipos de descuento, frente al valor actual de una pensión no contributiva del importe de 2026 con el mismo factor de renta y la misma mortalidad. Solo lee `m7_resultados.csv`; no cambia ninguna salida de M7 |

## Ejecución

Desde esta carpeta, con el repositorio completo (lee `../../data`, `../m1`, `../m5` y el motor de `../../src/engine`) y Node instalado (`npm ci` en la raíz):

```
python -m pip install pandas numpy pytest openpyxl
python m7_cobrado_cotizado.py              # ejecuta el motor y escribe las salidas y el LEEME
python m7_cobrado_cotizado.py --sin-motor  # reutiliza m7_pension_inicial_motor.csv
python -m pytest -q test_m7.py
python m7b_cohorte2001.py                  # M7b: regenera los parámetros y las pensiones del motor y las salidas m7b_*
python m7b_cohorte2001.py --sin-motor      # M7b con los ficheros del motor guardados
python m7_ref_excel.py                     # comprobación del Excel (script de referencia)
python m7_no_cotizado.py                   # RN: dinero no cotizado frente a la PNC (lee m7_resultados.csv)
python -m pytest -q test_m7_no_cotizado.py
```

## Dependencias

- **M1**: `exportar_qx_proyectadas` (qx proyectadas por año, sexo y edad, sin la corrección de Lexis). La función no cambia ningún resultado de M1.
- **M5**: `porcentaje` (escala de años cotizados), en el recálculo en Python de la pensión inicial.
- **Motor de la web**: pensión inicial (S13), porque M5 no admite bases nominales históricas.

## Estado

Versión 1, provisional: todos los puntos [CONSULTA] llevan el valor por defecto de la especificación (`docs/DECISIONES_ACTUARIALES.md`, «M7 (consulta)»). La cohorte prospectiva de 2001 (prioridad 2) está en M7b (más abajo). Detalle en `docs/ESTADO_FASE_M7.md` y `docs/ESTADO_FASE_M7b.md`.

### Consulta actuarial del 9-dic-2026 (fase RA2)

Cambios sobre la versión 1: bases mínima y máxima y tipos de 1986-1999 de las órdenes del BOE (A9, `data/parametros/*-1986-1999.json`); tipo imputable año a año (A1); k de pensionistas con la media de las tablas INE de periodo 2015-2019 (A6); viudedad del 52 % con cónyuge con pensión propia y variante del 60 % (A5); principal sin complemento a mínimos (A4); contraste con el tema 9 descompuesto (A10, `docs/DISCREPANCIAS.md`). **Confianza baja**: el contraste con el tema 9 sigue 0,27-0,31 puntos por debajo y no se explica. Las tres pruebas que fallan (EX-PM70S, EX-PM70D y el ä65 implícito del cuartil alto de mujeres) son las mismas de la versión 1.

### Segunda ronda del 10-dic-2026 (fase RA3)

Prueba de la TIR nominal con la configuración del tema 9 (E-1 a E-4, tolerancia ±0,05 puntos fijada antes de calcular): 5 de las 8 comparaciones dentro y 3 fuera (persona A, hasta +0,060 puntos). **Confianza de M7: baja** (regla de la respuesta). Deflactor implícito: tema 2,19-2,21 %; M7 2,20-2,25 % con la pensión en euros de 2026 (2,48-2,54 % con la pensión en euros de 2023, como se comparaba en RA2). Causa de la diferencia de pensión de la persona A, no confirmada: actualización anual con el IPC de 2021 (`docs/DISCREPANCIAS.md`).

### Fase RD (10-dic-2026)

IPC de 1986-1991 del INE (`data/parametros/ipc-indice-mensual-1986-1991.json`) en lugar del valor real plano de 1992: la pensión no cambia y la TIR cambia como mucho 0,035 puntos (persona C). Contraste no bloqueante con el FdEA publicado (Devesa et al., 2025; IAE, 2025), diagnóstico del tipo imputable de las personas C y A frente al tema 9 y comparación de k·q con la esperanza de vida publicada de los pensionistas (`docs/DISCREPANCIAS.md`, `docs/DECISIONES_ACTUARIALES.md`). **Confianza: baja** (5 de 8 comparaciones nominales dentro; sin cambio). Las tablas VVRP15-20 no se han conseguido: sigue la aproximación k·q.

### Fase M7b (15-dic-2026): la cohorte de 2001

`m7b_cohorte2001.py` aplica M7 a quien nace el 1-1-2001, empieza a cotizar el 1-1-2026 a los 25 años y se jubila el 1-1-2066 a los 65 (40 años cotizados: la edad ordinaria que le corresponde), con la legislación vigente congelada. Responde: con las reglas de hoy, ¿cuánto recibiría por cada euro cotizado? Las bases mínima y media crecen con el escenario base de M2 a M4 (g = 1 % real, IPC = 2 %), la base máxima y la pensión máxima según la DT 38.ª y la DT 39.ª tal como las lee el motor (`scripts/m7b-parametros-futuros.ts`), el tipo imputable es el del último año con dato (constante), el MEI es una variante (DT 43.ª) y la mortalidad es la de cohorte de M1. Para ello `m7_cobrado_cotizado.py` gana `Futuro` (proyección de bases e IPC), el MEI y el parámetro `mei`, sin cambiar ningún resultado de la cohorte de 1961 (las pruebas `test_m7b_la_cohorte_de_1961_no_cambia` y `test_motor_reproducible` lo comprueban). La concordancia con M5 v2 (pensión inicial y tasas de reposición de la misma carrera) es de 1e-14 sin topes; con la pensión máxima activa, M5 v2 y el motor difieren por la DT 39.ª tras 2050 (`LEEME_m7b.txt`). **Confianza baja**, como M7.
