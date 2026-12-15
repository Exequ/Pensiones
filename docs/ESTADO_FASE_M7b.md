# Estado de la fase M7b · El cotizante joven (cohorte de 2001)

Rama `fase/m7b-cotizante-joven`. Fecha: 15-dic-2026.

## Hecho

- Proyección de la carrera de la cohorte de 2001 (`modelos/m7/m7b_cohorte2001.py`), pensión inicial con el motor de la web (`scripts/m7-pension-inicial-motor.ts` con `basesPorMes` y `escenarioIpc` opcionales; `scripts/m7b-parametros-futuros.ts`).
- Salidas en `modelos/m7/` (`m7b_*.csv`, `LEEME_m7b.txt`), datos en `data/proyecciones/m7b-resumen.json` y `m7b-sensibilidad-g.json` (confianza baja).
- Pruebas en `modelos/m7/test_m7.py` (cohorte de 2001 y concordancia con M5 v2). Pruebas de datos y de la página en `scripts/proyecciones-m7.test.ts`, `scripts/proyecciones-5b1.test.ts` y `src/modules/cobrado-frente-a-cotizado/cobrado.test.tsx`.
- Sección «Quien empieza a cotizar hoy» (`Joven.tsx`), afirmaciones `docs/afirmaciones-web/33-cobrado-joven-m7b.json`, decisiones en `docs/DECISIONES.md`, propuesta de texto en `docs/propuestas/M7_descripcion_cohorte2001.md`.

## Resultados (euros de 2026, tipo imputable, a la jubilación, descuento del 2 %)

| Persona | Sexo    | Pensión 1961 → 2001 (€/mes de 2026) | TIR jubilación 1961 → 2001 | FdEA 2 % 1961 → 2001 |
| ------- | ------- | ----------------------------------- | -------------------------- | -------------------- |
| A       | hombres | 864 → 1507                          | 3,41 % → 3,63 %            | 1,58 → 1,71          |
| A       | mujeres | 864 → 1507                          | 3,76 % → 3,84 %            | 1,81 → 1,87          |
| B       | hombres | 2002 → 2740                         | 3,35 % → 3,83 %            | 1,55 → 1,80          |
| B       | mujeres | 2002 → 2740                         | 3,70 % → 4,05 %            | 1,78 → 1,97          |
| C       | hombres | 3360 → 4022                         | 2,84 % → 2,73 %            | 1,32 → 1,27          |
| C       | mujeres | 3360 → 4022                         | 3,21 % → 2,96 %            | 1,52 → 1,39          |

## Notas para quien siga

- Si cambia algo en `modelos/m7/`, volver a ejecutar `python3 -I scripts/etl/m7_salidas.py` y deshacer el cambio en los cinco `data/proyecciones/m7-*.json` de la v1 (solo cambian commit y URL).
- `test_m7.py`: tres fallos anteriores a la fase, sin relación (`EX-PM70S`, `EX-PM70D`, `test_a65_implicitos_mujeres…[alto-20.7315]`).
