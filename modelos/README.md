# Modelos de proyección (Python)

Código de los modelos M1 a M7 de la web de pensiones. Lo ejecuta Sergio en local; no forma parte de la web ni de su CI.

| Carpeta | Modelo |
|---|---|
| `m1/` | Demografía (cohortes-componentes) |
| `m2/` | Cotizantes y bases de cotización |
| `m3/` | Pensiones en vigor |
| `m4/` | Modelo financiero (gasto, ingresos, saldo, Fondo de Reserva) |
| `m5/` | Tasa de reposición individual (M5) y cuentas nocionales (M6: `m6_nocional.py`) |
| `m7/` | Cobrado frente a cotizado: MWR (FdEA) y TIR de las personas tipo (M7) y de la cohorte de 2001 (M7b) |

Los textos de descripción de cada modelo están en `docs/modelos/` (el de M7, en `m7/M7_descripcion.md`, con su especificación).

Los modelos leen los datos de `data/` del propio repositorio. Se enlazan entre sí por las carpetas vecinas (M2, M3 y M4 importan M1; M4 importa también M2, M3 y M5; M7 importa M1 y M5 y llama al motor de la web con `npx tsx`).

Ejecución (desde la carpeta de cada modelo): `python -m pip install pytest pandas numpy`, `python <modelo>.py` y `python -m pytest -q`. Las salidas `.csv` se regeneran y no se versionan, salvo las de M7, que se guardan con su `LEEME_ejecucion.txt`.
