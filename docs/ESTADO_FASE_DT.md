# Estado de la fase DT: deuda técnica del ETL de prestaciones y de M7

Rama `fase/dt-deuda-tecnica` (desde `main` en `e29d0dc`). Decisiones en `docs/DECISIONES.md`, apartado «Fase DT».

## ETL de prestaciones

- `scripts/etl/prestaciones.py` inserta ahora `calculo.formulaEstructurada` desde `scripts/etl/entradas/prestaciones_formulas.json` (seis prestaciones: jubilación ordinaria, anticipada involuntaria, anticipada voluntaria, demorada, parcial e incapacidad permanente/gran incapacidad) y lee las siete reglas de jubilación de `scripts/etl/entradas/prestaciones_jubilacion.json` cuando no existe el bruto antiguo (perdido; recuperado del commit de la Fase 1A-bis, idéntico a los datos salvo las fórmulas).
- Dos divergencias más que impedían la reproducción byte a byte: las dos frases retocadas en R1 solo en los datos (ahora en `prestaciones_extra.py`) y el formato de Prettier (ahora lo aplica el ETL).
- Comprobación: `python3 -I scripts/etl/prestaciones.py` y `git diff data/` vacío; prueba permanente `scripts/generador-prestaciones.test.ts`.
- Opción nueva `--salida ruta.json`. Sin los textos del BOE descargados, no se verifican las citas y se dice.

## Pruebas de M7 (`pytest modelos/m7`: 733 pasan, 3 `xfail`; antes 730 pasan, 3 fallan)

| Prueba                                       | Diagnóstico                                                                                                                                                                                                                                                                                        | Tratamiento                                                                                                 |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `EX-PM70S` (+1,15e-3 frente a 1e-3)          | Falta la tabla INE 2020 de mujeres del Excel (el repositorio usa la edición 1991-2024). La desviación crece con la edad de jubilación (7,5e-4, 9,3e-4, 1,15e-3 a 60, 65 y 70 años), como cabe si las ediciones difieren más a edades altas. Los casos a 60 y 65 años pasan.                        | `xfail` estricto, valor esperado intacto; `docs/PENDIENTE_DATOS.md`                                         |
| `EX-PM70D` (+1,29e-3 frente a 1e-3)          | Igual que el anterior                                                                                                                                                                                                                                                                              | Igual                                                                                                       |
| `test_a65_implicitos_mujeres…[alto-20.7315]` | No depende de la tabla de mujeres (solo usa la de hombres del Excel). La especificación da 20,7315 con la P sin redondear de la hoja del autor; con la P de dos decimales sale 20,7314496, 3,5e-7 por encima de la tolerancia. 20,7315 es compatible con una P ≤ 18.684,5696, dentro del redondeo. | `xfail` estricto; prueba nueva `test_a65_implicitos_compatibles_con_p_redondeada` (pasa en los tres grupos) |

**Datos publicados**: no cambia ninguno. No se toca el motor de M7 ni M7b, ni sus salidas (`modelos/m7/*.csv`, `data/`); solo `test_m7.py`. `M7_descripcion.md` y `M7_especificacion.md` intactos.

## Pendiente

- Tabla INE 2020 de mujeres del Excel del tema 4 y P sin redondear del cuartil alto (consultas en `docs/PENDIENTE_DATOS.md`, «Fase DT»).
