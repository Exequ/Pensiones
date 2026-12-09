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
| `m7_contraste_tema9.csv` | Configuración del tema 9 (sección 9.5, no bloqueante) |
| `LEEME_ejecucion.txt` | Parámetros de la ejecución, tratamiento de los datos que faltan, versión y huellas de los ficheros |

## Ejecución

Desde esta carpeta, con el repositorio completo (lee `../../data`, `../m1`, `../m5` y el motor de `../../src/engine`) y Node instalado (`npm ci` en la raíz):

```
python -m pip install pandas numpy pytest openpyxl
python m7_cobrado_cotizado.py              # ejecuta el motor y escribe las salidas y el LEEME
python m7_cobrado_cotizado.py --sin-motor  # reutiliza m7_pension_inicial_motor.csv
python -m pytest -q test_m7.py
python m7_ref_excel.py                     # comprobación del Excel (script de referencia)
```

## Dependencias

- **M1**: `exportar_qx_proyectadas` (qx proyectadas por año, sexo y edad, sin la corrección de Lexis). La función no cambia ningún resultado de M1.
- **M5**: `porcentaje` (escala de años cotizados), en el recálculo en Python de la pensión inicial.
- **Motor de la web**: pensión inicial (S13), porque M5 no admite bases nominales históricas.

## Estado

Versión 1, provisional: todos los puntos [CONSULTA] llevan el valor por defecto de la especificación (`docs/DECISIONES_ACTUARIALES.md`, «M7 (consulta)»). La cohorte prospectiva de 2001 (prioridad 2) no está implementada. Detalle en `docs/ESTADO_FASE_M7.md`.
